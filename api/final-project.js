// The final project decisions: who works with whom, and which topics are
// approved. One private file a class.
//
// Andrew, 2026-11-13: "Students should not see my decisions the moment I
// press. I think we're gonna release them all together." So the decisions do
// not sit in a row a student's browser can read. The file is in the private
// `instructor` bucket, the way the sit-down sheets are (sitdown-sheet.js),
// and leaves only through here: whole to the instructor, and to a student
// only their own part, only once the file says released.
//
// GET  /api/final-project?class=comm3            instructor: { ok, file }
// POST /api/final-project?class=comm3 { file }   instructor: writes the file
// GET  /api/final-project?class=comm3&mine=1     student: { ok, released, mine }
//   mine is { place: "pair" | "solo", partner, topics: [{ slot, topic, says }],
//   partnerTopics: [{ slot, topic }] }, or null before the release.
// GET  /api/final-project?class=comm3&teams=1    { ok, released, pairs, solo, topics }
//   Who is working together, for the whole class: pairs [[email, email]],
//   solo [email], topics { email: ["approved topic", ...] }. To the
//   instructor always; to a student only after the release, and only a
//   student on the class roster. Andrew, 2026-11-30: "give me a
//   page that shows me who is working together", for him and for students.
//   The same day he asked for a page to show COMM 118 "the topics people are
//   interested in", and said "everything": so the answer also carries
//   all { email: [{ slot, topic, ok }] }, every topic on every sheet with his
//   approval mark, and liked { email: ["example topic", ...] }.

import { callerAllowed, callerEmail, readBody } from "./_auth.js";
import { SUPABASE_URL, serviceKey, serviceHeaders } from "./_supabase.js";

const BUCKET = "instructor";
const KEY = "final-prefs";
const SLOTS = ["a", "b", "c"];
// The class rows the roster is read from, for the page every student opens.
const STORAGE = { comm3: "comm3-f26-v1", comm118: "comm118-f26-v1", comm999: "comm999-v1" };
async function onRoster(cls, email) {
  if (!email || !STORAGE[cls]) return false;
  const r = await fetch(SUPABASE_URL + `/rest/v1/app_data?id=eq.${encodeURIComponent(STORAGE[cls] + "-plan")}&select=data`, { headers: serviceHeaders() });
  const rows = r.ok ? await r.json() : [];
  return (rows?.[0]?.data?.students || []).some(s => s && String(s.email || "").trim().toLowerCase() === email);
}
const clsOf = (id) => String(id || "").toLowerCase().replace(/[^a-z0-9-]+/g, "");
const objectFor = (cls) => `${cls}-final-prefs.json`;

async function readFile(cls) {
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${objectFor(cls)}`, { headers: serviceHeaders() });
  if (!r.ok && r.status !== 404 && r.status !== 400) return { error: r.status };
  return { file: (r.ok ? await r.json().catch(() => null) : null) || {} };
}

// One student's topic lines off their sheet, { a: "..." }, read with the service key.
async function topicsOf(cls, email) {
  const s = await fetch(SUPABASE_URL + `/rest/v1/worksheet_sheets?select=id&worksheet_key=eq.${KEY}&group_key=eq.${cls}&viewer_id=eq.${encodeURIComponent(email)}`, { headers: serviceHeaders() });
  const [sheet] = s.ok ? await s.json() : [];
  if (!sheet) return {};
  const a = await fetch(SUPABASE_URL + `/rest/v1/worksheet_answers?select=field,value,position,created_at&sheet_id=eq.${sheet.id}&field=like.topic:*&order=position,created_at`, { headers: serviceHeaders() });
  const rows = a.ok ? await a.json() : [];
  const slot = {};
  for (const r of rows) slot[r.field + "\u0000" + (r.position || 0)] = r;
  const out = {};
  Object.values(slot).sort((x, y) => (x.position || 0) - (y.position || 0)).forEach(r => { const k = r.field.split(":")[1]; out[k] = (out[k] || "") + r.value; });
  return out;
}

// Every placed student's topic lines in two reads: { email: { a: "..." } }.
async function topicsOfAll(cls, field = "like.topic:*") {
  const s = await fetch(SUPABASE_URL + `/rest/v1/worksheet_sheets?select=id,viewer_id&worksheet_key=eq.${KEY}&group_key=eq.${cls}`, { headers: serviceHeaders() });
  const sheets = s.ok ? await s.json() : [];
  if (!sheets.length) return {};
  const who = new Map(sheets.map(x => [x.id, String(x.viewer_id || "").toLowerCase()]));
  const a = await fetch(SUPABASE_URL + `/rest/v1/worksheet_answers?select=sheet_id,field,value,position,created_at&sheet_id=in.(${sheets.map(x => x.id).join(",")})&field=${field}&order=position,created_at&limit=20000`, { headers: serviceHeaders() });
  const rows = a.ok ? await a.json() : [];
  const slot = {};
  for (const r of rows) slot[r.sheet_id + "\u0000" + r.field + "\u0000" + (r.position || 0)] = r;
  const out = {};
  Object.values(slot).sort((x, y) => (x.position || 0) - (y.position || 0)).forEach(r => { const e = who.get(r.sheet_id), k = r.field.split(":")[1] || r.field; const m = (out[e] = out[e] || {}); m[k] = (m[k] || "") + r.value; });
  return out;
}

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  res.setHeader("Cache-Control", "no-store");
  const q = req.query || {};
  const cls = clsOf(q.class);
  if (!cls) return res.status(400).json({ ok: false, error: "A class is needed." });
  if (!serviceKey()) return res.status(500).json({ ok: false, error: "No Supabase service key is configured on the server." });

  // A student's own part, after the release.
  if (q.mine) {
    if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
    const me = String((await callerEmail(req)) || "").trim().toLowerCase();
    if (!me) return res.status(200).json({ ok: true, released: false, mine: null });
    const got = await readFile(cls);
    const file = got.file || {};
    if (file.released !== true) return res.status(200).json({ ok: true, released: false, mine: null });
    const pair = (Array.isArray(file.pairs) ? file.pairs : []).find(p => Array.isArray(p) && p.includes(me));
    const partner = pair ? pair.find(x => x !== me) : "";
    const approved = (id) => SLOTS.filter(s => file.topics?.[id]?.[s]);
    const mineText = await topicsOf(cls, me);
    const theirText = partner ? await topicsOf(cls, partner) : {};
    return res.status(200).json({ ok: true, released: true, mine: {
      place: partner ? "pair" : "solo",
      partner,
      topics: approved(me).map(s => ({ slot: s, topic: String(mineText[s] || "").trim() })),
      says: file.says?.[me] || {},
      partnerTopics: partner ? approved(partner).map(s => ({ slot: s, topic: String(theirText[s] || "").trim() })) : [],
    } });
  }

  // Who is working together, the whole class.
  if (q.teams) {
    if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
    const staff = await callerAllowed(req, { pin: q.pin });
    const me = staff ? "" : String((await callerEmail(req)) || "").trim().toLowerCase();
    const got = await readFile(cls);
    if (got.error) return res.status(502).json({ ok: false, error: `The store said ${got.error}.` });
    const file = got.file || {};
    const pairs = (Array.isArray(file.pairs) ? file.pairs : []).filter(p => Array.isArray(p) && p.length === 2).map(p => p.map(x => String(x).toLowerCase()));
    const inPair = new Set(pairs.flat());
    const solo = (Array.isArray(file.solo) ? file.solo : []).map(x => String(x).toLowerCase()).filter(x => !inPair.has(x));
    if (!staff) {
      if (!(await onRoster(cls, me))) return res.status(401).json({ ok: false, error: "Sign in with your class email to see who is working together." });
      if (file.released !== true) return res.status(200).json({ ok: true, released: false, pairs: [], solo: [], topics: {} });
    }
    const text = await topicsOfAll(cls);
    const topics = {};
    for (const id of [...inPair, ...solo]) { const list = SLOTS.filter(s => file.topics?.[id]?.[s]).map(s => String(text[id]?.[s] || "").trim()).filter(Boolean); if (list.length) topics[id] = list; }
    const all = {};
    for (const [id, t] of Object.entries(text)) { const list = SLOTS.map(s => ({ slot: s, topic: String(t[s] || "").trim(), ok: !!file.topics?.[id]?.[s] })).filter(x => x.topic); if (list.length) all[id] = list; }
    const likedText = await topicsOfAll(cls, "eq.liked");
    const liked = {};
    for (const [id, t] of Object.entries(likedText)) { const list = String(t.liked || "").split("\n").map(x => x.trim()).filter(Boolean); if (list.length) liked[id] = list; }
    return res.status(200).json({ ok: true, released: file.released === true, pairs, solo, topics, all, liked });
  }

  const body = req.method === "POST" ? readBody(req) || {} : {};
  if (!(await callerAllowed(req, { pin: body.pin || q.pin }))) {
    await new Promise(r => setTimeout(r, 1000));
    return res.status(401).json({ ok: false, error: "The decisions are the instructor's." });
  }
  if (req.method === "GET") {
    const got = await readFile(cls);
    if (got.error) return res.status(502).json({ ok: false, error: `The store said ${got.error}.` });
    return res.status(200).json({ ok: true, file: got.file });
  }
  // One editor, so the page sends the whole file and the whole file is kept.
  const f = body.file;
  if (!f || typeof f !== "object" || Array.isArray(f)) return res.status(400).json({ ok: false, error: "No file to save." });
  const text = JSON.stringify({ ...f, at: new Date().toISOString() });
  if (text.length > 400000) return res.status(400).json({ ok: false, error: "The file is too large." });
  const w = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${objectFor(cls)}`, { method: "POST", headers: { ...serviceHeaders(), "Content-Type": "application/json", "x-upsert": "true" }, body: text });
  if (!w.ok) return res.status(502).json({ ok: false, error: `The store said ${w.status}.` });
  return res.status(200).json({ ok: true });
}
