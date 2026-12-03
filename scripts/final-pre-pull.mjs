// Pull one class's final project pre-production to disk, for Claude's read.
// Reads only; writes nothing to the store.
//
// Andrew, 2026-12-03: "it's their final project pre-production ... it will be
// less on audio, and more on their answers to questions", and, on what he
// wants beside each team for his eyes only: "i do want to see their grades on
// previous assignments."
//
// Writes ~/Projects/final-pre-grading/<class>/data.json: one row a project
// (the makers, when it was submitted, the topic, headline, summary, every
// answer, every page's name and plan, any source already entered, and each
// maker's released grades so far), then who on the roster is in no project.
// Names stay out of this repo: the file is outside it.
//
//   node scripts/final-pre-pull.mjs comm3
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from "node:fs";
import { homedir } from "node:os";
import { asksOf, PART_SAY, ALL_TOPICS, outlineDone } from "../src/engine/exhibit/model.js";

const ROOT = new URL("../", import.meta.url);
const SUPABASE_URL = readFileSync(new URL("src/storage-shim.js", ROOT), "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(new URL(".env.local", ROOT), "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
  .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!key) { console.error("No SUPABASE_SERVICE_ROLE_KEY in .env.local."); process.exit(1); }
const H = { apikey: key, Authorization: "Bearer " + key };
const cls = process.argv[2] || "";
const ID = { comm3: "comm3-f26-v1", comm118: "comm118-f26-v1" }[cls];
if (!ID) { console.error("Which class? comm3 or comm118."); process.exit(1); }
const OUT = homedir() + "/Projects/final-pre-grading/" + cls;
mkdirSync(OUT, { recursive: true });
const lower = (s) => String(s || "").trim().toLowerCase();
const file = async (name) => { const r = await fetch(`${SUPABASE_URL}/storage/v1/object/instructor/${name}`, { headers: H, cache: "no-store" }); return r.ok ? await r.json().catch(() => null) : null; };
const row = async (id) => { const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${id}&select=data`, { headers: H }); if (!r.ok) throw new Error(`read ${id}: ${r.status}`); return (await r.json())[0]?.data || {}; };

const plan = await row(ID + "-plan"), klass = await row(ID);
const roster = (plan.students || []).filter(s => s && s.email).map(s => ({ name: s.name || "", email: lower(s.email), section: String(s.section || "").trim() }));
const nameOf = new Map(roster.map(s => [s.email, s.name]));
const log = klass.assignmentLog || {};
// A student's released grades so far, in the plan's order.
const gradesOf = (name) => (plan.assignments || []).map(a => {
  const g = (log[a.id]?.[name] || []).filter(e => e.type === "grade").pop();
  return g ? { id: a.id, title: a.title, letter: g.letter || "", score: g.score ?? null } : null;
}).filter(Boolean);

const list = await fetch(`${SUPABASE_URL}/storage/v1/object/list/instructor`, { method: "POST", headers: { ...H, "Content-Type": "application/json" }, body: JSON.stringify({ prefix: `exhibits/${cls}/`, limit: 1000 }) });
const ids = (list.ok ? await list.json() : []).map(x => x.name).filter(n => /^[a-f0-9]{10}\.json$/.test(n)).map(n => n.slice(0, 10));
const state = (await file(`exhibits/${cls}/_state.json`)) || {};
const docs = (await Promise.all(ids.map(id => file(`exhibits/${cls}/${id}.json`)))).filter(d => d && d.id && !d.staff);

const asks = asksOf(cls);
const projects = docs.map(d => ({
  id: d.id, makers: d.makers || [], names: (d.makers || []).map(m => nameOf.get(lower(m)) || m),
  sections: (d.makers || []).map(m => (roster.find(s => s.email === lower(m)) || {}).section || ""),
  handed: d.handed || 0, handedFirst: d.handedFirst || 0, updated: d.updated || 0, done: outlineDone(d), approved: state.outlines?.[d.id] === true,
  way: d.way || "", topic: d.topic || null, headline: d.headline || "", summary: d.summary || "",
  answers: asks.map(([k, say]) => ({ k, say, text: String(d["q_" + k] || "").trim() })),
  ...(ALL_TOPICS.includes(cls) ? { part: { say: PART_SAY, text: String(d.part || "").trim() } } : {}),
  pages: (d.pages || []).filter(p => p && !p.gone).map(p => ({ name: String(p.name || "").trim(), plan: String(p.plan || "").trim(), blocks: (p.blocks || []).filter(b => b && !b.gone).length })),
  sources: (d.sources || []).filter(s => s && !s.gone).map(s => ({ kind: s.kind || "", cite: String(s.cite || s.title || "").trim(), url: s.url || "", note: String(s.note || "").trim() })),
  film: d.way === "film" ? { url: d.film?.url || "", audio: d.film?.audio || "", audioName: d.film?.audioName || "", text: String(d.film?.text || "") } : undefined,
  grades: Object.fromEntries((d.makers || []).map(m => [lower(m), gradesOf(nameOf.get(lower(m)) || "")])),
})).sort((a, b) => (a.handed || Infinity) - (b.handed || Infinity));

const inOne = new Set(projects.flatMap(p => p.makers.map(lower)));
const out = { cls, at: new Date().toISOString(), asks, projects, noProject: roster.filter(s => !inOne.has(s.email)).map(s => ({ name: s.name, email: s.email, section: s.section })) };
const path = OUT + "/data.json";
if (existsSync(path)) copyFileSync(path, OUT + "/data-before.json");
writeFileSync(path, JSON.stringify(out, null, 1));
const sub = projects.filter(p => p.handed);
console.log(`${cls}: ${projects.length} projects, ${sub.length} submitted (${sub.filter(p => p.done).length} of them complete), ${projects.filter(p => p.approved).length} already approved, ${out.noProject.length} on the roster in no project.`);
console.log("Wrote " + path);
