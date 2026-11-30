// Releases COMM 3's final project teams, the same change the Release button on
// the preferences review makes: released true on comm3-final-prefs.json, and
// nothing else in the file touched. Andrew, 2026-11-30: "that pre production
// document can now be open."
//
//   node scripts/comm3-final-release.mjs            prints
//   node scripts/comm3-final-release.mjs --write    writes
import { readFileSync } from "node:fs";
const ROOT = new URL("../", import.meta.url);
const SUPABASE_URL = readFileSync(new URL("src/storage-shim.js", ROOT), "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(new URL(".env.local", ROOT), "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
  .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const key = env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: "Bearer " + key };
const at = `${SUPABASE_URL}/storage/v1/object/instructor/comm3-final-prefs.json`;
const r = await fetch(at, { headers: H });
if (!r.ok) throw new Error("read: " + r.status);
const file = await r.json();
console.log("released " + file.released + ", pairs " + (file.pairs || []).length + ", individual " + (file.solo || []).length);
if (!process.argv.includes("--write")) { console.log("Nothing written. Add --write."); process.exit(0); }
const w = await fetch(at, { method: "POST", headers: { ...H, "Content-Type": "application/json", "x-upsert": "true" }, body: JSON.stringify({ ...file, released: true, at: new Date().toISOString() }) });
if (!w.ok) throw new Error("write: " + w.status + " " + (await w.text()));
const back = await (await fetch(at, { headers: H, cache: "no-store" })).json();
console.log("Written. Reads back released " + back.released + ", pairs " + (back.pairs || []).length + ", individual " + (back.solo || []).length);
