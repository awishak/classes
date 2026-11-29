// Put the proposed audio story grades where TA mode finds the file:
// comm3-audio-story-ta.json in the private instructor bucket. The proposal
// names students and this repo is public, so the file is never in the repo;
// /api/sitdown-sheet?sheet=audio-story-ta hands the file to a signed-in
// instructor and nobody else (src/engine/audiostory/storyta.jsx). No student
// route reads this file.
//
// Andrew, 2026-11-28: "i don't want it on claude.ai. i want it on my site."
//
// Reads ~/Projects/audio-story-grading/ta-mode/data.json, { built, due,
// students: [...] }, one row a student on the roster with the four proposed
// letters, the reasons, the flags and the read.
//
//   node scripts/comm3-audio-story-ta-push.mjs           prints
//   node scripts/comm3-audio-story-ta-push.mjs --write   uploads

import { readFileSync } from "node:fs";
import { homedir } from "node:os";

const ROOT = new URL("../", import.meta.url);
const SUPABASE_URL = readFileSync(new URL("src/storage-shim.js", ROOT), "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(new URL(".env.local", ROOT), "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
  .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!key) { console.error("No SUPABASE_SERVICE_ROLE_KEY in .env.local."); process.exit(1); }
const PATH = "instructor/comm3-audio-story-ta.json";

const text = readFileSync(homedir() + "/Projects/audio-story-grading/ta-mode/data.json", "utf8");
const file = JSON.parse(text);
if (!Array.isArray(file.students) || !file.students.length) { console.error("No students in the file."); process.exit(1); }
const graded = file.students.filter(s => s.letters);
console.log(`${file.students.length} students, ${graded.length} with letters, ${file.students.length - graded.length} not submitted, ${text.length} bytes.`);
if (!process.argv.includes("--write")) { console.log("Nothing uploaded. Run again with --write."); process.exit(0); }
const r = await fetch(`${SUPABASE_URL}/storage/v1/object/${PATH}`, { method: "POST", headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json", "x-upsert": "true" }, body: text });
if (!r.ok) { console.error(`The store said ${r.status}: ${await r.text()}`); process.exit(1); }
console.log("Uploaded to " + PATH + ".");
