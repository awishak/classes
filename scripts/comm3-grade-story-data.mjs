// The counts behind /comm3/how-to-do-well, the story he projects for COMM 3.
//
// Andrew, 2026-12-01: "if you just follow instructions and turn things in on
// time and do your work, you're probably doing pretty darn well in the class",
// shown as charts: the spread of grades, split by who did a thing and who did
// not. This uploads comm3-grade-story.json to the private instructor bucket,
// counts by letter and nothing else. The repo is public, so the counts are
// not kept in it, and neither is any student's name.
//
// Reads the class and plan rows (grades, roster, year), the TA file
// (~/Projects/audio-story-grading/ta-mode/data.json: pre-production, late,
// sources, reviews, the read of each story), the pull beside it (hand-in
// times, voices) and the read file in the bucket (the timeline by voice).
//
//   node scripts/comm3-grade-story-data.mjs           prints
//   node scripts/comm3-grade-story-data.mjs --write   uploads
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
const ROOT = new URL("../", import.meta.url);
const SUPABASE_URL = readFileSync(new URL("src/storage-shim.js", ROOT), "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(new URL(".env.local", ROOT), "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
  .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const key = env.SUPABASE_SERVICE_ROLE_KEY, H = { apikey: key, Authorization: "Bearer " + key };
const row = async (id) => ((await (await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${id}&select=data`, { headers: H })).json())[0] || {}).data;
const J = (p) => JSON.parse(readFileSync(p, "utf8"));
const cls = await row("comm3-f26-v1"), plan = await row("comm3-f26-v1-plan");
const read = await (await fetch(`${SUPABASE_URL}/storage/v1/object/instructor/comm3-audio-story-read.json`, { headers: H })).json();
const DIR = homedir() + "/Projects/audio-story-grading/";
const ta = J(DIR + "ta-mode/data.json"), raw = J(DIR + "data.json");
// What he asked each student to work on after pre-production: the notes he
// released Nov 12, numbered, each with a heading ("1. Interviews: ...").
const preNotes = (await (await fetch(`${SUPABASE_URL}/storage/v1/object/instructor/comm3-audio-pre-notes.json`, { headers: H })).json()).notes || {};
const OVERRIDES = existsSync(new URL("private/gradestory-overrides.json", ROOT)) ? J(new URL("private/gradestory-overrides.json", ROOT)) : {};
if (plan.assignmentLog || Object.keys(cls.assignmentLog || {}).length < 13) throw new Error("the work log is not whole; stop");

export const LS = ["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "F"];
const SCORE = { A: 95, B: 85, C: 75, D: 65 };
const gradeOf = (aid, name) => ((cls.assignmentLog[aid] || {})[name] || []).filter(e => !e.deleted && e.type === "grade").pop();
// The same sum as standingOf in grades.js, kept as a number.
const scoreOf = (g) => { if (!g || g.score == null || g.score === "") return null; const m = String(g.letter || "").match(/^([A-D])([+-])$/); return m && Number(g.score) === SCORE[m[1]] ? SCORE[m[1]] + (m[2] === "+" ? 3 : -3) : Number(g.score); };
// Claude's cutoffs for a plus and a minus on the overall; he said yes to them 2026-12-01.
const letterOf = (n) => n >= 93 ? "A" : n >= 90 ? "A-" : n >= 87 ? "B+" : n >= 83 ? "B" : n >= 80 ? "B-" : n >= 77 ? "C+" : n >= 73 ? "C" : n >= 70 ? "C-" : n >= 67 ? "D+" : n >= 60 ? "D" : "F";
const taBy = Object.fromEntries(ta.students.map(s => [s.id, s])), rawBy = Object.fromEntries(raw.students.map(s => [s.id, s]));
const SMALL = ["ex1", "ex2", "ex3", "ex5", "visual-pre", "audio-pre", "audio-ideas", "final-ideas"];
const DUE = Date.parse("2026-11-16T07:59:00Z");

const S = plan.students.filter(s => s.section).map(s => {
  const t = taBy[s.id] || {}, w = rawBy[s.id] || {}, r = t.read || {}, parts = ((read.students[s.email] || {}).timeline || {}).parts || [];
  const g = gradeOf("audio", s.name);
  let sum = 0, wt = 0;
  plan.assignments.forEach(a => { const sc = scoreOf(gradeOf(a.id, s.name)), x = Number(a.weight) || 0; if (sc == null || !x) return; sum += sc * x; wt += x; });
  const bucket = (aid) => (gradeOf(aid, s.name) || {}).bucket;
  const story = !!t.letters, onTime = story && t.late === "none";
  const f = {
    story, ontime: onTime, pre: t.pre === "Complete", sources: story && t.sources.count >= 2, interview: r.interview ? r.interview.has === true : false, reviews: (t.reviews || 0) >= 5, reviewed: t.reviews || 0,
    blocks: parts.filter(p => p[2] === "interview").length >= 2, music: !!(t.kinds || {}).music, clip: !!(t.kinds || {}).broadcast,
    opener: (r.opener || {}).verdict === "meets", closer: (r.closer || {}).verdict === "meets", claim: (r.thesis || {}).verdict === "meets",
    chapters: (Array.isArray(t.chapters) ? t.chapters.length : t.chapters || 0) >= 4, voices: (Array.isArray(w.voices) ? w.voices.length : 0) >= 3, long: (t.secs || 0) >= 240, sound: (t.peer || 0) >= 3,
    early: onTime && w.submitted ? (DUE - Date.parse(w.submitted)) / 36e5 >= 1 : false,
    heard: (t.heard || []).filter(h => h >= 90).length >= 3, visualOn: t.visual ? t.visual.late === false : false, exercise: bucket("ex5") === "complete",
    sec1030: s.section === "10:30", first: ((cls.profiles || {})[s.name] || {}).year === "First-year",
    small: SMALL.filter(a => bucket(a) === "complete").length,
    badLate: !story || t.late === "two" || t.pre === "Not submitted",
  };
  f.five = ["ontime", "pre", "sources", "interview", "reviews"].filter(k => f[k]).length;
  f.all5 = f.five === 5;
  f.bothOn = f.ontime && f.visualOn;
  // The visual story's letter, where it has one of the eleven; a D- reads as D.
  const vg = (gradeOf("visual", s.name) || {}).letter, visual = vg === "D-" ? "D" : LS.includes(vg) ? vg : null;
  f.vOn = t.visual ? t.visual.late === false : false;
  // The marks on the two pieces that lead into the audio story.
  const MARK = { complete: "Complete", "late-c": "Late or revised", "revisions-c": "Late or revised", notquite: "Not quite" };
  f.preMark = MARK[bucket("audio-pre")] || "Incomplete or not submitted";
  f.exMark = MARK[bucket("ex5")] || "Incomplete or not submitted";
  // His note after pre-production, and whether the story did each thing the
  // note asked for. Dynamism counts as done when a quarter or more of the
  // story is something other than the student's narration (Claude's line).
  const heads = [...String((preNotes[s.email] || {}).note || "").matchAll(/^\d+\.\s*([^:\n]{2,40}):/gm)].map(m => m[1].toLowerCase()).join(" | ");
  const k = t.kinds || {}, share = t.secs ? ((k.music || 0) + (k.interview || 0) + (k.broadcast || 0)) / t.secs : 0;
  const asked = { dynamism: /dynamism|sound effects/.test(heads), opening: /opening/.test(heads), thesis: /thesis/.test(heads), closing: /closing|ending/.test(heads), interview: /interview|your dad/.test(heads), info: /new information|sources/.test(heads) };
  const done = { dynamism: share >= 0.25, opening: f.opener, thesis: f.claim, closing: f.closer, interview: f.interview, info: f.sources };
  // A check Andrew corrected by hand: private/gradestory-overrides.json holds
  // { notDone: { <roster id>: [things] } }. Names stay out of this file.
  ((OVERRIDES.notDone || {})[s.id] || []).forEach(x => { done[x] = false; });
  f.asked = Object.keys(asked).filter(x => asked[x]); f.done = f.asked.filter(x => done[x]);
  return { audio: g ? g.letter : null, overall: wt ? letterOf(sum / wt) : null, visual, f };
});

const dist = (xs, k) => { const d = Object.fromEntries(LS.map(l => [l, 0])); xs.forEach(s => { if (s[k]) d[s[k]]++; }); return LS.map(l => d[l]); };
const both = (xs) => ({ n: xs.length, audio: dist(xs, "audio"), overall: dist(xs, "overall"), visual: dist(xs, "visual") });
const graded = S.filter(s => s.audio), withStory = graded.filter(s => s.f.story), onTime = graded.filter(s => s.f.ontime);
// [id, group, did, did not, the students the row is about]
const ROWS = [
  ["ontime", "work", "On time", "Late", graded], ["pre", "work", "Pre-production Complete", "Not Complete", graded], ["sources", "work", "Two or more sources", "Fewer than two", graded],
  ["interview", "work", "Own interview", "No interview", graded], ["reviews", "work", "Reviewed five classmates", "Reviewed fewer", graded], ["all5", "work", "Did all five", "Missed at least one", graded],
  ["blocks", "story", "Two or more interview blocks", "Fewer than two", withStory], ["voices", "story", "Three or more voices", "Fewer than three", withStory], ["opener", "story", "Strong opener", "Weaker opener", withStory],
  ["claim", "story", "Clear claim", "Unclear claim", withStory], ["closer", "story", "Strong closer", "Weaker closer", withStory], ["music", "story", "Music", "No music", withStory],
  ["clip", "story", "Outside clip", "No outside clip", withStory], ["chapters", "story", "Four or more chapters", "Fewer than four", withStory], ["long", "story", "Four minutes or longer", "Under four minutes", withStory],
  ["sound", "story", "Sound rated Clean or better", "Sound rated lower", withStory],
  ["early", "quarter", "Handed in over an hour early", "Handed in during the last hour", onTime], ["heard", "quarter", "Listened to three or more classmates in full", "Listened to fewer", graded],
  ["visualOn", "quarter", "Visual story on time", "Visual story late, or Submit never pressed", graded], ["exercise", "quarter", "Audio exercise Complete", "Not Complete", graded],
  ["sec1030", "who", "10:30 class", "8:00 class", graded], ["first", "who", "First-years", "Sophomores and up", graded],
];
const out = {
  built: new Date().toISOString().slice(0, 10), letters: LS, all: both(graded), everyone: both(S.filter(s => s.overall)),
  rows: ROWS.map(([id, group, yes, no, pool]) => ({ id, group, yes, no, did: both(pool.filter(s => s.f[id])), not: both(pool.filter(s => !s.f[id])) })),
  five: [5, 4, 3, 2, 1, 0].map(k => ({ ...both(graded.filter(s => s.f.five === k)), of: k })),
  counts: [
    ["All eight smaller challenges Complete", s => s.f.small === 8], ["Six or more of the eight Complete", s => s.f.small >= 6], ["Four or more of the eight Complete", s => s.f.small >= 4],
    ["Fewer than four of the eight Complete", s => s.f.small < 4], ["Both stories on time", s => s.f.bothOn], ["Audio story over a day late, missing, or no pre-production", s => s.f.badLate],
  ].map(([label, fn]) => ({ label, ...both(S.filter(s => s.overall).filter(fn)) })),
};
// The scatter at the bottom: one point a story, the letter and how many hours
// before (negative) or after the deadline the story came in. Times are the
// hand-in lines of the TA file, read as Pacific time. No names, sorted by time.
const when = (say) => { const m = String(say || "").match(/([A-Z][a-z]{2}) (\d{1,2}), (\d{1,2}):(\d{2}) (AM|PM)/); if (!m) return null; const mo = { Oct: 10, Nov: 11, Dec: 12 }[m[1]]; if (!mo) return null; const h = (Number(m[3]) % 12) + (m[5] === "PM" ? 12 : 0); const iso = `2026-${mo}-${String(m[2]).padStart(2, "0")}T${String(h).padStart(2, "0")}:${m[4]}:00${mo === 10 ? "-07:00" : "-08:00"}`; return Date.parse(iso); };
const DUES = { audio: Date.parse("2026-11-15T23:59:00-08:00"), visual: Date.parse("2026-10-25T23:59:00-07:00") };
const points = (aid, handedOf) => plan.students.filter(s => s.section && taBy[s.id]).map(s => { const g = gradeOf(aid, s.name), t = when(handedOf(taBy[s.id])); const l = g && g.letter === "D-" ? "D" : g && g.letter; return LS.includes(l) && t ? [l, Math.round(((t - DUES[aid]) / 36e5) * 10) / 10] : null; }).filter(Boolean).sort((x, y) => x[1] - y[1]);
out.scatter = { audio: points("audio", t => t.handed), visual: points("visual", t => (t.visual || {}).handed) };
console.log("scatter", out.scatter.audio.length, "audio", out.scatter.visual.length, "visual; hours", out.scatter.audio[0][1], "to", out.scatter.audio.at(-1)[1], "|", out.scatter.visual[0][1], "to", out.scatter.visual.at(-1)[1]);
// The visual story's spread, on time against late, for the students it has a letter for.
const seen = S.filter(s => s.visual);
out.all.visual = dist(seen, "visual");
out.rows.push({ id: "vLate", group: "visual", yes: "On time", no: "Late, or Submit never pressed", did: both(seen.filter(s => s.f.vOn)), not: both(seen.filter(s => !s.f.vOn)) });
// What was asked for after pre-production, one row a thing: the students asked
// for the thing who did the thing, and the ones asked who did not.
// Andrew, 2026-12-01: "you should also remove students who didn't do any
// comments". A student who reviewed no classmates is out of these charts, so
// the missing reviews do not stand in for the notes.
const noted = graded.filter(s => s.f.asked.length && s.f.reviewed > 0);
[["interview", "an interview"], ["info", "new information or sources"], ["dynamism", "more dynamism"], ["opening", "a stronger opening"], ["closing", "a stronger closing"], ["thesis", "a clearer thesis"]]
  .forEach(([k, say]) => { const a = noted.filter(s => s.f.asked.includes(k)); out.rows.push({ id: "asked-" + k, group: "asked", yes: "Asked for " + say + ", and did", no: "Asked, and did not", did: both(a.filter(s => s.f.done.includes(k))), not: both(a.filter(s => !s.f.done.includes(k))) }); });
const ASKED_ROWS = [["Did everything asked", s => s.f.done.length === s.f.asked.length], ["Did some", s => s.f.done.length > 0 && s.f.done.length < s.f.asked.length], ["Did none", s => s.f.done.length === 0]];
const strip = (pool, rows) => rows.map(([label, fn]) => ({ label, ...both(pool.filter(fn)) }));
out.strips = {
  asked: strip(noted, ASKED_ROWS), askedOn: strip(noted.filter(s => s.f.ontime), ASKED_ROWS), askedLate: strip(noted.filter(s => !s.f.ontime), ASKED_ROWS),
  pre: strip(graded, ["Complete", "Late or revised", "Not quite", "Incomplete or not submitted"].map(m => [m, s => s.f.preMark === m])),
  exercise: strip(graded, ["Complete", "Late or revised", "Not quite", "Incomplete or not submitted"].map(m => [m, s => s.f.exMark === m])),
};
const PT = { A: 4, "A-": 3.7, "B+": 3.3, B: 3, "B-": 2.7, "C+": 2.3, C: 2, "C-": 1.7, "D+": 1.3, D: 1, F: 0 };
const avg = (d) => { const n = d.reduce((a, b) => a + b, 0); return n ? (d.reduce((a, c, i) => a + c * PT[LS[i]], 0) / n).toFixed(2) : "  - "; };
console.log("roster", S.length, "audio grades", graded.length, "stories", withStory.length, "overall", out.everyone.n);
out.rows.forEach(r => console.log(r.id.padEnd(10), String(r.did.n).padStart(2), avg(r.did.audio), avg(r.did.overall), "|", String(r.not.n).padStart(2), avg(r.not.audio), avg(r.not.overall)));
out.five.forEach(r => console.log("five", r.of, String(r.audio.reduce((a, b) => a + b, 0)).padStart(2), avg(r.audio), avg(r.overall), r.audio.join(",")));
out.counts.forEach(r => console.log(String(r.n).padStart(2), avg(r.overall), avg(r.audio), r.label));
Object.entries(out.strips).forEach(([k, rows]) => rows.forEach(r => console.log("strip", k.padEnd(9), String(r.n).padStart(2), avg(r.audio), r.label)));
out.rows.filter(r => r.group === "asked" || r.group === "visual").forEach(r => console.log(r.id.padEnd(16), r.did.n, avg(r.group === "visual" ? r.did.visual : r.did.audio), "|", r.not.n, avg(r.group === "visual" ? r.not.visual : r.not.audio)));
console.log("visual letters", out.all.visual.join(","));
if (process.argv.includes("--write")) {
  mkdirSync(new URL("private/gradestory/", ROOT), { recursive: true });
  writeFileSync(new URL("private/gradestory/comm3.json", ROOT), JSON.stringify(out));
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/instructor/comm3-grade-story.json`, { method: "POST", headers: { ...H, "Content-Type": "application/json", "x-upsert": "true" }, body: JSON.stringify(out) });
  if (!r.ok) throw new Error("upload: " + r.status + " " + (await r.text()).slice(0, 200));
  console.log("Uploaded instructor/comm3-grade-story.json; copy in private/gradestory/comm3.json");
}
else console.log("Nothing written. Say --write.");
