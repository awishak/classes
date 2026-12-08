// The daily check's record: one line of counts a class a day, so /today can
// say what changed since the last morning.
//
// Andrew, 2026-12-08, asked for "a daily check on my classes on a particular
// page", and said yes to a record of each day kept by a cron. The counts are
// worked out by the page's own code: ./_today-core.js is src/engine/today.js
// bundled for the server at build time (npm run today-core), so the record
// and the page cannot disagree.
//
// Where it is kept: today/log.json in the private `instructor` bucket,
// { days: { "2026-12-08": { at, classes: { comm3: { messages, grade, bugs, coming } } } } }.
// Only this route writes it. No class row is written from here.
//
// Calls:
//   GET  /api/today                 the cron, every morning at 5 California
//                                   time (vercel.json). Records today if it is
//                                   not on file and answers { ok } with no data.
//   POST { action: "log", pin? }    the instructor: records today if it is not
//                                   on file, then the last 14 days.
//
// The cron's word: Authorization: Bearer CRON_SECRET when that is set in
// Vercel. Until it is, a request that says it is Vercel's cron is let in,
// since all a GET can do is file today's counts once and it returns none.

import { SUPABASE_URL, serviceHeaders, serviceKey } from "./_supabase.js";
import { callerAllowed, readBody } from "./_auth.js";
import { classesNow, sheetKeysFor, countFor, dayKey, DAY, REPORT_DAYS } from "./_today-core.js";

const FILE = `${SUPABASE_URL}/storage/v1/object/instructor/today/log.json`;
const KEEP = 60;      // days kept on file
const SHOWN = 14;     // days the page is sent

const rest = async (q) => { const r = await fetch(`${SUPABASE_URL}/rest/v1/${q}`, { headers: serviceHeaders(), cache: "no-store" }); if (!r.ok) throw new Error(q.split("?")[0] + " " + r.status); return r.json(); };

/** The four counts for every running class, now. */
export async function countsNow(now = Date.now()) {
  const out = {};
  for (const c of classesNow()) {
    const rows = await rest(`app_data?id=in.(${c.storageKey},${c.storageKey}-plan)&select=id,data`);
    const of = (id) => (rows.find(r => r.id === id) || {}).data || {};
    const data = { ...of(c.storageKey), ...of(c.storageKey + "-plan") };
    // The submitted sheets, as api/worksheet-submits.js hands them to the page.
    const sheets = {};
    for (const key of sheetKeysFor(c.id, data)) {
      const tail = `&worksheet_key=eq.${encodeURIComponent(key)}&group_key=eq.${c.id}&submitted_at=not.is.null`;
      sheets[key] = await rest("worksheet_sheets?select=viewer_id,submitted_at,first_submitted_at" + tail).catch(() => rest("worksheet_sheets?select=viewer_id,submitted_at" + tail));
    }
    const since = new Date(now - REPORT_DAYS * DAY).toISOString();
    const reports = await rest(`worksheet_reports?select=id,viewer_id,worksheet_key,message,details,created_at&group_key=eq.${c.id}&created_at=gte.${since}&order=created_at.desc&limit=200`).catch(() => []);
    out[c.id] = countFor(c.id, data, sheets, reports, now);
  }
  return out;
}

async function readLog() {
  const r = await fetch(FILE, { headers: serviceHeaders(), cache: "no-store" });
  const log = r.ok ? await r.json().catch(() => null) : null;
  return log && log.days ? log : { days: {} };
}

/** Today's line, filed once. Returns the log. */
async function ensureToday() {
  const log = await readLog(), now = Date.now(), today = dayKey(now);
  if (log.days[today]) return log;
  log.days[today] = { at: now, classes: await countsNow(now) };
  log.days = Object.fromEntries(Object.entries(log.days).sort().slice(-KEEP));
  const w = await fetch(FILE, { method: "POST", headers: { ...serviceHeaders(), "x-upsert": "true", "cache-control": "no-store" }, body: JSON.stringify(log) });
  if (!w.ok) throw new Error("The record could not be saved: " + w.status);
  return log;
}

export default async function handler(req, res) {
  if (!serviceKey()) return res.status(500).json({ ok: false, error: "No service key." });
  try {
    if (req.method === "GET") {
      const secret = process.env.CRON_SECRET || "";
      const allowed = secret ? req.headers.authorization === "Bearer " + secret : /^vercel-cron\//i.test(String(req.headers["user-agent"] || ""));
      if (!allowed) return res.status(401).json({ ok: false });
      await ensureToday();
      return res.status(200).json({ ok: true });
    }
    if (req.method !== "POST") return res.status(405).json({ ok: false });
    const body = await readBody(req);
    if (!(await callerAllowed(req, body))) return res.status(401).json({ ok: false, error: "Not signed in as the instructor." });
    const log = await ensureToday();
    return res.status(200).json({ ok: true, today: dayKey(Date.now()), days: Object.fromEntries(Object.entries(log.days).sort().slice(-SHOWN)) });
  } catch (e) {
    return res.status(502).json({ ok: false, error: String(e.message || e) });
  }
}
