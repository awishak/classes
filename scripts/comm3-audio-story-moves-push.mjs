// Put the letters from his dictated pass over the audio stories into the
// file TA mode reads his changes from, comm3-audio-story-moves.json in the
// private instructor bucket. Andrew, 2026-12-01, grading by voice: "bump up
// everybody's sound scores a little bit", "give her a B minus overall".
//
// Reads ~/Projects/audio-story-grading/ta-mode/moves.melded.json, written by
// meld.mjs there: { [roster id]: { sound, story, dir, work, overall } }. Each
// row is laid over what the bucket holds for that student, so a letter he
// changed on the page since stays unless the dictation names the same part.
//
//   node scripts/comm3-audio-story-moves-push.mjs           prints
//   node scripts/comm3-audio-story-moves-push.mjs --write   uploads

import { readFileSync } from "node:fs";
import { homedir } from "node:os";

const ROOT = new URL("../", import.meta.url);
const SUPABASE_URL = readFileSync(new URL("src/storage-shim.js", ROOT), "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(new URL(".env.local", ROOT), "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
  .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const key = env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: "Bearer " + key };
const at = `${SUPABASE_URL}/storage/v1/object/instructor/comm3-audio-story-moves.json`;

const mine = JSON.parse(readFileSync(homedir() + "/Projects/audio-story-grading/ta-mode/moves.melded.json", "utf8"));
const r = await fetch(at, { headers: H });
const file = (r.ok ? await r.json() : null) || { moves: {} };
const now = new Date().toISOString();
let n = 0;
for (const [id, m] of Object.entries(mine)) { file.moves[id] = { ...(file.moves[id] || {}), ...m, at: now }; n++; }
console.log(`${n} students with a letter from the dictation, ${Object.values(mine).filter(m => m.overall).length} with an overall he said. ${Object.keys(file.moves).length} rows in the file after.`);
if (!process.argv.includes("--write")) { console.log("Nothing uploaded. Say --write to upload."); process.exit(0); }
const w = await fetch(at, { method: "POST", headers: { ...H, "Content-Type": "application/json", "x-upsert": "true" }, body: JSON.stringify(file) });
console.log(w.ok ? "Uploaded." : "Upload failed: " + w.status + " " + (await w.text()));
