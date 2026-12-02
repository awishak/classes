// The counts behind /comm118/how-to-do-well, the same story as COMM 3's
// (scripts/comm3-grade-story-data.mjs), for COMM 118. Andrew, 2026-12-01: "can
// do some similar stuff with comm 118. make me like 20 charts, similar in
// nature."
//
// Uploads comm118-grade-story.json to the private instructor bucket: counts by
// letter and nothing else. The repo is public, so no count and no student's
// name is kept in it. How each Culture Guide used the class readings, and
// which guides he ruled late, are in private/gradestory-118-readings.json.
//
// Reads the class and plan rows (grades, roster, absences, year), the
// worksheet sheets (when a guide was started and handed in) and the guide's
// answers (its length).
//
//   node scripts/comm118-grade-story-data.mjs           prints
//   node scripts/comm118-grade-story-data.mjs --write   uploads
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const ROOT = new URL("../", import.meta.url);
const SUPABASE_URL = readFileSync(new URL("src/storage-shim.js", ROOT), "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(new URL(".env.local", ROOT), "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
  .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const key = env.SUPABASE_SERVICE_ROLE_KEY, H = { apikey: key, Authorization: "Bearer " + key };
const get = async (q) => { const r = await fetch(`${SUPABASE_URL}/rest/v1/${q}`, { headers: H }); if (!r.ok) throw new Error(q + ": " + r.status); return r.json(); };
const row = async (id) => ((await get(`app_data?id=eq.${id}&select=data`))[0] || {}).data;
const cls = await row("comm118-f26-v1"), plan = await row("comm118-f26-v1-plan");
const CODED = JSON.parse(readFileSync(new URL("private/gradestory-118-readings.json", ROOT), "utf8"));
const sheets = (await get("worksheet_sheets?group_key=eq.comm118&worksheet_key=eq.culture-guide&select=id,viewer_id,started_at,submitted_at,first_submitted_at")).map(s => ({ ...s, viewer_id: String(s.viewer_id).toLowerCase() }));
const answers = sheets.length ? await get(`worksheet_answers?sheet_id=in.(${sheets.map(s => s.id).join(",")})&select=sheet_id,value&limit=20000`) : [];

const LS = ["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "F"];
const roster = (plan.students || []).filter(s => s.email && !/@(practice|example)\.test$/.test(s.email) && !/lurker/i.test(s.name || ""));
const gradeOf = (aid, name) => ((cls.assignmentLog[aid] || {})[name] || []).filter(e => !e.deleted && e.type === "grade").pop();
const letter = (aid, name) => { const l = (gradeOf(aid, name) || {}).letter; return LS.includes(l) ? l : null; };
const bucket = (aid, name) => (gradeOf(aid, name) || {}).bucket || "";
const firstSub = (aid, name) => ((cls.assignmentLog[aid] || {})[name] || []).filter(e => !e.deleted && e.type === "submission").sort((a, b) => a.ts - b.ts)[0];
const GUIDE_DUE = Date.parse("2026-11-11T23:59:00-08:00"), SCOUT_DUE = Date.parse("2026-10-19T23:59:00-07:00");
const absent = {}; Object.values(cls.away || {}).forEach(m => Object.keys(m).forEach(id => { absent[id] = (absent[id] || 0) + 1; }));
const SMALL = ["wc1", "wc2", "wc3", "wc4", "concepts", "checkin-4", "fg-topic"];
const MARK = { complete: "Complete", "late-c": "Late but complete", "revisions-c": "Late but complete", notquite: "Not quite" };

const S = roster.map(s => {
  const sh = sheets.find(x => x.viewer_id === s.email.toLowerCase()), words = sh ? answers.filter(a => a.sheet_id === sh.id).map(a => a.value || "").join(" ").split(/\s+/).filter(Boolean).length : 0;
  const handed = sh && (sh.first_submitted_at || sh.submitted_at), sc = firstSub("s1-memo", s.name);
  const guideHours = handed ? (Date.parse(handed) - GUIDE_DUE) / 36e5 : null, startDays = sh ? (GUIDE_DUE - Date.parse(sh.started_at)) / 864e5 : null, scoutHours = sc ? (sc.ts - SCOUT_DUE) / 36e5 : null;
  const s2 = letter("s2", s.name), guide = letter("s2-memo", s.name), scout = letter("s1-memo", s.name);
  const read = CODED.every.includes(s.id) ? "every" : CODED.some.includes(s.id) ? "some" : CODED.outside.includes(s.id) ? "outside" : "";
  const small = SMALL.filter(a => bucket(a, s.name) === "complete").length;
  const f = {
    guideOn: !!guide && !CODED.lateByHisRule.includes(s.id), readEvery: read === "every", readAny: read === "every" || read === "some", read,
    startEarly: startDays != null && startDays >= 2, startDays, handedEarly: guideHours != null && guideHours <= -4, long: words >= 1500, words,
    concepts: bucket("concepts", s.name) === "complete", conceptsIn: ["complete", "late-c"].includes(bucket("concepts", s.name)), conceptsMark: MARK[bucket("concepts", s.name)] || "Not submitted",
    scoutOn: scoutHours != null && scoutHours <= 0.5, scoutA: scout === "A", wc1: bucket("wc1", s.name) === "complete", wc1Mark: MARK[bucket("wc1", s.name)] || "Incomplete or not submitted",
    checkin: bucket("checkin-4", s.name) === "complete", prefs: bucket("fg-topic", s.name) === "complete", wc4: bucket("wc4", s.name) === "complete",
    small, absent: absent[s.id] || 0, noAbs: !(absent[s.id] || 0), senior: ((cls.profiles || {})[s.name] || {}).year === "Senior",
    guideA: /^A/.test(guide || ""), guideBand: !guide ? "" : /^A/.test(guide) ? "A or A-" : /^B/.test(guide) ? "B+, B or B-" : "C+ or C",
    scoutBand: !scout ? "" : scout === "A" ? "A" : scout === "B" ? "B" : "C or D",
  };
  f.sixUp = small >= 6;
  f.four = ["guideOn", "readEvery", "wc1", "sixUp"].filter(k => f[k]).length; f.all4 = f.four === 4;
  return { s2, guide, scout, guideHours, scoutHours, f };
});

const dist = (xs, k) => { const d = Object.fromEntries(LS.map(l => [l, 0])); xs.forEach(s => { if (s[k]) d[s[k]]++; }); return LS.map(l => d[l]); };
const both = (xs) => ({ n: xs.length, s2: dist(xs, "s2"), guide: dist(xs, "guide"), scout: dist(xs, "scout") });
const met = S.filter(s => s.s2), wrote = S.filter(s => s.guide);
const R = (id, group, yes, no, pool = wrote) => ({ id, group, yes, no, did: both(pool.filter(s => s.f[id])), not: both(pool.filter(s => !s.f[id])) });
const strip = (pool, rows) => rows.map(([label, fn]) => ({ label, ...both(pool.filter(fn)) }));
const marks = (k, list) => list.map(m => [m, s => s.f[k] === m]);
const out = {
  built: new Date().toISOString().slice(0, 10), letters: LS, all: both(wrote), everyone: both(S),
  rows: [
    R("guideOn", "guide", "Guide on time", "Guide late"), R("readEvery", "guide", "Class readings on every concept", "Not on every concept"), R("readAny", "guide", "Class readings in the guide", "Outside sources only"),
    R("startEarly", "guide", "Guide started two or more days early", "Started later"), R("handedEarly", "guide", "Guide handed in four or more hours early", "Handed in later"), R("long", "guide", "Guide of 1,500 words or more", "Shorter guide"),
    R("all4", "guide", "Did all four", "Missed at least one"), R("guideA", "guide", "Culture Guide A or A-", "Culture Guide B+ or lower"),
    R("concepts", "quarter", "Concepts Complete, on time", "Late or not submitted"), R("conceptsIn", "quarter", "Concepts handed in", "Concepts not submitted"), R("scoutOn", "quarter", "Scouting Report on time", "Scouting Report late"),
    R("scoutA", "quarter", "Scouting Report A", "Scouting Report B or lower"), R("wc1", "quarter", "Weekly Challenge 1 Complete", "Not Complete"), R("checkin", "quarter", "Week 4 check-in done", "Not done"),
    R("prefs", "quarter", "Final project preferences Complete", "Late or not submitted"), R("wc4", "quarter", "Weekly Challenge 4 Complete", "Not handed in yet"),
    R("noAbs", "who", "No absences marked", "One or more absences"), R("senior", "who", "Seniors", "Juniors and sophomores"),
  ],
  five: [4, 3, 2, 1, 0].map(k => ({ ...both(wrote.filter(s => s.f.four === k)), of: k })),
  counts: [["All seven smaller challenges Complete", s => s.f.small === 7], ["Six or more of the seven Complete", s => s.f.small >= 6], ["Five or more of the seven Complete", s => s.f.small >= 5], ["Fewer than five of the seven Complete", s => s.f.small < 5],
    ["Culture Guide on time", s => s.f.guideOn], ["Scouting Report and Culture Guide both on time", s => s.f.guideOn && s.f.scoutOn], ["Culture Guide late or not written", s => !s.f.guideOn]].map(([label, fn]) => ({ label, ...both(S.filter(fn)) })),
  strips: {
    byGuide: strip(wrote, marks("guideBand", ["A or A-", "B+, B or B-", "C+ or C"])),
    byRead: strip(wrote, [["Class readings on every concept", s => s.f.read === "every"], ["Class readings on some concepts", s => s.f.read === "some"], ["Outside sources only", s => s.f.read === "outside"]]),
    byStart: strip(wrote, [["Started three or more days early", s => s.f.startDays >= 3], ["Started two days early", s => s.f.startDays >= 2 && s.f.startDays < 3], ["Started the day before", s => s.f.startDays >= 1 && s.f.startDays < 2], ["Started the day it was due", s => s.f.startDays < 1]]),
    byConcepts: strip(wrote, marks("conceptsMark", ["Complete", "Late but complete", "Not submitted"])),
    byScout: strip(wrote, marks("scoutBand", ["A", "B", "C or D"])),
    bySmall: strip(wrote, [["All seven Complete", s => s.f.small === 7], ["Six Complete", s => s.f.small === 6], ["Five Complete", s => s.f.small === 5], ["Four or fewer Complete", s => s.f.small <= 4]]),
    byAbsent: strip(wrote, [["No absences", s => s.f.absent === 0], ["One absence", s => s.f.absent === 1], ["Two or more absences", s => s.f.absent >= 2]]),
    byWc1: strip(wrote, marks("wc1Mark", ["Complete", "Not quite", "Incomplete or not submitted"])),
    byLength: strip(wrote, [["2,000 words or more", s => s.f.words >= 2000], ["1,500 to 2,000 words", s => s.f.words >= 1500 && s.f.words < 2000], ["1,000 to 1,500 words", s => s.f.words >= 1000 && s.f.words < 1500], ["Under 1,000 words", s => s.f.words < 1000]]),
    byOnTime: strip(wrote, [["Guide on time", s => s.f.guideOn], ["Guide late", s => !s.f.guideOn]]),
  },
  scatter: {
    scout: S.filter(s => s.scout && s.scoutHours != null).map(s => [s.scout, Math.round(s.scoutHours * 10) / 10]).sort((a, b) => a[1] - b[1]),
    guide: S.filter(s => s.guide && s.guideHours != null).map(s => [s.guide, Math.round(s.guideHours * 10) / 10]).sort((a, b) => a[1] - b[1]),
  },
};
const PT = { A: 4, "A-": 3.7, "B+": 3.3, B: 3, "B-": 2.7, "C+": 2.3, C: 2, "C-": 1.7, "D+": 1.3, D: 1, F: 0 };
const avg = (d) => { const n = d.reduce((a, b) => a + b, 0); return n ? (d.reduce((a, c, i) => a + c * PT[LS[i]], 0) / n).toFixed(2) : " -  "; };
console.log("roster", S.length, "met", met.length, "wrote a guide", wrote.length, "| s2", out.all.s2.join(","), "| guide", out.all.guide.join(","), "| scout", out.all.scout.join(","));
console.log("id".padEnd(12), " n   s2  guide scout |  n   s2  guide scout");
out.rows.forEach(r => console.log(r.id.padEnd(12), String(r.did.n).padStart(2), avg(r.did.s2), avg(r.did.guide), avg(r.did.scout), "|", String(r.not.n).padStart(2), avg(r.not.s2), avg(r.not.guide), avg(r.not.scout)));
out.five.forEach(r => console.log("four", r.of, String(r.n).padStart(2), avg(r.s2), avg(r.guide)));
out.counts.forEach(r => console.log(String(r.n).padStart(2), avg(r.s2), avg(r.guide), r.label));
Object.entries(out.strips).forEach(([k, rows]) => rows.forEach(r => console.log("strip", k.padEnd(11), String(r.n).padStart(2), avg(r.s2), avg(r.guide), avg(r.scout), r.label)));
console.log("scatter", out.scatter.scout.length, out.scatter.guide.length);
if (process.argv.includes("--write")) {
  mkdirSync(new URL("private/gradestory/", ROOT), { recursive: true });
  writeFileSync(new URL("private/gradestory/comm118.json", ROOT), JSON.stringify(out));
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/instructor/comm118-grade-story.json`, { method: "POST", headers: { ...H, "Content-Type": "application/json", "x-upsert": "true" }, body: JSON.stringify(out) });
  if (!r.ok) throw new Error("upload: " + r.status + " " + (await r.text()).slice(0, 200));
  console.log("Uploaded instructor/comm118-grade-story.json; copy in private/gradestory/comm118.json");
} else console.log("Nothing written. Say --write.");
