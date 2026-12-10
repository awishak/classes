// The final project's exhibits: one file a project, kept where no browser can
// reach, and everything that touches a file goes through here.
//
// Andrew, 2026-11-23, set the rules this route holds:
//   - "One shared exhibit": a pair opens the same file and either partner
//     edits. Who is a pair comes from the decisions file the preferences
//     review writes (final-project.js); everyone else works alone.
//   - It "locks at noon" on Thursday, December 10, moved 2026-12-06 to Friday, December 11, at 11:59 PM. After that nothing is
//     saved or uploaded, unless he has reopened that one project.
//   - Nothing is public until he presses Release, one button a class. Before
//     that a project is read by its makers, by him, and by anyone holding
//     its private preview link.
//   - Anyone with the preview link can leave a note on a block; only the
//     makers and he read the notes.
//
// Andrew, 2026-11-24, on the order things open in:
//   - "i don't want students to see the full builder yet. i haven't even
//     given them teams or topics approved." A student gets no project until
//     the decisions file says released. A practice class has no decisions.
//   - The team's approved topics come with the project, every one of them,
//     so the outline can "show all and allow a 'modification' write in".
//   - The rest of the builder opens "for each team once complete": `full`
//     is true once he has marked that team's outline complete on the review.
//
// The files sit in the private `instructor` bucket beside the decisions
// file. Pictures, audio and HTML files go to the public `notes` bucket on a
// link signed here, the way /api/upload does for him.
//
// GET  ?class=&mine=1                   a maker: { ok, doc, locked, due, released, topics, full }, or { ok, waiting } before the decisions are released
// GET  ?class=&id=[&preview=]           a reader: { ok, doc, can }
// GET  ?class=&id=&notes=1              makers and instructor: { ok, notes }
// GET  ?class=&id=&votes=1[&preview=]   a reader: { ok, votes: { [block]: [count, ...] } }
// GET  ?class=&gallery=1                { ok, released, cards } (instructor: every project)
// POST ?class=  { op: "save", doc }     a maker: { ok, doc }
// POST ?class=  { op: "upload", name, type, size }  a maker: { ok, uploadUrl, publicUrl }
// POST ?class=  { op: "note", id, preview, block, text, name }  a reader with the link
// POST ?class=  { op: "noteGone", id, note }       a maker or the instructor
// POST ?class=  { op: "vote", id, preview, block, option }   a reader, on a poll block: { ok, votes }
// POST ?class=  { op: "state", released, unlock: { id, until }, outline: { id, ok } }   the instructor
// POST ?class=  { op: "pre", id, note, work, his, src, send, approve, grade }   the instructor, on a team's pre-production: { ok, pre, outlines, said }
// POST ?class=  { op: "ta", id }        the instructor: writes the TA feedback for one submitted team now: { ok, read }

import { createHash, randomBytes } from "node:crypto";
import { callerAllowed, callerEmail, readBody } from "./_auth.js";
import { SUPABASE_URL, serviceKey, serviceHeaders } from "./_supabase.js";
import { isInstructorEmail } from "../src/instructors.js";
import { memo, forget } from "./_cache.js";
import { CLASSES, PRACTICE, ALL_TOPICS, FINAL_DUE, OUTLINE_DUE, MAX_DOC, MAX_COMMENT, emptyDoc, mergeDocs, publicDoc, lockedAt, checklist, outlineDone, wordCount, tallyOf, idOfSlug } from "../src/engine/exhibit/model.js";
import { PRE_AID, PRE_GRADES, feedbackOf, gradeFor, snapOf } from "../src/engine/exhibit/premodel.js";
import { projectOf, writeRead, lateRows, lateNoteOf, sheetKeyOf } from "../src/engine/exhibit/taread.js";
import { placeCard, releasePatch, releaseStateOf, boardOf } from "../src/engine/grades.js";

const BUCKET = "instructor";
const MEDIA = "notes";
const MAX_BYTES = 50 * 1024 * 1024;
const lower = (s) => String(s || "").trim().toLowerCase();
const clsOf = (id) => String(id || "").toLowerCase().replace(/[^a-z0-9-]+/g, "");
const fileFor = (cls, id) => `exhibits/${cls}/${id}.json`;
const notesFor = (cls, id) => `exhibits/${cls}/${id}.notes.json`;
const stateFor = (cls) => `exhibits/${cls}/_state.json`;
// A poll's votes. Andrew, 2026-12-02, asked whether a block may save what
// readers answer so a poll can show results: "yes". One file a project,
// { [block id]: [count for each option] }. No names and no addresses are kept.
const votesFor = (cls, id) => `exhibits/${cls}/${id}.votes.json`;
const votesOf = async (cls, id) => { const v = await readJson(votesFor(cls, id)); return v && !v.__error && typeof v === "object" && !Array.isArray(v) ? v : {}; };

async function readJson(object) {
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${object}`, { headers: serviceHeaders(), cache: "no-store" });
  if (!r.ok) return r.status === 404 || r.status === 400 ? null : { __error: r.status };
  return await r.json().catch(() => null);
}
async function writeJson(object, value) {
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${object}`, { method: "POST", headers: { ...serviceHeaders(), "x-upsert": "true", "cache-control": "no-store" }, body: JSON.stringify(value) });
  // What this instance kept of the file is out of date now.
  forget("file:" + object); if (object.endsWith("/_state.json")) forget("state:");
  return r.ok;
}
const rosterOf = (cls) => memo("roster:" + cls, 60 * 1000, () => rosterNow(cls));
async function rosterNow(cls) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${encodeURIComponent(CLASSES[cls] + "-plan")}&select=data`, { headers: serviceHeaders() });
  const plan = r.ok ? await r.json().catch(() => null) : null;
  const slug = (n) => String(n || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return (plan?.[0]?.data?.students || [])
    .map(s => (s && !s.email && PRACTICE.includes(cls) && s.name ? { ...s, email: slug(s.name) + "@practice.test" } : s))
    .filter(s => s && s.email).map(s => ({ name: s.name || "", email: lower(s.email), section: String(s.section || "").trim() }));
}
// Who this student makes the project with: their pair off the decisions file, or themselves.
// `out` is whether he has released the decisions; `file` is the decisions.
async function teamOf(cls, email, fresh = false) {
  const got = fresh ? await readJson(`${cls}-final-prefs.json`) : await memo("prefs:" + cls, 30 * 1000, () => readJson(`${cls}-final-prefs.json`));
  const file = got && !got.__error ? got : {};
  const pair = (Array.isArray(file.pairs) ? file.pairs : []).find(p => Array.isArray(p) && p.map(lower).includes(email));
  return { makers: (pair ? pair.map(lower) : [email]).sort(), out: file.released === true, file };
}
// One student's topic lines off the preferences sheet, { a: "..." }. The same read final-project.js makes.
const SLOTS = ["a", "b", "c"];
// Everything a student wrote under a topic on the preferences sheet, in the
// sheet's order: COMM 3's why, angle and justice, COMM 118's worth, audience,
// concepts and questions. Andrew, 2026-11-30: "topics on the pre-production
// page should also have students descriptions and stuff right? all their info
// they put in."
const TOPIC_PARTS = ["why", "angle", "justice", "worth", "audience", "concepts", "ask"];
const topicLines = (cls, email) => memo("topics:" + cls + ":" + email, 5 * 60 * 1000, () => topicLinesNow(cls, email));
async function topicLinesNow(cls, email) {
  const s = await fetch(SUPABASE_URL + `/rest/v1/worksheet_sheets?select=id&worksheet_key=eq.final-prefs&group_key=eq.${cls}&viewer_id=eq.${encodeURIComponent(email)}`, { headers: serviceHeaders() });
  const [sheet] = s.ok ? await s.json().catch(() => []) : [];
  if (!sheet) return {};
  const a = await fetch(SUPABASE_URL + `/rest/v1/worksheet_answers?select=field,value,position,created_at&sheet_id=eq.${sheet.id}&field=like.*:*&order=position,created_at`, { headers: serviceHeaders() });
  const rows = a.ok ? await a.json().catch(() => []) : [];
  const slot = {};
  for (const r of rows) slot[r.field + "\u0000" + (r.position || 0)] = r;
  const out = {}, parts = {};
  Object.values(slot).sort((x, y) => (x.position || 0) - (y.position || 0)).forEach(r => {
    const [f, k] = r.field.split(":");
    if (f === "topic") out[k] = (out[k] || "") + r.value;
    else if (TOPIC_PARTS.includes(f)) { const m = (parts[k] = parts[k] || {}); m[f] = (m[f] || "") + r.value; }
  });
  // What the student wrote under each topic, kept off the plain map so the
  // callers that read out.a as a line still do.
  Object.defineProperty(out, "parts", { value: parts, enumerable: false });
  return out;
}
// Every topic he approved for the team: [{ key, by, topic }], a pair's six at most.
async function topicsFor(cls, file, makers, nameOf) {
  const keyOf = (m) => Object.keys(file.topics || {}).find(k => lower(k) === m) || m;
  const per = await Promise.all(makers.map(async m => {
    const marks = file.topics?.[keyOf(m)] || {};
    const every = ALL_TOPICS.includes(cls);
    const slots = SLOTS.filter(x => every || marks[x]);
    if (!slots.length) return [];
    const text = await topicLines(cls, m);
    return slots.map(x => ({ key: m + ":" + x, by: nameOf.get(m) || "", topic: String(text[x] || "").trim(), parts: TOPIC_PARTS.map(k => ({ k, text: String(text.parts?.[x]?.[k] || "").trim() })).filter(p => p.text), ...(every ? { ok: !!marks[x] } : {}) })).filter(t => t.topic);
  }));
  return per.flat();
}
// The review of pre-production (src/engine/exhibit/premodel.js). Andrew,
// 2026-12-03: "i'd like to release their access to the final project builder
// in batches, so when i approve a student or pairs work, it should give them
// access." Claude's read of each team is one file, his notes and calls are
// another, and a team reads neither until he sends the feedback or approves.
const readsFor = (cls) => `exhibits/${cls}/_read.json`;
const preFor = (cls) => `exhibits/${cls}/_pre.json`;
const fileOr = async (object) => { const v = await readJson(object); return v && !v.__error && typeof v === "object" ? v : {}; };
const rowOf = async (id) => {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${encodeURIComponent(id)}&select=data`, { headers: serviceHeaders(), cache: "no-store" });
  const rows = r.ok ? await r.json().catch(() => null) : null;
  return rows?.[0]?.data || null;
};
const patchRow = async (id, data) => {
  const w = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${encodeURIComponent(id)}&select=id`, { method: "PATCH", headers: { ...serviceHeaders(), Prefer: "return=representation" }, body: JSON.stringify({ data }) });
  const out = w.ok ? await w.json().catch(() => []) : [];
  return w.ok && out.length > 0;
};
// Each student's released grades so far, by roster name, in the plan's order.
// Andrew, 2026-12-03: "i do want to see their grades on previous assignments.
// for my eyes only."
async function gradesSoFar(cls) {
  const [klass, plan] = await Promise.all([rowOf(CLASSES[cls]), rowOf(CLASSES[cls] + "-plan")]);
  const log = klass?.assignmentLog || {}, out = {};
  for (const a of plan?.assignments || []) for (const [name, events] of Object.entries(log[a.id] || {})) {
    const g = (events || []).filter(e => e.type === "grade" && !e.deleted).pop();
    if (g) (out[name] = out[name] || []).push({ title: a.title || a.id, letter: g.letter || "" });
  }
  return out;
}
// The grade for pre-production, written the way scripts/grade-moves.mjs writes
// one: the card on the plan row's board, the grade in the class row's log. He
// asked that approving write the grade too ("or a not quite if it sucks, i'll
// say so"). A release sends every sorted card on the board, so when a card he
// sorted by hand is waiting there unreleased, the cards are placed and nothing
// is released; the answer says so.
async function gradeTeam(cls, names, bucket) {
  const [klass, plan] = await Promise.all([rowOf(CLASSES[cls]), rowOf(CLASSES[cls] + "-plan")]);
  if (!klass || !plan) return "The grade was not written: the class did not load.";
  if (!(plan.assignments || []).some(a => a.id === PRE_AID)) return "";
  let next = { ...klass, gradeBoard: plan.gradeBoard || {} }, now = Date.now();
  const before = boardOf(next, PRE_AID), logs = klass.assignmentLog?.[PRE_AID] || {};
  const others = Object.keys(before.cards || {}).filter(n => !names.includes(n) && ["new", "changed", "withdrawn"].includes(releaseStateOf(before, logs[n], n)));
  for (const n of names) next = placeCard(next, PRE_AID, n, bucket, now++);
  if (!(await patchRow(CLASSES[cls] + "-plan", { ...plan, gradeBoard: next.gradeBoard }))) return "The grade was not written: the board did not save.";
  if (others.length) return "The grade is on the board, not released: other cards on this board are waiting to be released.";
  next = releasePatch(next, PRE_AID, now++);
  const ok = (await patchRow(CLASSES[cls] + "-plan", { ...plan, gradeBoard: next.gradeBoard })) && (await patchRow(CLASSES[cls], { ...klass, assignmentLog: next.assignmentLog }));
  return ok ? "" : "The grade is on the board, but the release did not save.";
}
// A submit also lands where the class's challenges read hand-ins from: one
// worksheet_sheets row a maker, under the key "final-pre". Andrew,
// 2026-12-03: "it should alert me on teh site", and "once completed, remove
// from their task list." The Final pre-production challenge links to the
// builder, the same address the final itself links to, so the row carries a
// key of its own and only pre-production reads as turned in
// (worksheetSubmits.js handKey). No answers ride on the row; the work is the
// project file. The table holds one row a student a sheet, so a second press
// moves submitted_at and keeps the first time.
export const PRE_SHEET = "final-pre";
async function fileHandIn(cls, makers, handed, handedFirst) {
  const rows = makers.map(m => ({ worksheet_key: PRE_SHEET, group_key: cls, viewer_id: m, submitted_at: new Date(handed).toISOString(), first_submitted_at: new Date(handedFirst || handed).toISOString() }));
  const r = await fetch(`${SUPABASE_URL}/rest/v1/worksheet_sheets?on_conflict=worksheet_key,group_key,viewer_id`, { method: "POST", headers: { ...serviceHeaders(), Prefer: "return=representation,resolution=merge-duplicates" }, body: JSON.stringify(rows) });
  const back = r.ok ? await r.json().catch(() => []) : [];
  return Array.isArray(back) && back.length === rows.length;
}
// Submit, at the top right of the builder, 2026-12-10: the final's own
// hand-in, one row a maker under "final-submit" (handKey reads it for the
// challenge `final`). Unsubmit clears submitted_at and keeps the first time,
// so the challenge goes back on the to-do list.
export const FINAL_SHEET = "final-submit";
async function fileFinal(cls, makers, final, finalFirst) {
  const at = "/rest/v1/worksheet_sheets";
  if (!final) {
    const r = await fetch(`${SUPABASE_URL}${at}?worksheet_key=eq.${FINAL_SHEET}&group_key=eq.${encodeURIComponent(cls)}&viewer_id=in.(${makers.map(m => '"' + m.replace(/"/g, "") + '"').map(encodeURIComponent).join(",")})`, { method: "PATCH", headers: { ...serviceHeaders(), Prefer: "return=representation" }, body: JSON.stringify({ submitted_at: null }) });
    return r.ok;
  }
  const rows = makers.map(m => ({ worksheet_key: FINAL_SHEET, group_key: cls, viewer_id: m, submitted_at: new Date(final).toISOString(), first_submitted_at: new Date(finalFirst || final).toISOString() }));
  const r = await fetch(`${SUPABASE_URL}${at}?on_conflict=worksheet_key,group_key,viewer_id`, { method: "POST", headers: { ...serviceHeaders(), Prefer: "return=representation,resolution=merge-duplicates" }, body: JSON.stringify(rows) });
  const back = r.ok ? await r.json().catch(() => []) : [];
  return Array.isArray(back) && back.length === rows.length;
}
// The model that writes the TA feedback. A model this key cannot reach is
// marked `gone`, and writeRead tries the next one.
async function askClaude(model, system, user) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("No Anthropic key is configured on the server.");
  const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model, max_tokens: 16000, output_config: { effort: "medium" }, system, messages: [{ role: "user", content: user }] }) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error("The model said " + r.status + (data.error?.message ? ": " + data.error.message : "") + "."); e.gone = [400, 403, 404].includes(r.status); throw e; }
  return (data.content || []).filter(b => b.type === "text").map(b => b.text).join("");
}
// Each maker's late first submissions this term, for his planning line.
async function lateFor(cls, people) {
  const [klass, plan] = await Promise.all([rowOf(CLASSES[cls]), rowOf(CLASSES[cls] + "-plan")]);
  const keys = [...new Set((plan?.assignments || []).map(sheetKeyOf).filter(Boolean))];
  const sheets = Object.fromEntries(await Promise.all(keys.map(async k => {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/worksheet_sheets?worksheet_key=eq.${encodeURIComponent(k)}&group_key=eq.${encodeURIComponent(cls)}&submitted_at=not.is.null&select=*`, { headers: serviceHeaders() });
    return [k, r.ok ? await r.json().catch(() => []) : []];
  })));
  return people.map(s => ({ name: s.name, rows: lateRows(plan, klass, sheets, s) }));
}
const idFor = (cls, makers) => createHash("sha256").update(cls + "\n" + makers.join("\n")).digest("hex").slice(0, 10);
const stateOf = async (cls) => { const s = await readJson(stateFor(cls)); return s && !s.__error ? s : {}; };
// A student's page reads these every few seconds. Ten seconds old is fine for
// them; he always reads them fresh.
const stateKept = (cls) => memo("state:" + cls, 10 * 1000, () => stateOf(cls));
const fileKept = (object) => memo("file:" + object, 10 * 1000, () => fileOr(object));
// Andrew, 2026-12-02, on changing between exhibit, film and own HTML: "allow
// them to change on their own, don't get rid of their old material. but have
// them give a reason for changing." The reason is asked once pre-production
// has been submitted; before that the choice is still a draft.
const lockOf = (state, id, now = Date.now()) => lockedAt(now, { due: FINAL_DUE, until: state?.unlocks?.[id] || "" });

// What a card on the gallery or on his page carries.
const cardOf = (doc, cls, full) => ({
  id: doc.id, cls, headline: doc.headline || "", summary: doc.summary || "", names: doc.names || [], way: doc.way, area: doc.area || "",
  cover: doc.cover || {}, pal: doc.pal, type: doc.type, updated: doc.updated,
  ...(full ? { makers: doc.makers, staff: !!doc.staff, preview: doc.preview, wayLog: doc.wayLog || [], memos: (doc.memos || []).filter(m => m && !m.gone && m.text).map(m => ({ id: m.id, by: m.by || "", text: m.text, done: !!m.done, at: m.at || 0 })), outline: outlineDone(doc), words: wordCount(doc), tally: tallyOf(doc), list: checklist(doc, cls), pages: (doc.pages || []).map(p => ({ name: p.name, plan: p.plan, blocks: (p.blocks || []).length })), who: doc.who || "", film: doc.way === "film" ? { url: String(doc.film?.url || ""), audio: String(doc.film?.audio || ""), text: String(doc.film?.text || "") } : null, handed: doc.handed || 0, handedFirst: doc.handedFirst || 0, final: doc.final || 0, finalFirst: doc.finalFirst || 0, topic: doc.topic || null, part: doc.part || "", asks: Object.fromEntries(Object.entries(doc).filter(([k, v]) => k.startsWith("q_") && String(v || "").trim())) } : {}),
});

async function listDocs(cls) {
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/list/${BUCKET}`, { method: "POST", headers: serviceHeaders(), body: JSON.stringify({ prefix: `exhibits/${cls}/`, limit: 1000 }) });
  const rows = r.ok ? await r.json().catch(() => []) : [];
  const ids = (Array.isArray(rows) ? rows : []).map(x => x.name).filter(n => /^[a-f0-9]{10}\.json$/.test(n)).map(n => n.slice(0, 10));
  const docs = await Promise.all(ids.map(id => readJson(fileFor(cls, id))));
  return docs.filter(d => d && !d.__error && d.id);
}

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  res.setHeader("Cache-Control", "no-store");
  const q = req.query || {};
  const cls = clsOf(q.class);
  if (!CLASSES[cls]) return res.status(400).json({ ok: false, error: "This class has no final project here." });
  if (!serviceKey()) return res.status(500).json({ ok: false, error: "No Supabase service key is configured on the server." });
  const body = req.method === "POST" ? readBody(req) || {} : {};
  const email = lower(await callerEmail(req));
  const instructor = isInstructorEmail(email) || (await callerAllowed(req, { pin: body.pin || q.pin }));
  const state = instructor ? await stateOf(cls) : await stateKept(cls);
  const released = state.released === true;

  // ── reading ──
  if (req.method === "GET") {
    if (q.gallery) {
      if (!released && !instructor) return res.status(200).json({ ok: true, released: false, cards: [] });
      const docs = await listDocs(cls);
      const shown = instructor && q.all ? docs : docs.filter(d => d.headline && !d.staff);
      // His review page also gets Claude's read of each team, his own notes and calls, and each student's grades so far.
      const review = instructor && q.all && !q.light ? { reads: (await fileOr(readsFor(cls))).reads || {}, pre: await fileOr(preFor(cls)), grades: await gradesSoFar(cls) } : {};
      return res.status(200).json({ ok: true, released, unlocks: instructor ? state.unlocks || {} : undefined, outlines: instructor ? state.outlines || {} : undefined, due: FINAL_DUE, cards: shown.map(d => cardOf(d, cls, instructor && !!q.all)), ...review });
    }
    if (q.mine) {
      if (!email) return res.status(401).json({ ok: false, error: "Sign in to open your project." });
      const roster = await rosterOf(cls);
      const as = instructor && q.as ? lower(q.as) : email;
      // The instructor can build a project of his own to try the builder; the file is marked and never reaches the gallery.
      const staff = instructor && as === email && !roster.some(s => s.email === as);
      if (!staff && !roster.some(s => s.email === as)) return res.status(403).json({ ok: false, error: "Not on the roster for this class." });
      const team = staff ? { makers: [as], out: true, file: {} } : await teamOf(cls, as, instructor);
      // Nothing for a student until the teams and topics are released. He can always look.
      if (!team.out && !instructor && !PRACTICE.includes(cls)) return res.status(200).json({ ok: true, waiting: true });
      const makers = team.makers;
      const id = idFor(cls, makers);
      let doc = await readJson(fileFor(cls, id));
      if (doc?.__error) return res.status(502).json({ ok: false, error: `The store said ${doc.__error}.` });
      const nameOf = new Map(roster.map(s => [s.email, s.name]));
      if (!doc) {
        doc = { ...emptyDoc({ id, cls, makers, names: makers.map(m => nameOf.get(m) || (staff ? "Dr. Ishak" : m)) }), preview: randomBytes(9).toString("base64url"), ...(staff ? { staff: true } : {}) };
        // A solo file started before he paired two students is carried into the pair's file, the fuller one first.
        if (makers.length > 1) {
          const olds = (await Promise.all(makers.map(m => readJson(fileFor(cls, idFor(cls, [m])))))).filter(d => d && !d.__error && d.id);
          const best = olds.sort((a, b) => JSON.stringify(b.pages || []).length - JSON.stringify(a.pages || []).length)[0];
          if (best) doc = { ...best, id, makers, names: doc.names, preview: doc.preview, rev: 0 };
        }
        if (!lockOf(state, id)) await writeJson(fileFor(cls, id), doc);
      }
      const topics = staff ? [] : await topicsFor(cls, team.file, makers, nameOf);
      // His own project opens the whole builder in every class, so he can show it. Andrew, 2026-12-04.
      const full = staff || state.outlines?.[id] === true;
      // The feedback on pre-production, once he has sent it to this team or approved them.
      const some = instructor ? fileOr : fileKept;
      const mine = (await some(preFor(cls)))[id];
      const feedback = mine?.sent ? feedbackOf(cls, ((await some(readsFor(cls))).reads || {})[id], mine, { approved: full, pages: doc.way === "exhibit" ? (doc.pages || []).filter(p => p && !p.gone && String(p.name || "").trim()).length : null }) : null;
      return res.status(200).json({ ok: true, doc, locked: lockOf(state, id), due: FINAL_DUE, released, me: as, topics, full, feedback });
    }
    const id = idOfSlug(q.id);
    if (!id) return res.status(400).json({ ok: false, error: "Which project?" });
    const doc = await readJson(fileFor(cls, id));
    if (!doc || doc.__error) return res.status(404).json({ ok: false, error: "There is no project at this address." });
    const maker = !!email && (doc.makers || []).includes(email);
    const holder = !!q.preview && String(q.preview) === doc.preview;
    if (q.notes) {
      if (!maker && !instructor) return res.status(403).json({ ok: false, error: "The notes are for the makers." });
      const notes = await readJson(notesFor(cls, id));
      return res.status(200).json({ ok: true, notes: Array.isArray(notes) ? notes : [] });
    }
    if (!released && !maker && !instructor && !holder) return res.status(403).json({ ok: false, error: "This project is not public yet." });
    if (q.votes) return res.status(200).json({ ok: true, votes: await votesOf(cls, id) });
    return res.status(200).json({ ok: true, doc: publicDoc(doc), released, can: { note: holder || maker || instructor, edit: maker } });
  }

  // ── writing ──
  const op = String(body.op || "");
  if (op === "state") {
    if (!instructor) return res.status(401).json({ ok: false, error: "Releasing is the instructor's." });
    const next = { ...state };
    if (typeof body.released === "boolean") next.released = body.released;
    if (body.outline?.id) { const oid = idOfSlug(body.outline.id); next.outlines = { ...(next.outlines || {}) }; if (body.outline.ok) next.outlines[oid] = true; else delete next.outlines[oid]; }
    if (body.unlock?.id) { next.unlocks = { ...(next.unlocks || {}) }; if (body.unlock.until) next.unlocks[idOfSlug(body.unlock.id)] = String(body.unlock.until); else delete next.unlocks[idOfSlug(body.unlock.id)]; }
    if (!(await writeJson(stateFor(cls), next))) return res.status(502).json({ ok: false, error: "The store did not take the change." });
    return res.status(200).json({ ok: true, state: next });
  }

  // His side of the pre-production review: a note, the things to work on, his
  // call on any check, the sources line, and the two presses. Send shows the
  // team their feedback and leaves them on pre-production ("the feedback, and
  // they stay on pre-production until you approve"). Approve sends it, opens
  // the rest of the builder for that team, and writes the grade.
  if (op === "pre") {
    if (!instructor) return res.status(401).json({ ok: false, error: "The review is the instructor's." });
    const id = idOfSlug(body.id);
    const doc = id ? await readJson(fileFor(cls, id)) : null;
    if (!doc || doc.__error) return res.status(404).json({ ok: false, error: "There is no project at this address." });
    const all = await fileOr(preFor(cls));
    const cur = { ...(all[id] || {}) };
    if (typeof body.note === "string") cur.note = body.note.slice(0, 6000);
    if (typeof body.work === "string") cur.work = body.work.slice(0, 6000);
    if (["good", "work", "none"].includes(body.src)) cur.src = body.src;
    if (body.his && typeof body.his === "object") {
      cur.his = { ...(cur.his || {}) };
      for (const [k, v] of Object.entries(body.his)) {
        const one = { ...(typeof v?.ok === "boolean" ? { ok: v.ok } : {}), ...(String(v?.say || "").trim() ? { say: String(v.say).trim().slice(0, 600) } : {}) };
        if (Object.keys(one).length) cur.his[String(k).slice(0, 20)] = one; else delete cur.his[String(k).slice(0, 20)];
      }
    }
    let said = "", nextState = state;
    if (body.send || body.approve) cur.sent = Date.now();
    if (body.unsend) delete cur.sent;
    // A Not quite goes out with the feedback and the team stays on
    // pre-production. Approve always opens the builder, so before this a Not
    // quite either opened the builder or showed no grade at all.
    if (body.send && !body.approve && body.grade === "notquite") {
      const roster = await rosterOf(cls);
      const names = (doc.makers || []).map(m => (roster.find(s => s.email === lower(m)) || {}).name).filter(Boolean);
      said = names.length ? await gradeTeam(cls, names, "notquite") : "";
      cur.grade = "notquite";
    }
    if (body.approve) {
      const bucket = PRE_GRADES.some(([b]) => b === body.grade) ? body.grade : gradeFor(doc.handedFirst || doc.handed, OUTLINE_DUE);
      nextState = { ...state, outlines: { ...(state.outlines || {}), [id]: true } };
      if (!(await writeJson(stateFor(cls), nextState))) return res.status(502).json({ ok: false, error: "The store did not take the change." });
      const roster = await rosterOf(cls);
      const names = (doc.makers || []).map(m => (roster.find(s => s.email === lower(m)) || {}).name).filter(Boolean);
      said = names.length ? await gradeTeam(cls, names, bucket) : "";
      cur.approved = Date.now(); cur.grade = bucket;
    }
    cur.at = Date.now();
    if (!(await writeJson(preFor(cls), { ...all, [id]: cur }))) return res.status(502).json({ ok: false, error: "The review did not save." });
    return res.status(200).json({ ok: true, pre: cur, outlines: nextState.outlines || {}, said });
  }

  // The TA feedback for one team, written now (src/engine/exhibit/taread.js).
  // It lands in the same file the terminal's push writes, and is his to read,
  // edit and send like any other: the team sees nothing from this press. His
  // own edits, notes and calls are in another file and are not touched.
  if (op === "ta") {
    if (!instructor) return res.status(401).json({ ok: false, error: "The review is the instructor's." });
    const id = idOfSlug(body.id);
    const doc = id ? await readJson(fileFor(cls, id)) : null;
    if (!doc || doc.__error) return res.status(404).json({ ok: false, error: "There is no project at this address." });
    if (!doc.handed) return res.status(400).json({ ok: false, error: "This team has not submitted pre-production." });
    const p = projectOf(doc, cls);
    const old = ((await fileOr(readsFor(cls))).reads || {})[id];
    // A transcript of their audio file was made by hand; it stays with the feedback while the file is there.
    const heard = p.film?.audio && old?.heard?.text ? old.heard : null;
    const roster = await rosterOf(cls);
    const people = (doc.makers || []).map(m => roster.find(s => s.email === lower(m))).filter(Boolean);
    const late = lateNoteOf(await lateFor(cls, people));
    let out;
    try { out = await writeRead(cls, p, { late, heard, makers: (doc.makers || []).length, names: people.map(s => String(s.name).split(" ")[0]), ask: askClaude }); }
    catch (e) { return res.status(502).json({ ok: false, error: e.message }); }
    const flags = [...out.read.mine.flags,
      ...(late ? ["Late before: " + late] : []),
      ...(p.film?.url ? ["The film box holds a link. The TA did not open it. The feedback rests on what they wrote."] : []),
      ...(p.film?.audio && !heard ? ["They submitted an audio file and it has not been transcribed. A press of the button cannot listen to it."] : [])];
    const read = { ...out.read, mine: { ...out.read.mine, flags }, ...(heard ? { heard } : {}), ...(late ? { lateNote: late } : {}), at: Date.now(), handed: p.handed, snap: snapOf(p), by: out.model };
    // Read the file again just before writing, so a press for another team a moment ago is kept.
    // A file that did not load is never written over: that would drop every other team's feedback.
    const now = await readJson(readsFor(cls));
    if (now?.__error) return res.status(502).json({ ok: false, error: `The store said ${now.__error}. Nothing was saved.` });
    if (!(await writeJson(readsFor(cls), { cls, at: new Date().toISOString(), reads: { ...(now.reads || {}), [id]: read } }))) return res.status(502).json({ ok: false, error: "The TA feedback did not save." });
    return res.status(200).json({ ok: true, read });
  }

  if (op === "note") {
    const id = idOfSlug(body.id);
    const doc = id ? await readJson(fileFor(cls, id)) : null;
    if (!doc || doc.__error) return res.status(404).json({ ok: false, error: "There is no project at this address." });
    const maker = !!email && (doc.makers || []).includes(email);
    if (!(String(body.preview || "") === doc.preview || maker || instructor)) return res.status(403).json({ ok: false, error: "Notes need the preview link." });
    const text = String(body.text || "").trim().slice(0, MAX_COMMENT);
    if (!text) return res.status(400).json({ ok: false, error: "The note is empty." });
    const roster = email ? await rosterOf(cls) : [];
    const known = roster.find(s => s.email === email);
    const name = instructor ? "Dr. Ishak" : known ? known.name : String(body.name || "").trim().slice(0, 60);
    if (!name) return res.status(400).json({ ok: false, error: "Add your name." });
    const notes = await readJson(notesFor(cls, id));
    const list = Array.isArray(notes) ? notes : [];
    if (list.length >= 500) return res.status(400).json({ ok: false, error: "This project has all the notes it can hold." });
    const note = { id: randomBytes(6).toString("hex"), block: String(body.block || "").slice(0, 40), text, name, classmate: !!known, at: new Date().toISOString() };
    if (!(await writeJson(notesFor(cls, id), [...list, note]))) return res.status(502).json({ ok: false, error: "The note did not save." });
    return res.status(200).json({ ok: true, note });
  }

  if (op === "vote") {
    const id = idOfSlug(body.id);
    const doc = id ? await readJson(fileFor(cls, id)) : null;
    if (!doc || doc.__error) return res.status(404).json({ ok: false, error: "There is no project at this address." });
    const maker = !!email && (doc.makers || []).includes(email);
    if (!(released || String(body.preview || "") === doc.preview || maker || instructor)) return res.status(403).json({ ok: false, error: "This project is not public yet." });
    const block = (doc.pages || []).flatMap(p => p.blocks || []).find(b => b.id === String(body.block || "") && b.t === "poll");
    const option = Number(body.option);
    if (!block || !Number.isInteger(option) || option < 0 || !String((block.options || [])[option] || "").trim()) return res.status(400).json({ ok: false, error: "That is not an answer on this poll." });
    const all = await votesOf(cls, id);
    const counts = Array.from({ length: (block.options || []).length }, (_, i) => Math.max(0, Math.floor(Number((all[block.id] || [])[i]) || 0)));
    if (counts[option] < 1000000) counts[option] += 1;
    all[block.id] = counts;
    if (!(await writeJson(votesFor(cls, id), all))) return res.status(502).json({ ok: false, error: "The vote did not save. Try again." });
    return res.status(200).json({ ok: true, votes: all });
  }

  if (!email) return res.status(401).json({ ok: false, error: "Sign in to work on your project." });
  const roster = await rosterOf(cls);
  const as = instructor && body.as ? lower(body.as) : email;
  const staff = instructor && as === email && !roster.some(s => s.email === as);
  if (!staff && !roster.some(s => s.email === as)) return res.status(403).json({ ok: false, error: "Not on the roster for this class." });
  const team = staff ? { makers: [as], out: true } : await teamOf(cls, as, instructor);
  if (!team.out && !instructor && !PRACTICE.includes(cls)) return res.status(403).json({ ok: false, error: "The final project is not open yet." });
  const makers = team.makers;
  const id = idFor(cls, makers);

  if (op === "noteGone") {
    const notes = await readJson(notesFor(cls, id));
    const list = (Array.isArray(notes) ? notes : []).filter(n => n.id !== String(body.note || ""));
    if (!(await writeJson(notesFor(cls, id), list))) return res.status(502).json({ ok: false, error: "The note did not go." });
    return res.status(200).json({ ok: true });
  }

  // A maker tries their own poll while building; this puts the poll back at no votes.
  if (op === "votesGone") {
    const all = await votesOf(cls, id);
    delete all[String(body.block || "")];
    if (!(await writeJson(votesFor(cls, id), all))) return res.status(502).json({ ok: false, error: "The votes did not clear. Try again." });
    return res.status(200).json({ ok: true });
  }

  if (lockOf(state, id)) return res.status(423).json({ ok: false, locked: true, error: "The final project closed on Friday, December 11, at 11:59 PM." });

  if (op === "upload") {
    const type = String(body.type || ""), size = Number(body.size || 0), name = String(body.name || "file");
    const html = /\.html?$/i.test(name) || type === "text/html";
    if (!(/^(image|audio)\//.test(type) || html)) return res.status(400).json({ ok: false, error: "An image, an audio file or an HTML file can go up." });
    if (!size || size > MAX_BYTES) return res.status(400).json({ ok: false, error: "The file has to be under 50 MB." });
    const clean = name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-|-$/g, "").slice(-60) || "file";
    const path = `exhibits/${cls}/${id}/${Date.now().toString(36)}-${clean}`;
    const r = await fetch(`${SUPABASE_URL}/storage/v1/object/upload/sign/${MEDIA}/${path}`, { method: "POST", headers: serviceHeaders(), body: "{}" });
    const out = await r.json().catch(() => ({}));
    if (!r.ok || !out.url) return res.status(502).json({ ok: false, error: "The store would not take a file: " + (out.message || out.error || r.status) });
    return res.status(200).json({ ok: true, uploadUrl: `${SUPABASE_URL}/storage/v1${out.url}`, publicUrl: `${SUPABASE_URL}/storage/v1/object/public/${MEDIA}/${path}` });
  }

  if (op === "save") {
    const incoming = body.doc;
    if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) return res.status(400).json({ ok: false, error: "Nothing to save." });
    const server = await readJson(fileFor(cls, id));
    if (server?.__error) return res.status(502).json({ ok: false, error: `The store said ${server.__error}.` });
    if (!server) return res.status(404).json({ ok: false, error: "Open the project first." });
    const merged = mergeDocs(server, incoming);
    // A change of kind is written down for his review page with the reason given. Once pre-production is submitted a change with no reason is not taken.
    merged.wayLog = server.wayLog || [];
    if (merged.way !== server.way) {
      const why = String(merged.wayWhy || "").trim().slice(0, 600);
      if (server.handed && !why) merged.way = server.way;
      else merged.wayLog = [...merged.wayLog, { from: server.way, to: merged.way, why, at: Date.now(), by: (server.names || [])[(server.makers || []).indexOf(as)] || as }].slice(-20);
    }
    // Submit pre-production: the press comes in as a new `handed`; the time is set here. An unfinished one can be submitted too (the builder asks first).
    if ((incoming.at?.handed || 0) > (server.at?.handed || 0) && incoming.handed) merged.handed = Date.now();
    else merged.handed = server.handed;
    merged.handedFirst = server.handedFirst || merged.handed;
    // Submit and Unsubmit, top right of the builder: a newer press comes in as a newer `at.final`; the time is set here, and Unsubmit sets none. Nothing locks on a submit.
    if ((incoming.at?.final || 0) > (server.at?.final || 0)) merged.final = incoming.final ? Date.now() : 0;
    else merged.final = server.final || 0;
    merged.finalFirst = server.finalFirst || merged.final || 0;
    merged.rev = (server.rev || 0) + 1;
    merged.updated = Date.now();
    const text = JSON.stringify(merged);
    if (text.length > MAX_DOC) return res.status(400).json({ ok: false, error: "The project is too large to save. Shorten a text block." });
    if (!(await writeJson(fileFor(cls, id), merged))) return res.status(502).json({ ok: false, error: "The project did not save." });
    // A new submit is filed for the challenge too. The project is saved either way; `filed` false means the row did not write; scripts/final-pre-handins.mjs files what is missing.
    const filed = merged.handed && merged.handed !== server.handed && !merged.staff ? await fileHandIn(cls, makers, merged.handed, merged.handedFirst).catch(() => false) : true;
    const filedFinal = merged.final !== (server.final || 0) && !merged.staff ? await fileFinal(cls, makers, merged.final, merged.finalFirst).catch(() => false) : true;
    // The whole file goes back only when a partner's work came in with it.
    const moved = (server.rev || 0) !== (incoming.rev || 0);
    return res.status(200).json({ ok: true, rev: merged.rev, handed: merged.handed || 0, handedFirst: merged.handedFirst || 0, final: merged.final || 0, finalFirst: merged.finalFirst || 0, filed, filedFinal, doc: moved ? merged : undefined });
  }

  return res.status(400).json({ ok: false, error: "Nothing to do." });
}
