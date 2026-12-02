// Put the audio story grades and comments on COMM 3's grade board. It sorts
// the cards and writes the comments. With --release it also releases them.
// Andrew, 2026-12-01: "release grades".
//
// The letters are the TA proposal with his changes laid over it
// (instructor/comm3-audio-story-ta.json and comm3-audio-story-moves.json in
// the private bucket), worked out by the same sums as TA mode. The comment is
// what the card in TA mode shows: the explanation when a grade was lowered,
// his own words, the two numbered lists (comm3-audio-story-read.json), then
// the four parts with their letters. Student names live in the bucket, not in
// this repo.
//
//   esbuild scripts/comm3-audio-story-grade.mjs --bundle --platform=node --format=esm --packages=external --jsx=automatic --loader:.js=jsx --outfile=node_modules/.grade-as.mjs && node node_modules/.grade-as.mjs
//   ... node node_modules/.grade-as.mjs --show "<name>"
//   ... node node_modules/.grade-as.mjs --write            cards and comments, not released
//   ... node node_modules/.grade-as.mjs --write --release  and released

import { readFileSync } from "node:fs";
import { releaseCounts, placeCard, writeCard, releasePatch, boardOf, BUCKETS, cardLetter, bucketOf } from "../src/engine/grades.js";
import { noticeOf, finalOf, lettersOf, dirSay, workSay, NOTICE_OPEN } from "../src/engine/audiostory/storygrade.js";

const ROOT = process.cwd() + "/";
const SUPABASE_URL = readFileSync(ROOT + "src/storage-shim.js", "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(ROOT + ".env.local", "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
  .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!key) { console.error("No SUPABASE_SERVICE_ROLE_KEY in .env.local."); process.exit(1); }
const H = { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" };
const write = process.argv.includes("--write"), release = process.argv.includes("--release");
const show = process.argv.includes("--show") ? process.argv[process.argv.indexOf("--show") + 1] : "";
const ID = "comm3-f26-v1", PLAN = "comm3-f26-v1-plan", AID = "audio";
// The same link the card in TA mode carries (schedulingLinkOf).
const MEET = readFileSync(ROOT + "src/instructors.js", "utf8").match(/SCHEDULING_LINK = "([^"]+)"/)[1];

const bucket = async (name) => { const r = await fetch(`${SUPABASE_URL}/storage/v1/object/instructor/${name}`, { headers: H }); return r.ok ? r.json() : null; };
const ta = await bucket("comm3-audio-story-ta.json"), movesFile = (await bucket("comm3-audio-story-moves.json")) || {}, read = await bucket("comm3-audio-story-read.json");
if (!ta || !read) throw new Error("the proposal or the read is not in the bucket");
const moves = movesFile.moves || movesFile, W = ta.weights;

const PLACE = { "A": ["a", ""], "A-": ["a", "-"], "B+": ["b", "+"], "B": ["b", ""], "B-": ["b", "-"], "C+": ["c", "+"], "C": ["c", ""], "C-": ["c", "-"], "D+": ["d", "+"], "D": ["d", ""], "F": ["f", ""] };
const PARTS = [["sound", "Sound"], ["story", "Storytelling"], ["dir", "Directions"], ["work", "Work"]];
const minus = (l) => String(l).replace("-", "−");
const numbered = (list) => list.map((x, i) => (i + 1) + ". " + x).join("\n");

// Andrew, 2026-12-01, of the three with no audio: "even F on the assignment."
// Then, of the same three: "you won't be able to pass the class without this submitted."
const NO_AUDIO = "You won't be able to pass the class without this submitted.";
const people = ta.students.map(s => {
  if (!s.letters) return { name: s.name, overall: "F", comment: NO_AUDIO };
  const m = moves[s.id], c = lettersOf(s, m), overall = finalOf(s, m, W), notice = noticeOf(s, m, W, ta.due);
  const say = (read.students[String(s.email || "").trim().toLowerCase()] || {}).say || {};
  const out = [];
  if (notice) { out.push(NOTICE_OPEN); notice.forEach(x => out.push("**" + x.h + "**\n" + x.text)); }
  if (say.top) out.push(say.top);
  if ((say.liked || []).length) out.push("**Things I liked**\n" + numbered(say.liked));
  if ((say.work || []).length) out.push("**Things I'll encourage you to work on**\n" + numbered(say.work));
  const lines = { sound: [], story: [], dir: dirSay(s), work: workSay(s) };
  // A comment marked bare is his words alone. Andrew, 2026-12-01, of a
  // student told he cannot receive a grade: "remove all this".
  if (!say.bare) PARTS.forEach(([k, t]) => out.push(["**" + t + ": " + minus(c[k]) + "**", ...lines[k]].join("\n")));
  if (notice) out.push("Meet with me: " + MEET);
  return { name: s.name, overall, comment: out.join("\n\n") };
});

const get = async (q) => { const r = await fetch(`${SUPABASE_URL}/rest/v1/${q}`, { headers: H }); if (!r.ok) throw new Error(`read ${q}: ${r.status}`); return r.json(); };
const rowOf = async (id) => ((await get(`app_data?id=eq.${id}&select=data`))[0] || {}).data;
const cls = await rowOf(ID), plan = await rowOf(PLAN);
if (!cls || !plan) throw new Error("no class row or no plan row");
const where = plan.gradeBoard ? PLAN : cls.gradeBoard ? ID : null;
if (!where) throw new Error("neither row has a gradeBoard");
if (where !== PLAN) throw new Error("the board is not on the plan row; this script writes the board there and the log on the class row");
// The board is the plan row's and the work log is the class row's. Worked on
// as one view and written back to the row each belongs to. The first release
// from this script, 2026-12-01, wrote the log onto the plan row, where it hid
// the class row's whole log from every page and was then saved over it.
const { assignmentLog: stray, ...planOnly } = plan;
if (stray) console.log("WARNING: the plan row carries an assignmentLog. Run scripts/comm3-log-restore.mjs first.");
const cur = { ...planOnly, assignmentLog: cls.assignmentLog || {} };
const board = boardOf(cur, AID);
console.log(`board on ${where}; cards now: ${Object.keys(board.cards || {}).length}, sorted ${Object.values(board.cards || {}).filter(c => c.bucket).length}, released: ${board.released ? new Date(board.released.at).toISOString() : "no"}`);

const roster = (plan.students || []).map(s => s.name);
const missing = people.filter(p => !roster.includes(p.name)).map(p => p.name);
if (missing.length) throw new Error("not on the roster by that name: " + missing.join(", "));
const bad = people.filter(p => !PLACE[p.overall] || !BUCKETS.find(b => b.id === PLACE[p.overall][0]));
if (bad.length) throw new Error("no column for: " + bad.map(p => p.name + " (" + p.overall + ")").join(", "));
const had = people.filter(p => (board.cards || {})[p.name] && (board.cards[p.name].comment || "").trim());
if (had.length) console.log("already carry a comment on the board, which this would replace: " + had.map(p => p.name).join(", "));

let next = cur;
const now = Date.now();
people.forEach((p, i) => {
  const [b, sign] = PLACE[p.overall];
  next = writeCard(next, AID, p.name, { comment: p.comment, sign }, now + i);
  next = placeCard(next, AID, p.name, b, now + i);
});
const counts = {};
people.forEach(p => { counts[p.overall] = (counts[p.overall] || 0) + 1; });
console.log(people.length + " students: " + Object.keys(PLACE).filter(k => counts[k]).map(k => counts[k] + " " + k).join(", "));

// On a board already released, how many students a release would reach.
console.log("a release now would send: " + JSON.stringify(releaseCounts(next, AID)));
const after = releasePatch(next, AID, now + people.length, {});
const sent = people.map(p => (after.assignmentLog[AID][p.name] || []).filter(e => e.board).pop());
const wrong = people.filter((p, i) => !sent[i] || sent[i].letter !== p.overall);
console.log(wrong.length ? "A release would NOT send the right letter to: " + wrong.map((p) => p.name + " (" + p.overall + " reads " + ((sent[people.indexOf(p)] || {}).letter) + ")").join(", ") : "a release would send every student the letter above");
if (show) { const p = people.find(x => x.name.toLowerCase().includes(show.toLowerCase())); if (p) console.log(`\n--- ${p.name}, ${cardLetter(next.gradeBoard[AID].cards[p.name], bucketOf(PLACE[p.overall][0]))} ---\n${p.comment}\n`); }

if (!write) { console.log("\nNothing written. Say --write to sort the cards and write the comments, and --release with it to release."); process.exit(0); }
if (wrong.length) throw new Error("not writing: the letters would not come out right");
const { assignmentLog: logOut, ...planOut } = release ? after : next;
if (stray) throw new Error("not writing while the plan row carries an assignmentLog");
const w = await fetch(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=id`, {
  method: "POST", headers: { ...H, Prefer: "return=representation,resolution=merge-duplicates" },
  body: JSON.stringify({ id: PLAN, data: planOut, updated_at: new Date().toISOString() }),
});
if (!w.ok) throw new Error(`write ${PLAN}: ${w.status} ${(await w.text()).slice(0, 200)}`);
if (release) {
  // The class row as it is this second, with only this challenge's log changed.
  const fresh = await rowOf(ID);
  const w2 = await fetch(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=id`, {
    method: "POST", headers: { ...H, Prefer: "return=representation,resolution=merge-duplicates" },
    body: JSON.stringify({ id: ID, data: { ...fresh, assignmentLog: { ...(fresh.assignmentLog || {}), [AID]: logOut[AID] } }, updated_at: new Date().toISOString() }),
  });
  if (!w2.ok) throw new Error(`write ${ID}: ${w2.status} ${(await w2.text()).slice(0, 200)}`);
}
console.log(`wrote ${where}: ${people.length} cards sorted with comments on ${AID}. ${release ? "Released." : "Not released."}`);
