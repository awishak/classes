// Every student's late first submissions this term, for the TA's eyes:
// ~/Projects/final-pre-grading/<class>/late.json. Reads only.
//
// Andrew, 2026-12-03, when a draft said a student had no late marks off the
// "Late but complete" grades alone: "zeina has no late marks? wtf are you
// talking about". A letter grade hides lateness, so this reads the times:
// the first submission in the log, or the worksheet's own first submit when
// the card only points at the sheet (lateness.js, worksheetSubmits.js).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
const ROOT = new URL("..", import.meta.url).pathname;
const SUPABASE_URL = readFileSync(ROOT + "src/storage-shim.js", "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(ROOT + ".env.local", "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#")).map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const H = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY };
const cls = process.argv[2] || "";
const ID = { comm3: "comm3-f26-v1", comm118: "comm118-f26-v1" }[cls];
if (!ID) { console.error("Which class? comm3 or comm118."); process.exit(1); }
const lower = (s) => String(s || "").trim().toLowerCase();
const row = async (id) => ((await (await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${id}&select=data`, { headers: H })).json())[0] || {}).data || {};
const plan = await row(ID + "-plan"), klass = await row(ID);
const roster = (plan.students || []).filter(s => s && s.email);
function deadlineOf(due, time) {
  const d = due ? new Date(due + ", 2026") : null; if (!d || isNaN(d)) return null;
  let h = 23, m = 59; const t = String(time || "").match(/^\s*(\d{1,2})(?::(\d{2}))?\s*([AaPp][Mm])?\s*$/);
  if (t) { h = Number(t[1]) % 12; m = Number(t[2] || 0); if (!t[3] && Number(t[1]) >= 12) h = Number(t[1]); if (t[3] && /p/i.test(t[3])) h += 12; }
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 59).getTime();
}
const say = (ms) => { const min = Math.floor(ms / 60000), hr = Math.floor(min / 60), days = Math.floor(hr / 24); return days ? days + (days === 1 ? " day" : " days") + (hr % 24 ? " " + (hr % 24) + " hr" : "") : hr ? hr + " hr " + (min % 60) + " min" : min + " min"; };
const keyOf = (a) => (String(a.instructionsUrl || "").match(/\/worksheets\/([a-z0-9-]+)/) || [])[1] || a.worksheet || a.sheet || "";
const sheets = {};
for (const a of plan.assignments || []) { const k = keyOf(a); if (!k || sheets[k]) continue;
  const r = await fetch(`${SUPABASE_URL}/rest/v1/worksheet_sheets?worksheet_key=eq.${k}&group_key=eq.${cls}&submitted_at=not.is.null&select=*`, { headers: H });
  sheets[k] = r.ok ? await r.json() : []; }
const out = {};
for (const s of roster) {
  const rows = [];
  for (const a of plan.assignments || []) {
    const dl = deadlineOf(a.due, a.dueTime); if (!dl) continue;
    const log = (klass.assignmentLog?.[a.id]?.[s.name] || []).filter(e => !e.deleted && e.type === "submission");
    const k = keyOf(a), mine = (sheets[k] || []).filter(sh => lower(sh.viewer_id) === lower(s.email) || (sh.names || []).some(n => lower(n) === lower(s.name)));
    const sheetTs = mine.map(sh => Date.parse(sh.first_submitted_at || sh.submitted_at)).filter(Boolean);
    const cardTs = log.filter(e => !(sheetTs.length && /\/worksheets\//.test(String(e.link || "")))).map(e => e.ts).filter(Boolean);
    const first = Math.min(...sheetTs, ...cardTs);
    if (isFinite(first) && first > dl) rows.push({ id: a.id, title: a.title, late: say(first - dl), ms: first - dl });
  }
  out[s.name] = rows;
}
const dir = homedir() + "/Projects/final-pre-grading/" + cls; mkdirSync(dir, { recursive: true });
writeFileSync(dir + "/late.json", JSON.stringify(out, null, 1));
const want = process.argv.slice(3).map(lower);
for (const [n, rows] of Object.entries(out)) if (!want.length || want.some(w => lower(n).includes(w))) console.log(n + ": " + (rows.length ? rows.map(r => r.title + " (" + r.late + ")").join("; ") : "nothing late"));
