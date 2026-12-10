// File the final as turned in for every team that never pressed Submit, once
// the builder has locked. Safe to run again.
//
// Andrew, 2026-12-10, of the Submit button at the top right of the builder:
// "whatever is on this page at the deadline will be your submission." A press
// of Submit writes one worksheet_sheets row a maker under "final-submit"
// (api/exhibit.js fileFinal), which is how the Final challenge reads as
// turned in. A team that never pressed has still turned in what is on the
// page, so after the lock this files a row for each of its makers, timed at
// the lock. A team with nothing on the page (no headline and no blocks, film
// link or HTML file) is left alone and listed. It will not write before the
// lock.
//
//   node scripts/final-handins.mjs comm3            says what it would file
//   node scripts/final-handins.mjs comm3 --write    files the rows
import { readFileSync } from "node:fs";

const ROOT = new URL("../", import.meta.url);
const SUPABASE_URL = readFileSync(new URL("src/storage-shim.js", ROOT), "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(new URL(".env.local", ROOT), "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
  .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!key) { console.error("No SUPABASE_SERVICE_ROLE_KEY in .env.local."); process.exit(1); }
const H = { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" };
const cls = process.argv[2] || "", write = process.argv.includes("--write");
if (!["comm3", "comm118", "comm999"].includes(cls)) { console.error("Which class? comm3, comm118 or comm999."); process.exit(1); }

const list = await fetch(`${SUPABASE_URL}/storage/v1/object/list/instructor`, { method: "POST", headers: H, body: JSON.stringify({ prefix: `exhibits/${cls}/`, limit: 1000 }) }).then(r => r.json());
const ids = list.map(x => x.name).filter(n => /^[a-f0-9]{10}\.json$/.test(n));
const docs = (await Promise.all(ids.map(n => fetch(`${SUPABASE_URL}/storage/v1/object/instructor/exhibits/${cls}/${n}`, { headers: H, cache: "no-store" }).then(r => (r.ok ? r.json() : null))))).filter(d => d && d.id && !d.staff);
const DUE = Date.parse(readFileSync(new URL("src/engine/exhibit/model.js", ROOT), "utf8").match(/FINAL_DUE = "([^"]+)"/)[1]);
const some = (d) => String(d.headline || "").trim() || (d.pages || []).some(p => (p.blocks || []).length) || d.film?.url || d.film?.audio || d.html?.url;
const have = await fetch(`${SUPABASE_URL}/rest/v1/worksheet_sheets?select=viewer_id,submitted_at&worksheet_key=eq.final-submit&group_key=eq.${cls}`, { headers: H }).then(r => r.json());
const filedFor = new Set(have.filter(r => r.submitted_at).map(r => r.viewer_id));
const empty = docs.filter(d => !d.final && !some(d));
const rows = docs.filter(d => !d.final && some(d)).flatMap(d => (d.makers || []).filter(m => !filedFor.has(m)).map(m => ({ worksheet_key: "final-submit", group_key: cls, viewer_id: m, submitted_at: new Date(DUE).toISOString(), first_submitted_at: new Date(DUE).toISOString() })));
console.log(`${cls}: ${docs.length} projects, ${docs.filter(d => d.final).length} submitted by the team, ${rows.length} rows to file at the lock, ${empty.length} with nothing on the page.`);
empty.forEach(d => console.log("  nothing on the page: " + (d.names || []).join(" and ")));
if (Date.now() < DUE) { console.log("The builder has not locked yet. Nothing written."); process.exit(0); }
if (!write || !rows.length) { if (rows.length) console.log("Nothing written. Add --write to file them."); process.exit(0); }
const r = await fetch(`${SUPABASE_URL}/rest/v1/worksheet_sheets?on_conflict=worksheet_key,group_key,viewer_id`, { method: "POST", headers: { ...H, Prefer: "return=representation,resolution=merge-duplicates" }, body: JSON.stringify(rows) });
const back = r.ok ? await r.json() : [];
if (back.length !== rows.length) { console.error(`The store took ${back.length} of ${rows.length} rows (${r.status}).`); process.exit(1); }
console.log(`Filed ${back.length} rows.`);
