// Put the two lists that open each audio story comment on the review page,
// beside the Sound and Storytelling lines that
// comm3-audio-story-notes-push.mjs puts there.
//
// Andrew, 2026-12-01: "i want it to start with: things i liked (and keep each
// one pretty brief) and things I'll encourage you to work on (and then list
// some in my language, all encouraging)."
//
// The lines are Claude's draft in his voice, kept outside this repo in
// ~/Projects/audio-story-grading/ta-mode/comments.json, keyed by student id:
// { liked: [...], work: [...] }. A copy is also put in the private instructor bucket as
// comm3-audio-story-comments.json, so the other machine can read the file.
// This adds `liked` and `work` to each student's `say` in
// comm3-audio-story-read.json and changes nothing else in that file.
//
//   node scripts/comm3-audio-story-opens-push.mjs           prints
//   node scripts/comm3-audio-story-opens-push.mjs --write   uploads

import { readFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";

const ROOT = new URL("../", import.meta.url);
const SUPABASE_URL = readFileSync(new URL("src/storage-shim.js", ROOT), "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(new URL(".env.local", ROOT), "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
  .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const key = env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: "Bearer " + key };
const at = (name) => `${SUPABASE_URL}/storage/v1/object/instructor/${name}`;
const get = async (name) => { const r = await fetch(at(name), { headers: H }); return r.ok ? r.json() : null; };
const put = async (name, body) => { const r = await fetch(at(name), { method: "POST", headers: { ...H, "Content-Type": "application/json", "x-upsert": "true" }, body: JSON.stringify(body) }); console.log(r.ok ? "Uploaded " + name + "." : "Upload failed: " + r.status + " " + (await r.text())); };

const READ = "comm3-audio-story-read.json";
const read = await get(READ), ta = await get("comm3-audio-story-ta.json");
if (!read || !read.students || !ta) { console.error("The read or the proposal is not in the bucket."); process.exit(1); }
// comments.melded.json is the same lists with his dictated pass of 2026-12-01
// laid over them (ta-mode/meld.mjs): his own points lead the work list, and
// `top` holds his positive words. "Anytime about like a positive note like
// that, please put it up top."
const TA_DIR = homedir() + "/Projects/audio-story-grading/ta-mode/";
const lines = JSON.parse(readFileSync(TA_DIR + (existsSync(TA_DIR + "comments.melded.json") ? "comments.melded.json" : "comments.json"), "utf8"));

let n = 0;
const none = [], lost = [];
for (const s of ta.students) {
  if (!s.letters) continue;
  const c = lines[s.id], email = String(s.email || "").trim().toLowerCase();
  if (!c || (!(c.liked || []).length && !c.top)) { none.push(s.name); continue; }
  if (!read.students[email]) { lost.push(s.name); continue; }
  const { open, next, top, bare, ...kept } = read.students[email].say || {};
  read.students[email].say = { ...kept, ...(c.top ? { top: c.top } : {}), ...(c.bare ? { bare: true } : {}), liked: c.liked, work: c.work || [] };
  n++;
}
console.log(`${n} students have the two lists.`);
if (none.length) console.log("A story and no lists: " + none.join(", "));
if (lost.length) console.log("Lists and no read on the page: " + lost.join(", "));

if (!process.argv.includes("--write")) { console.log("Nothing uploaded. Say --write to upload."); process.exit(0); }
await put("comm3-audio-story-comments.json", lines);
await put(READ, read);
