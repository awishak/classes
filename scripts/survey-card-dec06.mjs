// The department survey card, and the final project extension it announces.
// Andrew, 2026-12-06: "i have to add cards to comm 3 and comm 118 so students
// know to take a survey", then his words for it, a link for COMM 118 and one
// for each sitting of COMM 3, and yes to the final moving to Friday, Dec 11 at
// 11:59 PM and to the card coming down then.
//
// COMM 118 has one link, so it is the class card (notice). COMM 3 has a link
// per sitting, so it is one card to everyone in the 10:30 and one to everyone
// in the 8:00 (noticeCards, the shape CardWriter sends). Both are class-row
// keys. The due date is assignments and schedule, which are plan-row keys.
//
//   node scripts/survey-card-dec06.mjs           prints what it finds
//   node scripts/survey-card-dec06.mjs --write   writes
import { readFileSync } from "node:fs";
const ROOT = new URL("../", import.meta.url);
const SUPABASE_URL = readFileSync(new URL("src/storage-shim.js", ROOT), "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(new URL(".env.local", ROOT), "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
  .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!key) { console.error("No SUPABASE_SERVICE_ROLE_KEY in .env.local."); process.exit(1); }
const H = { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" };
const write = process.argv.includes("--write");

const WORDS = "Hey, I'm giving everyone in the class an extension until Friday night for the final project. Hope that's helpful. Also, I know you all have the SCU course evaluations in your email, and if you can also take our departmental survey, I would appreciate it. Thanks.";
const UNTIL = Date.parse("2026-12-11T23:59:00-08:00");
const card = (link) => WORDS + "\n\n" + link;
const noticeId = (text, until) => String(until || 0) + ":" + text.trim().length + ":" +
  [...text.trim()].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7).toString(36);   // notice.js
const genId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const get = async (id) => {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${id}&select=data`, { headers: H });
  if (!r.ok) throw new Error(`read ${id}: ${r.status}`);
  const row = (await r.json())[0];
  if (!row) throw new Error("no row " + id);
  return row.data;
};
const put = async (id, data) => {
  const w = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${id}&select=id`, { method: "PATCH", headers: { ...H, Prefer: "return=representation" }, body: JSON.stringify({ data, updated_at: new Date().toISOString() }) });
  const out = await w.json();
  if (!w.ok || !out.length) throw new Error(`write ${id}: ${w.status} ${JSON.stringify(out)}`);
};

// ─── the cards, on the class rows ───
const CLASSES = [
  { row: "comm118-f26-v1", link: "https://scucomm.short.gy/0wq8w3" },
  { row: "comm3-f26-v1", sections: { "10:30": "https://scucomm.short.gy/rEWyu2", "8:00": "https://scucomm.short.gy/AlqOmX" } },
];
for (const c of CLASSES) {
  const plan = await get(c.row + "-plan");
  if (c.link) {
    const text = card(c.link);
    console.log(`${c.row}: class card until ${new Date(UNTIL).toString()}\n${text}\n`);
    if (write) { const fresh = await get(c.row); await put(c.row, { ...fresh, notice: { id: noticeId(text, UNTIL), text, until: UNTIL } }); console.log("  written"); }
    continue;
  }
  const students = plan.students || [];
  const labels = [...new Set(students.map(s => String(s.section || "").trim()))];
  const cards = Object.entries(c.sections).map(([section, link]) => {
    const to = students.filter(s => String(s.section || "").trim() === section).map(s => s.name);
    if (!to.length) throw new Error(`${c.row}: nobody in ${section}; sections on the roster are ${JSON.stringify(labels)}`);
    console.log(`${c.row}: card to the ${section}, ${to.length} students, ${link}`);
    return { text: card(link), until: UNTIL, to };
  });
  const none = students.filter(s => !Object.keys(c.sections).includes(String(s.section || "").trim())).map(s => s.name);
  console.log(`  ${students.length} on the roster, no card: ${JSON.stringify(none)}\n`);
  if (write) {
    const fresh = await get(c.row), now = Date.now();
    if ((fresh.noticeCards || []).some(x => !x.down && String(x.text || "").startsWith(WORDS))) throw new Error(c.row + ": this card is already standing");
    await put(c.row, { ...fresh, noticeCards: [...(fresh.noticeCards || []), ...cards.map(x => ({ id: genId(), ...x, at: now }))] });
    console.log("  written");
  }
}

// ─── the due date, on the plan rows ───
for (const id of ["comm3-f26-v1-plan", "comm118-f26-v1-plan"]) {
  const cur = await get(id);
  const was = cur.assignments.find(a => a.id === "final");
  if (!was) throw new Error("no final on " + id);
  const OLD = "Final project due Thursday, December 10, at 12 PM.", NEW = "Final project due Friday, December 11, at 11:59 PM.";
  const weeks = cur.schedule.filter(w => (w.items || []).some(i => i.asgId === "final"));
  const next = {
    assignments: cur.assignments.map(a => (a.id === "final" ? { ...a, due: "Dec 11", dueTime: "11:59 PM" } : a)),
    schedule: cur.schedule.map(w => !weeks.includes(w) ? w : { ...w, text: String(w.text || "").replace(OLD, NEW), items: w.items.map(i => (i.asgId === "final" ? { ...i, date: "Fri" } : i)) }),
  };
  console.log(id, "final:", was.due, was.dueTime, "-> Dec 11 11:59 PM");
  console.log("  week before:", JSON.stringify(weeks.map(w => [w.id, w.text, w.items.filter(i => i.asgId === "final")])));
  console.log("  week after: ", JSON.stringify(next.schedule.filter(w => (w.items || []).some(i => i.asgId === "final")).map(w => [w.id, w.text, w.items.filter(i => i.asgId === "final")])));
  console.log("  other mentions of Dec 10 / December 10 on this row:", (JSON.stringify(next).match(/.{50}(Dec 10|December 10).{50}/g) || []).length);
  if (write) { await put(id, { ...(await get(id)), ...next }); console.log("  written"); }
}
