// Put COMM 3's work log back after the audio story release of 2026-12-01
// wrote `assignmentLog` onto the plan row. The plan row's copy, holding only
// the audio story, shadowed the class row's whole log in every open page, and
// the next save from a page wrote that one-challenge log over the class row.
//
// The log comes back from the class row's backup of that afternoon
// (comm3-f26-v1-bak-2026-12-02, taken 4:23 PM, before the release). The audio
// story keeps what the backup held for each student, then anything a student
// wrote since, then the released grade. `assignmentLog` comes off the plan row.
// Both rows are copied aside first.
//
//   node scripts/comm3-log-restore.mjs           prints
//   node scripts/comm3-log-restore.mjs --write   restores
import { readFileSync } from "node:fs";
const ROOT = new URL("../", import.meta.url);
const SUPABASE_URL = readFileSync(new URL("src/storage-shim.js", ROOT), "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(new URL(".env.local", ROOT), "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
  .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const key = env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" };
const get = async (id) => ((await (await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${id}&select=data`, { headers: H })).json())[0] || {}).data;
const put = async (id, data) => { const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=id`, { method: "POST", headers: { ...H, Prefer: "return=minimal,resolution=merge-duplicates" }, body: JSON.stringify({ id, data, updated_at: new Date().toISOString() }) }); if (!r.ok) throw new Error(`write ${id}: ${r.status} ${(await r.text()).slice(0, 200)}`); };

const ID = "comm3-f26-v1", PLAN = ID + "-plan", BAK = ID + "-bak-2026-12-02", AID = "audio";
const cls = await get(ID), plan = await get(PLAN), bak = await get(BAK);
if (!cls || !plan || !bak) throw new Error("a row is missing");
const count = (al) => Object.values(al || {}).reduce((n, a) => n + Object.values(a).reduce((m, l) => m + (l || []).length, 0), 0);
console.log(`class row now: ${Object.keys(cls.assignmentLog || {}).length} challenges, ${count(cls.assignmentLog)} entries`);
console.log(`plan row now:  ${Object.keys(plan.assignmentLog || {}).length} challenges, ${count(plan.assignmentLog)} entries`);
console.log(`backup:        ${Object.keys(bak.assignmentLog || {}).length} challenges, ${count(bak.assignmentLog)} entries`);

const log = { ...bak.assignmentLog };
// A challenge the class row holds now and the backup does not is kept.
Object.keys(cls.assignmentLog || {}).forEach(a => { if (!log[a]) log[a] = cls.assignmentLog[a]; });
const audio = { ...(bak.assignmentLog[AID] || {}) };
const names = new Set([...Object.keys(audio), ...Object.keys(cls.assignmentLog?.[AID] || {}), ...Object.keys(plan.assignmentLog?.[AID] || {})]);
let grades = 0, since = 0;
names.forEach(name => {
  const base = audio[name] || [], have = new Set(base.map(e => e.id));
  const now = [...(cls.assignmentLog?.[AID]?.[name] || []), ...(plan.assignmentLog?.[AID]?.[name] || [])];
  // What a student or he wrote since the backup, once each.
  const added = now.filter(e => !e.board && !have.has(e.id)).filter((e, i, all) => all.findIndex(x => x.id === e.id) === i);
  // The released grade: the newest one either row holds.
  const grade = now.filter(e => e.board).sort((a, b) => (b.ts || 0) - (a.ts || 0))[0];
  since += added.length; if (grade) grades++;
  audio[name] = [...base.filter(e => !e.board), ...added, ...(grade ? [grade] : [])].sort((a, b) => (a.ts || 0) - (b.ts || 0));
});
log[AID] = audio;
console.log(`restored log:  ${Object.keys(log).length} challenges, ${count(log)} entries; audio story: ${grades} released grades, ${since} entries written since the backup`);

if (!process.argv.includes("--write")) { console.log("Nothing written. Say --write."); process.exit(0); }
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
await put(`${ID}-before-log-restore-${stamp}`, cls);
await put(`${PLAN}-before-log-restore-${stamp}`, plan);
const { assignmentLog, ...planRest } = plan;
await put(PLAN, planRest);
await put(ID, { ...cls, assignmentLog: log });
console.log("Restored. Copies of both rows as they were are under -before-log-restore-" + stamp + ".");
