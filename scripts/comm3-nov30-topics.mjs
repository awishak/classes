// COMM 3, Monday November 30: the day's plan becomes topics. Andrew, that
// morning: "Let's, um, today, talk with people about your topics. And let's
// write our topics on the board. So today is about topics."
// The day was "How do you edit video so the story comes through?" with an
// editing-day plan (Rodney King and Covington, then the practical half).
//
//   node scripts/comm3-nov30-topics.mjs --write
import { readFileSync } from "node:fs";
const ROOT = new URL("../", import.meta.url);
const SUPABASE_URL = readFileSync(new URL("src/storage-shim.js", ROOT), "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(new URL(".env.local", ROOT), "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
  .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const key = env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" };
const PLAN = "comm3-f26-v1-plan";
const cur = (await (await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${PLAN}&select=data`, { headers: H })).json())[0].data;
const day = cur.dayPlans["Nov 30"];
const item = day.slots["sec-plan"].items[0];
console.log("was: " + day.title + "\n     " + item.bodyOverride);
const nextDay = { ...day, title: "Today is about topics.", slots: { ...day.slots, "sec-plan": { ...day.slots["sec-plan"], items: [{ ...item, bodyOverride: "Talk with people about your topics. Write our topics on the board. Pre-production is open and due Thursday, December 3, at 11:59 PM." }, ...day.slots["sec-plan"].items.slice(1)] } } };
console.log("now: " + nextDay.title + "\n     " + nextDay.slots["sec-plan"].items[0].bodyOverride);
if (!process.argv.includes("--write")) { console.log("Nothing written. Add --write."); process.exit(0); }
const w = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${PLAN}&select=id`, { method: "PATCH", headers: { ...H, Prefer: "return=representation" }, body: JSON.stringify({ data: { ...cur, dayPlans: { ...cur.dayPlans, "Nov 30": nextDay } } }) });
const out = await w.json();
if (!w.ok || !out.length) throw new Error(`write: ${w.status} ${JSON.stringify(out)}`);
console.log("Written.");
