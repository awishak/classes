// Count the tells of AI-style writing in every COMM 3 audio story, off the
// transcripts, and put the count where the page finds the file:
// comm3-audio-story-ai.json in the private instructor bucket
// (/api/sitdown-sheet?sheet=audio-story-ai, src/engine/audiostory/storyai.jsx).
// The count names students and this repo is public, so the file is never in
// the repo. No student route reads this file.
//
// Andrew, 2026-11-28: "put a page on there that shows me all the tells of
// chatgpt or claude style writing ... and show me how each student in the
// entire class matches up against it. like i don't know 10-25 types of tells.
// and then count the entire papers for them, and give me scores. and how many
// of the categories they hit."
//
// Every tell is a pattern, so the count is the same on every run and every
// counted sentence is kept for the page to show. A pattern cannot tell who
// wrote a sentence: a person says "not just" too.
//
// Andrew, 2026-11-28: "do the AI thing again but don't count interview or the
// line before an interview segment." So a sentence is counted only when it is
// outside the interview stretches of the story's timeline, and the last
// sentence before each interview stretch is left out with them. A broadcast
// clip is still counted. Words are the words of the counted sentences.
//
// Reads the story's timeline from the read file in the bucket
// (comm3-audio-story-read.json), the roster from the plan row, and the words
// with their times from ~/Projects/audio-story-grading/transcripts/<slug>.json
// (mlx_whisper, large-v3-turbo, word_timestamps). A story with no timed
// transcript stops the run.
//
//   node scripts/comm3-audio-story-ai.mjs           prints
//   node scripts/comm3-audio-story-ai.mjs --write   uploads

import { readFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";

const ROOT = new URL("../", import.meta.url);
const SUPABASE_URL = readFileSync(new URL("src/storage-shim.js", ROOT), "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(new URL(".env.local", ROOT), "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
  .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!key) { console.error("No SUPABASE_SERVICE_ROLE_KEY in .env.local."); process.exit(1); }
const H = { apikey: key, Authorization: "Bearer " + key };
const PATH = "instructor/comm3-audio-story-ai.json";

// [id, name, what it is, pattern]. A pattern with the g flag counts every
// match in a sentence; one without counts the sentence once.
export const TELLS = [
  ["reversal", "Not this, but that", "A sentence that sets up one reading to knock it down for another.", /\b(?:isn't|is not|aren't|are not|wasn't|weren't|doesn't|don't|not)\s+(?:just|only|simply|merely|necessarily|really about|about)\b|\bnot because\b|\brather than\b|\binstead of (?:just|simply|quietly)\b/i],
  ["morethan", "More than just", "The subject is declared bigger than it looks.", /\b(?:so much |much |far )?(?:more|bigger) than (?:just|simply|a |an |the )|\bbeyond (?:just|the)\b/i],
  ["itsabout", "It's about", "A sentence that opens by announcing what the thing is really about.", /^(?:because |and |but )?(?:it's|it is|this is|that's|that is) (?:really |also |all )?about\b/i],
  ["three", "A list of three", "Three matched plain words in a row, joined by commas and an and. Lists of names and numbers are not counted.", /(?:^|[^,] )\b(?![A-Z0-9])[a-z'’-]+, (?![A-Z0-9])[a-z'’-]+(?: [a-z'’-]+)?,? (?:and|or) (?:sometimes |even |often )?(?![A-Z0-9])[a-z'’-]+/],
  ["nono", "No this, no that", "A run of clipped negatives or fragments standing in for a sentence.", /\bno [\w'-]+, no [\w'-]+|^(?:yes|no|exactly|simple|period|seriously)[.,!]?$/i],
  ["signpost", "A signpost of importance", "A sentence that tells the listener the next thing matters.", /\b(?:here's (?:the|why|what|where)|this (?:distinction |difference )?matters|that's where|this is where|and that's (?:why|where|exactly|the)|that's exactly|the truth is|the reality is|the honest answer|what's interesting is|the (?:crazy|craziest|interesting|important|funny|strange|best) (?:part|thing) (?:is|about))\b/i],
  ["askanswer", "A question asked to be answered", "The script asks its own question and answers it in the next breath.", /^(?:but|so|and|now|well),? (?:what|why|how|where|is|does|did|was|can|could|would|will)\b.*\?$|^(?:what|why) (?:does|is|makes|made) (?:this|that|it)\b.*\?$/i],
  ["whether", "Whether this or that", "A balanced pair that covers every case and commits to none.", /\bwhether\b.{3,90}\bor\b/i],
  ["while", "While this, that", "Two halves weighed against each other in one sentence.", /^(?:while|although|though|even though|despite|unlike)\b|,\s+while\b|\bon the other (?:hand|side)\b|\bat the same time\b/i],
  ["forsome", "For some, for others", "A sentence that sorts people into tidy groups.", /^for (?:some|others|many|most|brands|shoppers|students|fans|viewers|players|people|businesses|creators|listeners)\b|\bfor some\b.{0,80}\bfor others\b|\bsome people\b.{0,80}\bothers\b/i],
  ["wrapup", "A wrap-up phrase", "A stock phrase that signals the summary has arrived.", /\b(?:at the end of the day|ultimately|in the end|overall|in conclusion|to sum up|the (?:biggest |main |key )?takeaway|one thing is (?:clear|certain)|it(?:'s| is) clear that|it becomes clear|all in all|when it comes down to it)\b/gi],
  ["role", "Plays a role, has an impact", "A claim that something matters, with no claim about how.", /\bplay(?:s|ed|ing)? (?:a|an) (?:\w+ )?(?:role|part)\b|\b(?:has|have|had|having|make|makes|made) (?:a|an) (?:\w+ )?(?:impact|difference|effect|influence)\b|\bimpact(?:s|ed)? (?:on|of|that|it)\b/gi],
  ["can", "The safe can", "A hedge that makes the sentence true of anything: can help, can make, can reveal.", /\b(?:can|could|may|might) (?:also |even |actually |really |sometimes |often |quickly |easily )?(?:help|make|reveal|become|feel|turn|create|lead|bring|give|change|shape|add|serve|offer|provide|show|mean)\b/gi],
  ["vocab", "The vocabulary", "Words that turn up far more in generated text than in speech.", /\b(?:delve|dive into|dives into|diving into|explor(?:e|es|ed|ing)|landscape|navigat(?:e|es|ing)|highlight(?:s|ed|ing)?|underscor(?:e|es)|showcas(?:e|es|ing)|testament|realm|tapestry|foster(?:s|ing)?|vibrant|resonat(?:e|es|ed)|uncover(?:s|ed|ing)?|unpack|phenomenon|sensation|ever-(?:changing|evolving)|evolv(?:e|es|ed|ing)|transform(?:s|ed|ing|ation)?|significant(?:ly)?|crucial|essential|meaningful|genuine(?:ly)?|unique(?:ly)?|approach|aspect(?:s)?|perspective(?:s)?|insight(?:s)?|ultimately)\b/gi],
  ["fromto", "From this to that", "A sentence that opens by spanning a range to sound complete.", /^(?:and |but )?from [\w'’ -]{2,60} to [\w'’ -]{2,60}/i],
  ["imagine", "Imagine this", "A staged scene or a direct address to open a point.", /^(?:now,? )?(?:imagine|picture this|picture|think about it|think about|let's say|have you ever|what if i told you|ask yourself)\b|\bwhat if i told you\b/i],
  ["thisshows", "This shows", "A sentence that explains what the last sentence proved.", /^(?:and |so )?(?:this|that|these|it) (?:really |clearly |just |also )?(?:shows?|demonstrates?|proves?|highlights?|suggests?|means|explains|reflects?|reveals?|illustrates?|goes to show)\b/i],
  ["realq", "The real question", "The script names its own question, answer, key or difference.", /\bthe (?:real |bigger |biggest |main |key |important |honest )?(?:question|answer|key|difference|point|problem|issue|lesson|truth) (?:is|isn't|here is|becomes|shifts|remains)\b|\bone question remains\b|\bthe question (?:shifts|becomes)\b/i],
  ["simple", "Something as simple as", "A small thing is announced to have a large meaning.", /\bsomething as (?:simple|small|ordinary|basic) as\b|\beven the (?:smallest|simplest)\b|\bmight (?:just )?(?:realize|be surprised|be the)\b|\bthan (?:we|you) (?:might )?(?:realize|think|expect)\b/i],
  ["nexttime", "The next time you", "An ending that hands the listener a moral to carry out the door.", /\b(?:so,? )?(?:the )?next time you\b|\bremember,|\bso the next time\b|\bask yourself\b|\bworth (?:asking|remembering|thinking about)\b/i],
  ["times", "In today's world", "A stock line about the times we live in or how things keep growing.", /\bin today's\b|\bin a world\b|\bnow more than ever\b|\bin recent years\b|\bover the (?:past|last) (?:few|several) years\b|\bcontinu(?:e|es|ed) to (?:grow|rise|evolve|change|shape|expand)\b|\bhere to stay\b|\bmore than (?:just )?a passing trend\b/gi],
  ["become", "Has become", "The subject is said to have become something grander than it was.", /\b(?:has|have|had) (?:quickly |now |since |truly |really )?become (?:a|an|one of|more|so|part|much)\b|\bturn(?:s|ed|ing)? (?:\w+ ){0,3}into (?:a|an|something)\b/gi],
];

const get = async (q) => { const r = await fetch(`${SUPABASE_URL}/rest/v1/${q}`, { headers: H }); if (!r.ok) throw new Error(`read ${q}: ${r.status}`); return r.json(); };
const readFile = await (await fetch(`${SUPABASE_URL}/storage/v1/object/instructor/comm3-audio-story-read.json`, { headers: H })).json();
const plan = ((await get("app_data?id=eq.comm3-f26-v1-plan&select=data"))[0] || {}).data || {};
const roster = (plan.students || []).filter(s => s.email && !/@(practice|example)\.test$/.test(s.email) && !/lurker/i.test(s.name || ""));

// The read of the writing for stories the bucket's read file has none for,
// off the TA mode file on this machine when it is here.
const TA = homedir() + "/Projects/audio-story-grading/ta-mode/data.json";
const taRead = Object.fromEntries((existsSync(TA) ? JSON.parse(readFileSync(TA, "utf8")).students : []).map(s => [s.id, s.read?.style?.level || ""]));
const BASE = homedir() + "/Projects/audio-story-grading";
const slugOf = Object.fromEntries(JSON.parse(readFileSync(BASE + "/data.json", "utf8")).students.map(s => [String(s.email).trim().toLowerCase(), s.id]));
const mmss = (s) => { const n = Math.max(0, Math.round(s)); return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0"); };
// The sentences of a story with their times, each marked by the kind of
// stretch most of the sentence sits in.
const timedSentences = (slug, parts) => {
  const words = (JSON.parse(readFileSync(`${BASE}/transcripts/${slug}.json`, "utf8")).segments || []).flatMap((x, i) => (x.words || []).map(w => ({ ...w, seg: i }))).filter(w => String(w.word || "").trim());
  const out = []; let cur = [];
  // A run of more than LONG words with no full stop is the transcriber
  // leaving the stops out, so the run is cut at the transcriber's own lines.
  const LONG = 50;
  const push = (ws) => { if (ws.length) out.push({ start: ws[0].start, end: ws[ws.length - 1].end, s: ws.map(w => w.word).join("").replace(/\s+/g, " ").trim() }); };
  const close = () => {
    if (cur.length <= LONG) push(cur);
    else { let line = []; for (const w of cur) { if (line.length && w.seg !== line[0].seg) { push(line); line = []; } line.push(w); } push(line); }
    cur = [];
  };
  for (const w of words) { cur.push(w); if (/[.!?]["”’']?$/.test(w.word.trim())) close(); }
  close();
  for (const x of out) {
    const over = {};
    for (const [a, b, k] of parts) { const o = Math.min(b, x.end) - Math.max(a, x.start); if (o > 0) over[k] = (over[k] || 0) + o; }
    x.kind = Object.entries(over).filter(([k]) => k !== "music").sort((a, b) => b[1] - a[1])[0]?.[0] || "you";
  }
  out.forEach((x, i) => { x.skip = x.kind === "interview" ? "interview" : out[i + 1]?.kind === "interview" ? "before" : ""; });
  return out;
};
const students = [];
const missing = roster.filter(w => { const e = String(w.email).trim().toLowerCase(); return Array.isArray(readFile.students?.[e]?.transcript) && !existsSync(`${BASE}/transcripts/${slugOf[e]}.json`); });
if (missing.length) { console.error("No timed transcript for: " + missing.map(w => w.name).join(", ")); process.exit(1); }
for (const who of roster) {
  const email = String(who.email).trim().toLowerCase(), r = readFile.students?.[email];
  if (!r || !Array.isArray(r.transcript)) { students.push({ id: who.id, name: who.name, section: who.section || "", none: true }); continue; }
  const every = timedSentences(slugOf[email], r.timeline?.parts || []);
  const sents = every.filter(x => !x.skip).map(x => ({ at: mmss(x.start), s: x.s }));
  const wc = (list) => list.reduce((n, x) => n + x.s.split(/\s+/).filter(Boolean).length, 0);
  const words = wc(sents);
  const out = { interview: every.filter(x => x.skip === "interview"), before: every.filter(x => x.skip === "before") };
  const counts = {}, lines = {};
  for (const [id, , , re] of TELLS) {
    let n = 0; const hit = [];
    for (const { at, s } of sents) {
      // A run with no full stops is a transcriber's habit, not a sentence, so a long one is cut to the words around the match.
      const m = re.global ? (s.match(re) || []).length : re.test(s) ? 1 : 0;
      if (!m) continue;
      n += m;
      let show = s;
      if (s.length > 260) { const i = s.search(new RegExp(re.source, re.flags.replace("g", ""))); show = (i > 110 ? "… " : "") + s.slice(Math.max(0, i - 110), i + 150).trim() + " …"; }
      hit.push({ at, s: show });
    }
    if (n) { counts[id] = n; lines[id] = hit; }
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  students.push({ id: who.id, name: who.name, section: who.section || "", headline: r.headline || "", words, sentences: sents.length, total, per: words ? Math.round(total / words * 1000) : 0, hit: Object.keys(counts).length, counts, lines, read: r.ai ? r.ai.level : taRead[who.id] || "", left: { interview: wc(out.interview), before: out.before.map(x => ({ at: mmss(x.start), s: x.s })) } });
}
// The count against the rest of the term. Andrew, 2026-11-28: "run
// correlations against students overall grades, time (meaning the precise
// minute) turned in, how much they followed directions, and how many late
// assignments they have this quarter."
//   grade   the weighted average of every scored grade sent so far, the way
//           grades.js standingOf reads one (a late or revised mark has no
//           score and is left out)
//   minutes the minute the audio story was first submitted, against the
//           deadline; below zero is early
//   slips   directions on the audio story: fewer than three chapters, fewer
//           than two sources, an interview or clip in the story with only one
//           voice listed, the file replaced past the deadline, under three
//           minutes
//   late    challenges this quarter marked Late but complete or Completed
//           with Revisions, plus a visual or audio story first submitted
//           past its deadline
const term = (await import("../src/config/comm3-term.js")).assignments;
const cls = ((await get("app_data?id=eq.comm3-f26-v1&select=data"))[0] || {}).data || {};
const deadlines = await get("worksheet_deadlines?group_key=eq.comm3&select=worksheet_key,due_at");
const dueOf = (k) => Date.parse((deadlines.find(d => d.worksheet_key === k) || {}).due_at || "");
const sheetsOf = (k) => get(`worksheet_sheets?worksheet_key=eq.${k}&group_key=eq.comm3&select=id,viewer_id,submitted_at,first_submitted_at&limit=1000`);
const audioSheets = await sheetsOf("audio-story"), visualSheets = await sheetsOf("visual-story");
const answers = [];
for (let i = 0; i < audioSheets.length; i += 60) {
  for (let offset = 0; ; offset += 1000) {
    const page = await get(`worksheet_answers?select=sheet_id,field,value&field=in.(chapters,sources,voices)&sheet_id=in.(${audioSheets.slice(i, i + 60).map(x => x.id).join(",")})&order=id&offset=${offset}&limit=1000`);
    answers.push(...page);
    if (page.length < 1000) break;
  }
}
const listOf = (sheet, field) => { const a = answers.filter(x => x.sheet_id === sheet && x.field === field).pop(); try { const v = JSON.parse(a?.value || "[]"); return Array.isArray(v) ? v : []; } catch { return String(a?.value || "").split("\n").filter(x => x.trim()); } };
const firstOf = (sh) => (sh ? Date.parse(sh.first_submitted_at || sh.submitted_at || "") : NaN);
for (const s of students) {
  if (s.none) continue;
  const who = roster.find(x => x.id === s.id), email = String(who.email).trim().toLowerCase(), r = readFile.students[email];
  let sum = 0, w = 0, late = 0;
  term.forEach(asg => {
    const g = (cls.assignmentLog?.[asg.id]?.[who.name] || []).filter(e => !e.deleted && e.type === "grade").pop();
    if (!g) return;
    if (g.letter === "Late but complete" || g.letter === "Completed with Revisions") late++;
    const sc = g.score != null && g.score !== "" ? Number(g.score) : NaN, wt = Number(asg.weight) || 0;
    if (Number.isFinite(sc) && wt) { sum += sc * wt; w += wt; }
  });
  const audio = audioSheets.find(x => String(x.viewer_id).toLowerCase() === email), visual = visualSheets.find(x => String(x.viewer_id).toLowerCase() === email);
  const first = firstOf(audio), last = audio ? Date.parse(audio.submitted_at || "") : NaN;
  if (first > dueOf("audio-story") + 60000) late++;
  if (firstOf(visual) > dueOf("visual-story") + 60000) late++;
  const kinds = {}; (r.timeline?.parts || []).forEach(([a, b, k]) => { kinds[k] = (kinds[k] || 0) + b - a; });
  const slips = [];
  if (audio) {
    if (listOf(audio.id, "chapters").length < 3) slips.push("fewer than three chapters");
    if (listOf(audio.id, "sources").filter(x => (x.link || x.title || x || "").toString().trim()).length < 2) slips.push("fewer than two sources");
    if (listOf(audio.id, "voices").length < 2 && ((kinds.interview || 0) >= 4 || (kinds.broadcast || 0) >= 4)) slips.push("a voice in the story is not listed");
    if (last - first > 600000 && last > dueOf("audio-story") + 60000) slips.push("file replaced past the deadline");
  }
  if ((r.seconds || 0) < 180) slips.push("under three minutes");
  s.grade = w ? Math.round(sum / w) : null;
  s.minutes = Number.isFinite(first) ? Math.round((first - dueOf("audio-story")) / 60000) : null;
  s.slips = slips.length; s.slipsSay = slips;
  s.late = late;
}
const rankOf = (v) => { const o = v.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]), r = []; for (let i = 0; i < o.length;) { let j = i; while (j < o.length && o[j][0] === o[i][0]) j++; for (let k = i; k < j; k++) r[o[k][1]] = (i + j - 1) / 2; i = j; } return r; };
const pearson = (x, y) => { const n = x.length, mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n; let a = 0, b = 0, c = 0; for (let i = 0; i < n; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; c += (y[i] - my) ** 2; } return b && c ? a / Math.sqrt(b * c) : 0; };
const MEASURES = [["grade", "Grade so far", "The weighted average of every scored grade sent this quarter, out of 100."], ["minutes", "Minute turned in", "Minutes from the audio story deadline to the first submit. Below zero is early."], ["slips", "Directions slips", "How many of the sheet's directions the audio story missed."], ["late", "Late challenges", "Challenges this quarter marked late or revised, plus a story first submitted past its deadline."]];
const corr = [];
for (const [k, name, what] of MEASURES) for (const [yk, yname] of [["per", "Per 1,000 words"], ["hit", "Tells hit"]]) {
  const rows = students.filter(s => !s.none && s[k] != null);
  const x = rows.map(s => s[k]), y = rows.map(s => s[yk]);
  corr.push({ x: k, y: yk, name, what, yname, n: rows.length, r: Math.round(pearson(x, y) * 100) / 100, rho: Math.round(pearson(rankOf(x), rankOf(y)) * 100) / 100 });
}
console.log("\nagainst the term: measure, count used, n, r, rank r");
corr.forEach(c => console.log("  " + c.name.padEnd(18), c.yname.padEnd(16), String(c.n).padStart(3), String(c.r).padStart(6), String(c.rho).padStart(6)));
const file = { at: new Date().toISOString(), corr, tells: TELLS.map(([id, name, what]) => ({ id, name, what })), students };

const done = students.filter(s => !s.none).sort((a, b) => b.per - a.per);
console.log(`${done.length} stories counted, ${TELLS.length} tells.`);
console.log("per 1,000 words  total  tells hit  words  interview words left out  lines before left out  earlier read  student");
done.forEach(s => console.log(String(s.per).padStart(8), String(s.total).padStart(11), String(s.hit).padStart(8), String(s.words).padStart(9), String(s.left.interview).padStart(9), String(s.left.before.length).padStart(6), "  " + (s.read || "").padEnd(8), s.name));
console.log("\ntell: stories that hit, total");
TELLS.forEach(([id, name]) => console.log("  " + name.padEnd(34), String(done.filter(s => s.counts[id]).length).padStart(3), String(done.reduce((n, s) => n + (s.counts[id] || 0), 0)).padStart(5)));
if (!process.argv.includes("--write")) { console.log("\nNothing uploaded. Run again with --write."); process.exit(0); }
const up = await fetch(`${SUPABASE_URL}/storage/v1/object/${PATH}`, { method: "POST", headers: { ...H, "Content-Type": "application/json", "x-upsert": "true" }, body: JSON.stringify(file) });
if (!up.ok) { console.error(`The store said ${up.status}: ${await up.text()}`); process.exit(1); }
console.log("\nUploaded to " + PATH + ".");
