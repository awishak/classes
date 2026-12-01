// Put the lines a student will read about Sound and Storytelling on the audio
// story review page, so each card can show the comment as the student gets it.
//
// Andrew, 2026-12-01, of the cards on ?review: "what is the overall grade, and
// what are the flags for me to pay attention to, and then show me what their
// comment will look like."
//
// The lines are Claude's draft in his voice, kept outside this repo in
// ~/Projects/audio-story-grading/claude-notes.json, keyed by student id:
// np and ne for Sound (what worked, next time), sp and se for Storytelling.
// This adds them to each student in comm3-audio-story-read.json as `say` and
// changes nothing else in that file. Run it again after the lines change.
//
//   node scripts/comm3-audio-story-notes-push.mjs           prints
//   node scripts/comm3-audio-story-notes-push.mjs --write   uploads

import { readFileSync } from "node:fs";
import { homedir } from "node:os";

const ROOT = new URL("../", import.meta.url);
const SUPABASE_URL = readFileSync(new URL("src/storage-shim.js", ROOT), "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(new URL(".env.local", ROOT), "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
  .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const key = env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: "Bearer " + key };
const at = (name) => `${SUPABASE_URL}/storage/v1/object/instructor/${name}`;
const get = async (name) => { const r = await fetch(at(name), { headers: H }); return r.ok ? r.json() : null; };

const READ = "comm3-audio-story-read.json";
const read = await get(READ), ta = await get("comm3-audio-story-ta.json");
if (!read || !read.students || !ta) { console.error("The read or the proposal is not in the bucket."); process.exit(1); }
const notes = JSON.parse(readFileSync(homedir() + "/Projects/audio-story-grading/claude-notes.json", "utf8"));

let put = 0;
const none = [], lost = [];
for (const s of ta.students) {
  if (!s.letters) continue;
  const n = notes[s.id], email = String(s.email || "").trim().toLowerCase();
  if (!n) { none.push(s.name); continue; }
  if (!read.students[email]) { lost.push(s.name); continue; }
  read.students[email].say = { ...(read.students[email].say || {}), sound: [n.np, n.ne].filter(Boolean), story: [n.sp, n.se].filter(Boolean) };
  put++;
}
console.log(`${put} students have lines.`);
if (none.length) console.log("A story and no lines: " + none.join(", "));
if (lost.length) console.log("Lines and no read on the page: " + lost.join(", "));

if (!process.argv.includes("--write")) { console.log("Nothing uploaded. Say --write to upload."); process.exit(0); }
const r = await fetch(at(READ), { method: "POST", headers: { ...H, "Content-Type": "application/json", "x-upsert": "true" }, body: JSON.stringify(read) });
console.log(r.ok ? "Uploaded " + READ + "." : "Upload failed: " + r.status + " " + (await r.text()));
