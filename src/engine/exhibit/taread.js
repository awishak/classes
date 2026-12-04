// The TA feedback on one team's final pre-production, written by a press on
// the review page. Plain JS, no React: /api/exhibit runs this on the server.
//
// Andrew, 2026-12-03, evening: "rerun the review of all the comm 3 and comm
// 118 projects that have not been approved, but have been submitted. and while
// you're at it, can you add a button for that on the page?" Until then the
// feedback was written in a terminal session and uploaded by
// scripts/final-pre-read-push.mjs. This is the same work at a press: the rules
// below are src/engine/REVIEWS.md as it stood that day, his stock lines word
// for word, and the same checks the push script makes (every quote is the
// team's own words) before anything is saved.
//
// What a press cannot do: listen to an audio file or open a film link. A
// transcript already filed with the feedback (`heard`) is carried over; a
// link or an untranscribed file is flagged for him.

import { asksOf, PART_SAY, ALL_TOPICS } from "./model.js";
import { checksOf } from "./premodel.js";

/** A project file as the TA reads it: the same shape scripts/final-pre-pull.mjs writes. */
export function projectOf(doc, cls) {
  return {
    id: doc.id, way: doc.way || "", handed: doc.handed || 0, topic: doc.topic || null, headline: doc.headline || "", summary: doc.summary || "",
    answers: asksOf(cls).map(([k, say]) => ({ k, say, text: String(doc["q_" + k] || "").trim() })),
    ...(ALL_TOPICS.includes(cls) ? { part: { say: PART_SAY, text: String(doc.part || "").trim() } } : {}),
    pages: (doc.pages || []).filter(p => p && !p.gone).map(p => ({ name: String(p.name || "").trim(), plan: String(p.plan || "").trim() })),
    sources: (doc.sources || []).filter(s => s && !s.gone).map(s => ({ kind: s.kind || "", cite: String(s.cite || s.title || "").trim(), url: s.url || "", note: String(s.note || "").trim() })),
    film: doc.way === "film" ? { url: String(doc.film?.url || ""), audio: String(doc.film?.audio || ""), text: String(doc.film?.text || "") } : undefined,
  };
}

const flat = (s) => String(s || "").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim().toLowerCase();
/** Everything the team wrote, flattened, to test a quote against. */
export const wordsOf = (p, heard) => flat([p.headline, p.summary, p.topic?.text, p.topic?.change, p.part?.text, ...(p.answers || []).map(a => a.text), ...(p.pages || []).map(g => g.name + " " + g.plan), p.film?.text, heard?.text].join(" \n "));
/** The checks this team gets: an exhibit's pages are checked, a film's or an HTML file's are not. */
export const checksFor = (cls, p) => checksOf(cls).filter(c => c.k !== "pages" || p.way === "exhibit");

// ── when a student is consistently late ──
// The same sums as scripts/late-history.mjs: the first submission in the log,
// or the worksheet's own first submit, against the assignment's deadline. "A
// letter grade hides lateness, so this reads the times."
function deadlineOf(due, time, year) {
  const d = due ? new Date(due + ", " + year) : null; if (!d || isNaN(d)) return null;
  let h = 23, m = 59; const t = String(time || "").match(/^\s*(\d{1,2})(?::(\d{2}))?\s*([AaPp][Mm])?\s*$/);
  if (t) { h = Number(t[1]) % 12; m = Number(t[2] || 0); if (!t[3] && Number(t[1]) >= 12) h = Number(t[1]); if (t[3] && /p/i.test(t[3])) h += 12; }
  // The class keeps Pacific time and the server keeps UTC. Daylight time (seven
  // hours behind) runs from the second Sunday of March to the first of November.
  const mo = d.getMonth(), day = d.getDate(), off = (mo > 2 && mo < 10) || (mo === 2 && day >= 8) ? 7 : 8;
  return Date.UTC(d.getFullYear(), mo, day, h + off, m, 59);
}
const lateSay = (ms) => { const min = Math.floor(ms / 60000), hr = Math.floor(min / 60), days = Math.floor(hr / 24); return days ? days + (days === 1 ? " day" : " days") + (hr % 24 ? " " + (hr % 24) + " hr" : "") : hr ? hr + " hr " + (min % 60) + " min" : min + " min"; };
export const sheetKeyOf = (a) => (String(a.instructionsUrl || "").match(/\/worksheets\/([a-z0-9-]+)/) || [])[1] || a.worksheet || a.sheet || "";
/** One student's late first submissions: [{ title, late }]. sheets: { [worksheet key]: rows }. */
export function lateRows(plan, klass, sheets, student, year = 2026) {
  const low = (s) => String(s || "").trim().toLowerCase(), rows = [];
  for (const a of plan?.assignments || []) {
    const dl = deadlineOf(a.due, a.dueTime, year); if (!dl) continue;
    const log = (klass?.assignmentLog?.[a.id]?.[student.name] || []).filter(e => !e.deleted && e.type === "submission");
    const mine = (sheets[sheetKeyOf(a)] || []).filter(sh => low(sh.viewer_id) === low(student.email) || (sh.names || []).some(n => low(n) === low(student.name)));
    const sheetTs = mine.map(sh => Date.parse(sh.first_submitted_at || sh.submitted_at)).filter(Boolean);
    const cardTs = log.filter(e => !(sheetTs.length && /\/worksheets\//.test(String(e.link || "")))).map(e => e.ts).filter(Boolean);
    const first = Math.min(...sheetTs, ...cardTs);
    if (isFinite(first) && first > dl) rows.push({ title: a.title, late: lateSay(first - dl) });
  }
  return rows;
}
/** "Ann was late on A (1 day), B (3 hr)." for each maker late twice or more; "" when nobody is. */
export const lateNoteOf = (people) => people.filter(s => s.rows.length >= 2).map(s => s.name.split(" ")[0] + " was late on " + s.rows.map(r => r.title + " (" + r.late + ")").join(", ") + ".").join(" ");

// ── the rules, as the TA is told them ──
// His stock lines, word for word (REVIEWS.md and the feedback he approved on 2026-12-03).
export const STOCK = {
  justice: "Social justice: This is good work, but we need to think about how this is a social justice issue. Which group is being marginalized or being treated unjustly by society, and/or what efforts could be made to remedy that issue?",
  problem: "The problem: What problem does your story define?",
  cause: "The cause: What causes the problem?",
  remedy: "What should happen next: What efforts could be made to remedy the issue?",
  moral: "Root for or against: Make sure we know who we might want to root for or against in your story, at least in a subtle way.",
  interview: "Interviews: Who are you interviewing, and when, and why? Additional interviews will add dynamism.",
  part: "Your part in this: What are you bringing to this that makes it unique, that nobody else would do?",
  unique: "Your own contribution: What you bring that nobody else would is what makes a project special.",
  pages: "Pages: An exhibit should have at least four pages.",
  more: "Interviews: Additional interviews will add dynamism.",
  sources: "Sources: Projects that have numerous and varied sources seem more credible. More high quality sources will make it that much stronger.",
  complex: "Complexity: Stories are interesting when they are complex, with more than one perspective and real questions about what's right and what's wrong.",
  plan: "Planning ahead: I'll encourage you to plan ahead and make sure you leave yourself plenty of time to do good work and get this in by the deadline.",
};
const CHECK_SAY = {
  pages: "Pages. Are the page names interesting, thematic and conceptual, as opposed to one page for interviews and one page for sources? `list` is every page name, exactly as written. No quote.",
  justice: "Social justice. Is the topic strongly connected to social justice, with a clear connection to a group that is marginalized or treated unjustly?",
  problem: "Define the problem. Does an answer say plainly what the problem is?",
  cause: "Diagnose the cause. Is a cause named?",
  moral: "Make a moral judgment. Nothing on the worksheet asked for this. Is it clear who we might want to root for or against, at least in a subtle way? Never the words good and bad. Be generous: it is met when a reader can tell who to root for or who to root against, either one, even subtly. Someone to root for with nobody named to root against is met. A plan that shows both sides of a question is met when there is someone to root for. It is not met only when the plan gives a reader neither; leave the quote empty then. He has said this line is used too much, so mark it not met only when it truly fits.",
  remedy: "Suggest a remedy. Does it say what should happen next, something a person or an institution could do? Awareness alone, or a phrase, is not met.",
  interview: "Interview. Who, when and why. Met when at least one specific person is named or described closely, with a reason. Undecided, 'friends', or only kinds of people is not met. Published quotes and clips from online are not their interview. A teammate is not an interview.",
  part: "Your part in this. Quote how they said they would make it their own. It means they have insight nobody else has, not that the story is about them. Saying what they will make or gather is not met. Do not praise a project for being personal.",
  concepts: "Concepts from class. Do they name concepts from the course (team and sport communication)?",
  three: "Three concepts. Are at least three concepts named? No quote; `why` says how many.",
  define: "Definitions. Are the concepts defined? Quote one definition.",
  unique: "What makes it unique. Quote what they say will make it theirs.",
};

/** The two messages for one team: { system, user }. */
export function promptFor(cls, p, { late = "", heard = null, fix = "", makers = 1, names = [] } = {}) {
  const checks = checksFor(cls, p);
  const course = cls === "comm118" ? "COMM 118, Communication and Sport: a project that applies concepts from class to a topic in sport" : "COMM 3, Digital Storytelling: a story about a social justice issue, framed with Entman's four functions of a frame (define the problem, diagnose the cause, make a moral judgment, suggest a remedy)";
  const system = `You are the teaching assistant for Dr. Andrew Ishak. You read one team's final project pre-production and draft the feedback he will review, edit and send. Nothing you write reaches a student until he presses a button.

The course: ${course}. Pre-production is the plan for the final project, due before the project is built. A team makes an exhibit (pages built on the class site), a film, or its own HTML file.

Answer with one JSON object and nothing else. No code fence. The shape:

{
  "checks": { "<check key>": { "ok": true or false, "quote": "", "why": "", "list": [] } },
  "sources": "good" or "work" or "none",
  "sourcesWhy": "",
  "sourcesFrom": [],
  "top": "",
  "topFrom": [],
  "work": ["", "", ""],
  "workFrom": [[], [], []],
  "hl": [],
  "mine": { "good": "", "flags": [], "from": [] }
}

THE CHECKS, one entry for each key below and no others:
${checks.map(c => `- ${c.k}: ${CHECK_SAY[c.k] || c.name}`).join("\n")}
For each: "ok" is true when it is met. "quote" is one sentence or phrase copied from the team's writing, character for character, that the mark rests on (empty when the check says no quote, or when nothing was written). "why" is one or two short plain sentences for Dr. Ishak, or empty when the quote says it all. "list" only on the pages check.

SOURCES: "good" when several specific sources are named, "work" when sources are mentioned without being named in full, "none" when none are. Data they hope to find, statistics with no source, and their own photographs are not sources. "sourcesWhy" is one line for him naming what they have. "sourcesFrom" is up to two phrases copied from their writing.

EVERY QUOTE IS THEIR WORDS. Each "quote", every entry of "topFrom", "workFrom", "sourcesFrom", "mine.from" and "hl" must appear in the team's writing exactly as written, typos included. Never join two passages, never fix spelling, never use an ellipsis. Short is fine. "hl" is one or two phrases copied from the SUMMARY only: the most interesting words in it.

"top": one sentence of at most thirty words, said to the team, about what is working, specific to what they wrote. Encouraging and plain. It is not a thing to work on. Do not praise a project for being personal; say they have insight. "topFrom": one or two phrases of theirs it rests on.

"work": EXACTLY three things to work on, in his words. Each is a stock line below, copied word for word, then one plain sentence saying what the team has so far, starting "So far you", then his encouraging words where the rules below give them. Nothing else. You never tell a student where to put something, whom to add, or what would be better. You are not in charge; he is.
Which three, in this order:
1. A check that is not met gets its stock line. Unmet checks come first. "Root for or against" is never first: any other gap goes ahead of it.
2. Fill to three with Sources, Complexity, or (only when the interview check is met) the shorter Interviews line. Never the same thing twice.
3. ${late ? "A student on this team has been late twice or more this term, so the Planning ahead line is the third thing. It stands alone, with no \"So far\" sentence." : "Do not use the Planning ahead line for this team."}
The Complexity line is about perspectives and what is right and wrong, not about people. After it, one sentence names the sides already in their work ("So far you have A and B."), then the words "Something to think about." and stop.
BE ENCOURAGING. This is pre-production. The sentence after a stock line says what the team has and never what is missing: never "without a source", "none are named yet", "with no person or date named", "not yet". When they have nothing for that line, the stock line stands alone with no sentence after it.
For Sources when they name or mention sources: say what they have ("So far you cite A and B."), then exactly: "These are good, and let's add many more." (For a single source: "This is good, and let's add many more.") For Sources with nothing named, the stock line stands alone.
For the full Interviews line (the interview check is not met): say what they plan ("So far you plan to interview friends."), then exactly: "This can be a good idea. Make sure to secure your interviews early and spend some time thinking about how you'll do them, especially if they will be on camera." If they plan published quotes or have named nobody at all, leave out "This can be a good idea." and keep the sentence that starts "Make sure to secure".
A Pages line is used only for an exhibit with fewer than four pages: "So far you have three."
The stock lines:
${Object.entries(STOCK).map(([k, v]) => `- (${k}) ${v}`).join("\n")}
"workFrom": for each of the three, the phrases of theirs it rests on (an empty list for Planning ahead, or when nothing is named).

"mine": for Dr. Ishak's eyes only, written to him: say "you" for him, never "he" or his name, and "the TA" for yourself, never "I". "good" is two to four plain sentences: how strong the plan is, what is strongest, where the gap is. "from" is one or two phrases of theirs it rests on. "flags" is a list of things he should know that are not feedback: the topic changed from the one on the sheet; an answer asks him a question; notes to themselves left in the work; only one partner answered; the plan names a different format from the one picked; answers that read as AI-written (even, general sentences and lists of four to six things), said plainly with what makes you think so. At most three flags, a sentence or two each, and only what he would want to know before sending. Do not second-guess your own marks here. An empty list when there is nothing.

HOW TO WRITE. Plain, direct sentences. No em dashes, no semicolons in what students read, no exclamation marks, no emoji. Never write "Claude" or "AI feedback"; this is TA feedback. For sources never say "academic ones". Say "additional voices" or "additional interviews", never "one more voice would round it out". Be generous: this is a first plan.
Never write the word "real" or "really" anywhere ("real insight", "a real idea", "a real person"); the Complexity stock line is the one place those words stay. Never close a clause or a sentence on the word "it": name the thing ("the Milwaukee example makes that idea concrete", never "grounds it").

AN EXAMPLE of "top" and "work" for an invented team whose interview is not decided and who name no sources:
"top": "This is a clear plan, and your count of the postings is original reporting."
"work": [
  "Interviews: Who are you interviewing, and when, and why? Additional interviews will add dynamism. So far you say you might interview a friend. This can be a good idea. Make sure to secure your interviews early and spend some time thinking about how you'll do them, especially if they will be on camera.",
  "Sources: Projects that have numerous and varied sources seem more credible. More high quality sources will make it that much stronger.",
  "Complexity: Stories are interesting when they are complex, with more than one perspective and real questions about what's right and what's wrong. So far you have the student who cannot afford to work for free and the small firm that saves money by not paying. Something to think about."
]`;
  const lines = [
    "Class: " + (cls === "comm118" ? "COMM 118" : "COMM 3"),
    "Making: " + (p.way === "film" ? "a film" : p.way === "html" ? "their own HTML file" : "an exhibit"),
    names.length ? "First names on the team: " + names.join(" and ") + ". Someone on the team is not an interview." : "",
    "Who: " + (makers > 1 ? "two students working as a pair. Say \"the two of you\" or \"you\" to them, and \"they\" about them to Dr. Ishak." : "one student working alone. Say \"you\" to them, and \"they\" about them to Dr. Ishak; never he or she."),
    p.topic?.text ? "TOPIC PICKED FROM THE SHEET:\n" + p.topic.text : "No topic picked from the sheet.",
    p.topic?.change ? "TOPIC, MODIFIED OR WRITTEN IN:\n" + p.topic.change : "",
    "HEADLINE:\n" + (p.headline || "(none)"),
    "SUMMARY:\n" + (p.summary || "(none)"),
    ...(p.answers || []).map(a => "QUESTION (" + a.k + "): " + a.say + "\nANSWER:\n" + (a.text || "(blank)")),
    p.part ? "QUESTION (part): " + p.part.say + "\nANSWER:\n" + (p.part.text || "(blank)") : "",
    p.way === "exhibit" ? "PAGES:\n" + ((p.pages || []).map((g, i) => "Page " + (i + 1) + ", name: " + (g.name || "(no name)") + "\nPlan: " + (g.plan || "(no plan)")).join("\n") || "(none)") : "",
    p.film?.text ? "FILM, TRANSCRIPT OR DESCRIPTION THEY WROTE:\n" + p.film.text : "",
    heard?.text ? "THEIR AUDIO FILE, TRANSCRIBED:\n" + heard.text : "",
    (p.sources || []).length ? "SOURCES ENTERED IN THE BUILDER:\n" + p.sources.map(s => "- " + [s.kind, s.cite, s.url].filter(Boolean).join(" | ")).join("\n") : "",
    fix ? "YOUR LAST ANSWER HAD THESE PROBLEMS. Answer again with the whole JSON object, fixed:\n" + fix : "",
  ];
  return { system, user: lines.filter(Boolean).join("\n\n") };
}

/** What is wrong with a read, as lines; an empty list when it can be saved. */
export function problemsOf(cls, p, r, { heard = null, late = "" } = {}) {
  const out = [], words = wordsOf(p, heard), has = (q) => !q || words.includes(flat(q));
  if (!r || typeof r !== "object") return ["The answer was not a JSON object."];
  const want = checksFor(cls, p).map(c => c.k);
  for (const k of want) if (!r.checks?.[k] || typeof r.checks[k].ok !== "boolean") out.push(`checks.${k} is missing or has no true or false.`);
  for (const [k, c] of Object.entries(r.checks || {})) {
    if (!want.includes(k)) out.push(`checks.${k} is not a check for this team. Leave it out.`);
    if (c?.quote && !has(c.quote)) out.push(`checks.${k}.quote is not in their words exactly: "${c.quote}"`);
  }
  if (!["good", "work", "none"].includes(r.sources)) out.push("sources has to be good, work or none.");
  const lists = [["topFrom", r.topFrom], ["sourcesFrom", r.sourcesFrom], ["mine.from", r.mine?.from], ...(Array.isArray(r.workFrom) ? r.workFrom.map((q, i) => ["workFrom[" + i + "]", q]) : [])];
  for (const [say, list] of lists) for (const q of [].concat(list || [])) if (!has(q)) out.push(`${say} holds a phrase that is not in their words exactly: "${q}"`);
  for (const q of r.hl || []) if (!String(p.summary || "").includes(q)) out.push(`hl holds a phrase that is not in the summary exactly: "${q}"`);
  if (!Array.isArray(r.work) || r.work.length !== 3 || r.work.some(w => typeof w !== "string" || !w.trim())) out.push("work has to be exactly three lines.");
  else {
    const stock = Object.values(STOCK);
    r.work.forEach((w, i) => { if (!stock.some(s => w.startsWith(s))) out.push(`work[${i}] does not start with a stock line, word for word.`); });
    if (r.work[0].startsWith("Root for or against")) out.push("Root for or against is never the first thing to work on. Put another one ahead of it.");
    const planned = r.work.filter(w => w.startsWith("Planning ahead")).length;
    if (late && planned !== 1) out.push("The third thing to work on is the Planning ahead line for this team.");
    if (!late && planned) out.push("Do not use the Planning ahead line for this team.");
    if (new Set(r.work.map(w => w.split(":")[0])).size !== 3) out.push("The three things to work on have to be three different things.");
  }
  if (typeof r.top !== "string" || !r.top.trim()) out.push("top is missing.");
  if (/claude/i.test([r.top, ...(Array.isArray(r.work) ? r.work : [])].join(" "))) out.push("Nothing a student reads says Claude.");
  // His words, 2026-12-04: never "real", no clause closing on "it", and nothing that says what is missing.
  const stockless = (t) => Object.values(STOCK).reduce((s, line) => s.split(line).join(""), String(t || ""));
  const reads = [["top", r.top], ...(Array.isArray(r.work) ? r.work.map((w, i) => ["work[" + i + "]", stockless(w)]) : [])];
  const mine = [["mine.good", r.mine?.good], ...[].concat(r.mine?.flags || []).map((f, i) => ["mine.flags[" + i + "]", f])];
  for (const [say, t] of [...reads, ...mine]) if (/\breal(ly)?\b|(^|[.!?:]\s+)Real(ly)?\s+[a-z]/.test(String(t || "").replace(/"[^"]*"/g, ""))) out.push(`${say} uses the word "real". Never use that word; say it another way.`);
  for (const [say, t] of reads) {
    if (/\bit[,.;:!?]|\bit\s*$/i.test(String(t || ""))) out.push(`${say} closes a clause on "it". Name the thing.`);
    if (/without (a|naming|saying)|not (yet )?named|none are named|no (specific )?(person|date|source)|have not named/i.test(String(t || ""))) out.push(`${say} says what is missing. Say only what they have, and be encouraging.`);
  }
  return out;
}

/** The JSON object inside a model's answer, or null. */
export function jsonIn(text) {
  const s = String(text || ""), a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch { return null; }
}

/** A read made safe to save: only the known keys, the page list set from the pages themselves. */
export function tidyRead(cls, p, r) {
  const str = (v) => (typeof v === "string" ? v.trim() : ""), arr = (v) => [].concat(v || []).filter(x => typeof x === "string" && x.trim()).map(x => x.trim());
  const checks = {};
  for (const c of checksFor(cls, p)) { const x = r.checks[c.k];
    checks[c.k] = { ok: !!x.ok, quote: c.k === "pages" || c.k === "three" ? "" : str(x.quote), why: str(x.why), ...(c.k === "pages" ? { list: (p.pages || []).map(g => g.name).filter(Boolean) } : {}) }; }
  return {
    checks, sources: r.sources, sourcesWhy: str(r.sourcesWhy), ...(arr(r.sourcesFrom).length ? { sourcesFrom: arr(r.sourcesFrom) } : {}),
    top: str(r.top), topFrom: arr(r.topFrom), work: r.work.map(str), workFrom: [0, 1, 2].map(i => arr(r.workFrom?.[i])), hl: arr(r.hl).slice(0, 3),
    mine: { good: str(r.mine?.good), flags: arr(r.mine?.flags), from: arr(r.mine?.from) },
  };
}

// The newest model first; the one the rest of this site calls is the fallback.
export const TA_MODELS = ["claude-fable-5-2", "claude-opus-5-5"];

/**
 * Write the TA feedback for one team. ask(model, system, user) resolves to the
 * model's text, or throws; a thrown error with `.gone` moves to the next model.
 * Resolves to { read, model } or throws with what was wrong.
 */
export async function writeRead(cls, p, { late = "", heard = null, makers = 1, names = [], ask }) {
  let last = "";
  for (const model of TA_MODELS) {
    let fix = "";
    try {
      for (let turn = 0; turn < 3; turn++) {
        const { system, user } = promptFor(cls, p, { late, heard, fix, makers, names });
        const r = jsonIn(await ask(model, system, user));
        const bad = problemsOf(cls, p, r, { heard, late });
        if (!bad.length) return { read: tidyRead(cls, p, r), model };
        fix = bad.join("\n"); last = bad[0];
      }
    } catch (e) { if (!e.gone) throw e; last = e.message; }
  }
  throw new Error("The TA feedback did not pass its checks: " + last);
}
