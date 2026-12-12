// COMM 3 and COMM 118: Andrew's replies on 2026-12-11 to the students who
// asked where to submit the final project (Lucy Kate Murray, Sophia Alvarenga,
// Riley Gorr), how to delete a page (Parker Fryberger) and why a YouTube
// timestamp did not play (Jaycee Sullivan). Andrew: "can you let them know in
// the simplest terms. and let the other submit askers know". A note on each
// thread, the shape the inbox's replyPatch writes (owed.js). Each class row is
// read and written back at once; only these threads change. A student whose
// last word is no longer theirs is skipped.
//
//   node scripts/final-submit-replies.mjs           prints
//   node scripts/final-submit-replies.mjs --write   writes

import { readFileSync } from "node:fs";

const SUBMIT = "There is now a Submit button at the top right of the builder. You do not have to press it. Whatever is on your page at 11:59 PM tonight is your submission.";
const REPLIES = {
  "comm118-f26-v1": {
    "Lucy Kate Murray": SUBMIT,
    "Sophia Alvarenga": SUBMIT,
  },
  "comm3-f26-v1": {
    "Riley Gorr": SUBMIT,
    "Parker Fryberger": "To delete a page, go to the Pre-production step. Under Your pages, press Remove the page.",
    "Jaycee Sullivan": "That was a problem with the builder and it is fixed. Your videos now start at the time in your link. You do not need to paste the links again.",
  },
};

const ROOT = new URL("../", import.meta.url);
const SUPABASE_URL = readFileSync(new URL("src/storage-shim.js", ROOT), "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(new URL(".env.local", ROOT), "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
  .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const key = env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" };
const write = process.argv.includes("--write");

for (const [ROW, people] of Object.entries(REPLIES)) {
  const cur = ((await (await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${ROW}&select=data`, { headers: H })).json())[0] || {}).data;
  if (!cur?.threads) throw new Error("no threads on " + ROW);
  const threads = { ...cur.threads };
  const done = [];
  let n = 0;
  for (const [name, text] of Object.entries(people)) {
    const thread = threads[name];
    if (!thread) { console.log(ROW, name, "SKIPPED: no thread"); continue; }
    const last = thread[thread.length - 1];
    if (last.from !== "student") { console.log(ROW, name, "SKIPPED: the last word is not the student's any more"); continue; }
    const ts = Date.now() + n++;
    threads[name] = [...thread, { id: ts.toString(36) + Math.random().toString(36).slice(2, 7), ts, from: "instructor", kind: "note", text }];
    done.push(name);
    console.log(`\n${ROW} | ${name}\n  answers: ${String(last.text).slice(0, 90)}\n  adds: ${text}`);
  }
  if (!write || !done.length) continue;
  const before = Object.keys(cur.assignmentLog || {}).length;
  const w = await fetch(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=id`, { method: "POST", headers: { ...H, Prefer: "return=representation,resolution=merge-duplicates" }, body: JSON.stringify({ id: ROW, data: { ...cur, threads }, updated_at: new Date().toISOString() }) });
  if (!w.ok) throw new Error("write " + ROW + ": " + w.status);
  const back = (await w.json())[0].data;
  for (const name of done) console.log("wrote", ROW, name, "| thread has", back.threads[name].length, "messages, last from", back.threads[name].at(-1).from);
  console.log(ROW, "log holds", Object.keys(back.assignmentLog || {}).length, "challenges (was " + before + ")");
}
if (!write) console.log("\nNothing written. Say --write.");
