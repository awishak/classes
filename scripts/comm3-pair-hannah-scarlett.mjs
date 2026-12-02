// COMM 3: pairs Hannah Hsu and Scarlett Mercer for the final project. Both
// were working individually in the released decisions. Scarlett asked on
// 2026-11-30; Andrew, 2026-12-02: "hannah and scarlett are working together.
// can you pair them up? comm 3 10:30 am class." Adds the pair to the decisions
// file the builder and the teams page read, and takes both off the solo list.
// A copy of the file as it was goes beside it first. The pair's project
// begins as the fuller of their two files (api/exhibit.js). Run twice, it
// writes nothing the second time.
//
//   node scripts/comm3-pair-hannah-scarlett.mjs           prints
//   node scripts/comm3-pair-hannah-scarlett.mjs --write   writes

import { readFileSync } from "node:fs";

const NAMES = ["Hannah Hsu", "Scarlett Mercer"], SECTION = "10:30", PLAN = "comm3-f26-v1-plan", OBJECT = "comm3-final-prefs.json", BUCKET = "instructor";
const ROOT = new URL("../", import.meta.url);
const SUPABASE_URL = readFileSync(new URL("src/storage-shim.js", ROOT), "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(new URL(".env.local", ROOT), "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
  .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const key = env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" };
const write = process.argv.includes("--write");
const lower = (x) => String(x || "").trim().toLowerCase();
const store = (object) => `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${object}`;
const put = async (object, value) => { const r = await fetch(store(object), { method: "POST", headers: { ...H, "x-upsert": "true", "cache-control": "no-store" }, body: JSON.stringify(value) }); if (!r.ok) throw new Error("write " + object + ": " + r.status + " " + await r.text()); };

const plan = (await (await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${PLAN}&select=data`, { headers: H })).json())[0]?.data;
const pair = NAMES.map(n => { const s = (plan?.students || []).find(x => x.name === n); if (!s?.email) throw new Error("not on the roster: " + n); if (String(s.section).trim() !== SECTION) throw new Error(n + " is in section " + s.section); return lower(s.email); }).sort();
const got = await fetch(store(OBJECT), { headers: H, cache: "no-store" });
if (!got.ok) throw new Error("read " + OBJECT + ": " + got.status);
const file = await got.json();
const pairs = Array.isArray(file.pairs) ? file.pairs : [];
const same = pairs.find(p => p.map(lower).sort().join() === pair.join());
const other = pairs.find(p => p.map(lower).some(e => pair.includes(e)) && p !== same);
console.log("released:", file.released, "| pairs now:", pairs.length, "| solo now:", (file.solo || []).length);
if (same) { console.log("Already a pair. Nothing to do."); process.exit(0); }
if (other) throw new Error("one of them is already in another pair");
const next = { ...file, pairs: [...pairs, pair], solo: (Array.isArray(file.solo) ? file.solo : []).filter(e => !pair.includes(lower(e))), at: new Date().toISOString() };
console.log("adds the pair " + NAMES.join(" + ") + "; pairs " + next.pairs.length + ", solo " + next.solo.length);
if (!write) { console.log("Nothing written. Say --write."); process.exit(0); }
const copy = OBJECT.replace(".json", "-before-pair-" + new Date().toISOString().replace(/[:.]/g, "-") + ".json");
await put(copy, file);
await put(OBJECT, next);
const back = await (await fetch(store(OBJECT), { headers: H, cache: "no-store" })).json();
console.log("copy at " + copy + "; reads back:", back.pairs.some(p => p.map(lower).sort().join() === pair.join()) ? "the pair is on file, " + back.pairs.length + " pairs" : "MISMATCH");
