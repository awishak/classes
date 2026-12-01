// Bring the audio story proposal and his changed letters down from the
// private instructor bucket, so TA mode can be read on a machine that did not
// build the file. Reads only. Saves both under
// ~/Projects/audio-story-grading/ta-mode/ (data.json is left alone if one is
// already there, unless --replace) and prints the rows asked for by name.
// Prints names, so run it for yourself.
//
// Andrew, 2026-11-30, of two letters on the review page that ignored the
// rules settled on his other laptop: "you should know all this."
//
//   node scripts/comm3-audio-story-ta-pull.mjs "<name>" "<name>"
//   node scripts/comm3-audio-story-ta-pull.mjs --all

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { homedir } from "node:os";

const ROOT = new URL("../", import.meta.url);
const SUPABASE_URL = readFileSync(new URL("src/storage-shim.js", ROOT), "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(new URL(".env.local", ROOT), "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
  .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const key = env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: "Bearer " + key };
const read = async (name) => { const r = await fetch(`${SUPABASE_URL}/storage/v1/object/instructor/${name}`, { headers: H }); return r.ok ? r.json() : null; };

const file = await read("comm3-audio-story-ta.json");
if (!file) { console.error("No proposal in the bucket."); process.exit(1); }
const movesFile = (await read("comm3-audio-story-moves.json")) || {};
const moves = movesFile.moves || movesFile;

const DIR = homedir() + "/Projects/audio-story-grading/ta-mode/";
mkdirSync(DIR, { recursive: true });
if (!existsSync(DIR + "data.json") || process.argv.includes("--replace")) writeFileSync(DIR + "data.json", JSON.stringify(file));
writeFileSync(DIR + "moves.json", JSON.stringify(movesFile, null, 1));

// The same sums as src/engine/audiostory/storyta.jsx.
const LS = ["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "F"];
const PT = { A: 4, "A-": 3.7, "B+": 3.3, B: 3, "B-": 2.7, "C+": 2.3, C: 2, "C-": 1.7, "D+": 1.3, D: 1, F: 0, INC: 0 };
const PARTS = ["sound", "story", "dir", "work"];
const W = file.weights || { sound: 0.15, story: 0.25, dir: 0.2, work: 0.4 };
const down = (l, n) => LS[Math.min(LS.length - 1, LS.indexOf(l) + n)];
const near = (x) => LS.reduce((b, l) => (Math.abs(PT[l] - x) < Math.abs(PT[b] - x) ? l : b), "A");
const lettersOf = (s, m = {}) => ({ sound: m.sound || s.letters.sound, story: m.story || s.letters.story, dir: m.dir || s.letters.dir, work: m.work || s.letters.work, late: m.late || (s.late === "call" ? "one" : s.late) });
const finalOf = (s, m) => {
  if (m && m.overall) return { before: m.overall, final: m.overall };
  const c = lettersOf(s, m), b = near(PARTS.reduce((n, k) => n + W[k] * PT[c[k]], 0));
  const ceil = (x) => (s.cap && LS.indexOf(x) < LS.indexOf(s.cap) ? s.cap : x);
  const pre = s.pre === "Not submitted", n = c.late === "one" ? 3 : c.late === "two" ? 6 : 0;
  const floor = (x) => (LS.indexOf(x) > LS.indexOf("D") ? "D" : x);
  return { before: b, final: pre ? floor(down(ceil(b), n)) : ceil(down(b, n)) };
};

const asked = process.argv.slice(2).filter(a => !a.startsWith("--"));
const all = process.argv.includes("--all");
console.log(`Proposal built ${file.built || "?"}, due ${file.due || "?"}, ${file.students.length} students, ${Object.keys(moves).length} with a letter he changed. Weights ${JSON.stringify(W)}.`);
for (const s of file.students) {
  if (!all && !asked.includes(s.name)) continue;
  if (!s.letters) { console.log(`\n${s.name}: not submitted. Pre-production: ${s.pre}.`); continue; }
  const m = moves[s.id], c = lettersOf(s, m), f = finalOf(s, m);
  console.log(`\n${s.name}: overall ${f.final} (the four parts alone come to ${f.before})`);
  console.log(`  sound ${c.sound}, storytelling ${c.story}, directions ${c.dir}, work ${c.work}; late: ${c.late}; ceiling: ${s.cap || "none"}${m ? "; he changed " + JSON.stringify(m) : ""}`);
  console.log(`  handed in ${s.handed}, ${Number(s.hoursLate || 0).toFixed(1)} hours late. Pre-production: ${s.pre}. Reviews: ${s.reviews}. Sources that count: ${s.sources ? s.sources.count : "?"}.`);
  if (!all) {
    for (const k of PARTS) (s.why?.[k] || []).forEach(x => console.log(`  ${k}: ${x}`));
    [...(s.need || []), ...(s.flags || [])].forEach(x => console.log(`  flag: ${x}`));
  }
}
