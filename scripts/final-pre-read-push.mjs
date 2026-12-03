// Put Claude's read of final project pre-production where the review page
// finds it: exhibits/<class>/_read.json in the private instructor bucket.
// The reads name students and this repo is public, so the file is never in
// the repo; /api/exhibit hands it to a signed-in instructor and nobody else.
// A team sees none of it until he presses Send feedback or Approve on the
// review page, and never the part written for him (`mine`, each `why`).
//
// Reads, from ~/Projects/final-pre-grading/<class>/:
//   data.json          the pull (scripts/final-pre-pull.mjs)
//   claude-read.json   { [project id]: { checks: { [check]: { ok, quote, list,
//                      why } }, sources, sourcesWhy, work: [..], mine: { good,
//                      flags } } }
// Checks every quoted line is in that team's own words, adds to each read the
// time and a copy of what was read (so the review can say what a team changed
// later), and merges into the file in the bucket: a read already there for a
// team not in claude-read.json is kept.
//
//   node scripts/final-pre-read-push.mjs comm3           prints
//   node scripts/final-pre-read-push.mjs comm3 --write   uploads
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { checksOf, snapOf } from "../src/engine/exhibit/premodel.js";

const ROOT = new URL("../", import.meta.url);
const SUPABASE_URL = readFileSync(new URL("src/storage-shim.js", ROOT), "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(new URL(".env.local", ROOT), "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
  .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!key) { console.error("No SUPABASE_SERVICE_ROLE_KEY in .env.local."); process.exit(1); }
const H = { apikey: key, Authorization: "Bearer " + key };
const cls = process.argv[2] || "";
if (!["comm3", "comm118"].includes(cls)) { console.error("Which class? comm3 or comm118."); process.exit(1); }
const BASE = homedir() + "/Projects/final-pre-grading/" + cls;
const PATH = `${SUPABASE_URL}/storage/v1/object/instructor/exhibits/${cls}/_read.json`;

const data = JSON.parse(readFileSync(BASE + "/data.json", "utf8"));
const mine = JSON.parse(readFileSync(BASE + "/claude-read.json", "utf8"));
const flat = (s) => String(s || "").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim().toLowerCase();
const known = new Set(checksOf(cls).map(c => c.k));
let bad = 0;
const reads = {};
for (const [id, r] of Object.entries(mine)) {
  const p = data.projects.find(x => x.id === id);
  if (!p) { console.error(id + ": not in the pull"); bad++; continue; }
  const words = flat([p.headline, p.summary, p.topic?.text, p.topic?.change, p.part?.text, ...p.answers.map(a => a.text), ...p.pages.map(g => g.name + " " + g.plan), p.film?.text, r.heard?.text].join(" \n "));
  for (const [k, c] of Object.entries(r.checks || {})) {
    if (!known.has(k)) { console.error(id + ": no check called " + k); bad++; }
    if (c.quote && !words.includes(flat(c.quote))) { console.error(id + " " + k + ": the quote is not in their words: " + c.quote); bad++; }
    for (const name of c.list || []) if (!p.pages.some(g => flat(g.name) === flat(name))) { console.error(id + " " + k + ": no page named " + name); bad++; }
  }
  // Every optional source line (workFrom per thing to work on, mine.from, sourcesFrom) is their words too.
  for (const [say, q] of [...(r.workFrom || []).flatMap((q, i) => [].concat(q || []).map(x => ["workFrom " + (i + 1), x])), ...[].concat(r.mine?.from || []).map(x => ["mine.from", x]), ...[].concat(r.topFrom || []).map(x => ["topFrom", x]), ...[].concat(r.sourcesFrom || []).map(x => ["sourcesFrom", x])]) if (q && !words.includes(flat(q))) { console.error(id + " " + say + ": not in their words: " + q); bad++; }
  if (!["good", "work", "none"].includes(r.sources)) { console.error(id + ": sources has to be good, work or none"); bad++; }
  reads[id] = { ...r, at: Date.now(), handed: p.handed || 0, snap: snapOf(p) };
  console.log(id + ": " + Object.entries(r.checks).map(([k, c]) => k + (c.ok ? " yes" : " could")).join(", ") + "; sources " + r.sources + "; " + (r.work || []).length + " things to work on");
}
if (bad) { console.error(bad + " to fix. Nothing uploaded."); process.exit(1); }
const got = await fetch(PATH, { headers: H, cache: "no-store" });
const there = got.ok ? await got.json().catch(() => ({})) : {};
const next = { cls, at: new Date().toISOString(), reads: { ...(there.reads || {}), ...reads } };
console.log(`${Object.keys(reads).length} reads from disk, ${Object.keys(next.reads).length} in the file after.`);
if (!process.argv.includes("--write")) { console.log("Nothing uploaded. Add --write."); process.exit(0); }
const w = await fetch(PATH, { method: "POST", headers: { ...H, "Content-Type": "application/json", "x-upsert": "true", "cache-control": "no-store" }, body: JSON.stringify(next) });
if (!w.ok) throw new Error(`upload: ${w.status} ${(await w.text()).slice(0, 200)}`);
console.log("Uploaded.");
