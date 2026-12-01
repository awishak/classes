// Put the overall letter, worked out by the TA mode rules, on the audio story
// review page in place of the letter read off the transcript alone.
//
// Andrew, 2026-11-30, of two A's on ?review, one with no first-attempt
// recording and both late: "update it given what we've worked on ... we
// created rules for this today and yesterday."
//
// The review page reads comm3-audio-story-read.json from the private
// instructor bucket, a `letter` and a `why` for each student. This reads that
// file, the TA proposal and the letters he changed in TA mode, and rewrites
// `letter` and `why` with the sums of src/engine/audiostory/storyta.jsx. The
// transcript letter and its reason are kept on each student as `storyLetter`
// and `storyWhy`, and the notes as `notesBefore`, so running this again starts
// from them and the file can be put back. A copy of the file as found is
// saved beside the grading folder before anything is uploaded.
//
//   node scripts/comm3-audio-story-read-rules.mjs           prints
//   node scripts/comm3-audio-story-read-rules.mjs --write   uploads

import { readFileSync, writeFileSync, existsSync } from "node:fs";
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
if (!read || !ta) { console.error("The read or the proposal is not in the bucket."); process.exit(1); }
const movesFile = (await get("comm3-audio-story-moves.json")) || {};
const moves = movesFile.moves || movesFile;

const LS = ["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "F"];
const PT = { A: 4, "A-": 3.7, "B+": 3.3, B: 3, "B-": 2.7, "C+": 2.3, C: 2, "C-": 1.7, "D+": 1.3, D: 1, F: 0 };
const PARTS = [["sound", "Sound"], ["story", "Storytelling"], ["dir", "Directions"], ["work", "Work"]];
const W = ta.weights || { sound: 0.15, story: 0.25, dir: 0.2, work: 0.4 };
const down = (l, n) => LS[Math.min(LS.length - 1, LS.indexOf(l) + n)];
const near = (x) => LS.reduce((b, l) => (Math.abs(PT[l] - x) < Math.abs(PT[b] - x) ? l : b), "A");
const CAP_SAY = { "D+": "no pre-production", "B-": "no source that counts", "B+": "one source that counts" };

const worked = (s) => {
  const m = moves[s.id] || {};
  const c = { sound: m.sound || s.letters.sound, story: m.story || s.letters.story, dir: m.dir || s.letters.dir, work: m.work || s.letters.work, late: m.late || (s.late === "call" ? "one" : s.late) };
  const b = near(PARTS.reduce((n, [k]) => n + W[k] * PT[c[k]], 0));
  const ceil = (x) => (s.cap && LS.indexOf(x) < LS.indexOf(s.cap) ? s.cap : x);
  const pre = s.pre === "Not submitted", n = c.late === "one" ? 3 : c.late === "two" ? 6 : 0;
  const floor = (x) => (LS.indexOf(x) > LS.indexOf("D") ? "D" : x);
  const final = pre ? floor(down(ceil(b), n)) : ceil(down(b, n));
  const say = [PARTS.map(([k, t]) => t + " " + c[k]).join(", ") + " come to " + b + "."];
  const lateSay = n ? "Handed in " + s.handed + ", " + (n === 3 ? "one letter" : "two letters") + " down for late." : "";
  const capSay = s.cap && ceil(b) !== b ? "No higher than " + s.cap + " with " + CAP_SAY[s.cap] + "." : "";
  // The order the overall is worked out in: with no pre-production the
  // ceiling comes first and late comes off the ceiling.
  if (pre) { if (capSay) say.push(capSay); if (lateSay) say.push(lateSay); }
  else { if (lateSay) say.push(lateSay); if (s.cap && ceil(down(b, n)) !== down(b, n)) say.push("No higher than " + s.cap + " with " + CAP_SAY[s.cap] + "."); }
  if (s.pre !== "Complete") say.push("Pre-production: " + s.pre + ".");
  if (Object.keys(m).some(k => k !== "at")) say.push("You changed a letter in TA mode.");
  return { final, alone: b, say: say.join(" ") };
};

const notesBefore = read.notesBefore || read.notes || [];
const next = { ...read, notesBefore, students: { ...read.students } };
const count = {}, lines = [];
for (const s of ta.students) {
  const k = String(s.email || "").trim().toLowerCase(), mine = read.students[k];
  if (!s.letters || !mine) { if (s.letters && !mine) console.log("In the proposal with no read: " + s.name); continue; }
  const storyLetter = mine.storyLetter || mine.letter, storyWhy = mine.storyWhy || mine.why || "";
  const w = worked(s);
  count[w.final] = (count[w.final] || 0) + 1;
  next.students[k] = { ...mine, storyLetter, storyWhy, letter: w.final, why: "Overall " + w.final + " by the rules. " + w.say + " The story alone read as " + storyLetter + ". " + storyWhy };
  if (w.final !== storyLetter) lines.push(s.name + ": " + storyLetter + " -> " + w.final + ". " + w.say);
}
const spread = LS.filter(l => count[l]).map(l => l + " " + count[l]).join(", ");
next.notes = [
  "The letter on each row is now the overall by the TA mode rules: four parts (Sound 15, Storytelling 25, Directions 20, Work 40), source ceilings, the D+ ceiling with no pre-production, and late. The transcript letter is named in each student's reason. Overall: " + spread + ".",
  ...notesBefore.map(n => n.replace(", and the letters do not count lateness or the pre-production. Those are flagged on each student for you to weigh.", ". These notes were written about the transcript letters, before the rules.").replace(/^The letters: /, "The transcript letters: ")),
];
next.at = new Date().toISOString();

console.log(lines.length + " letters change, " + (Object.keys(count).reduce((n, l) => n + count[l], 0) - lines.length) + " stay.\n");
lines.forEach(l => console.log(l));
console.log("\nOverall: " + spread + ".");
if (!process.argv.includes("--write")) { console.log("\nNothing uploaded. Run again with --write."); process.exit(0); }
const keep = homedir() + "/Projects/audio-story-grading/read-before-rules-2026-11-30.json";
if (!existsSync(keep)) writeFileSync(keep, JSON.stringify(read));
const r = await fetch(at(READ), { method: "POST", headers: { ...H, "Content-Type": "application/json", "x-upsert": "true" }, body: JSON.stringify(next) });
if (!r.ok) { console.error(`The store said ${r.status}: ${await r.text()}`); process.exit(1); }
console.log("\nUploaded. The file as found is at " + keep + ".");
