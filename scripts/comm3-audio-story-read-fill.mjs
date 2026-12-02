// Give every audio story on the review page a sound check and a writing style
// note. The stories read in the last batch had neither.
//
// Andrew, 2026-12-01: "do the sound check and write style note for all of
// them. you are missing 11 or something like that."
//
// Both come from the TA proposal (comm3-audio-story-ta.json), which holds a
// style note and the measured levels for every story:
//   ai     the style note, copied where the read has none.
//   sound  the measured problems as sentences where the read has none, or one
//          line saying nothing measured was off. Then, for every story, what
//          classmates answered to the sound question.
// Nothing else in the read file changes. Safe to run again.
//
//   node scripts/comm3-audio-story-read-fill.mjs           prints
//   node scripts/comm3-audio-story-read-fill.mjs --write   uploads

import { readFileSync } from "node:fs";

const ROOT = new URL("../", import.meta.url);
const SUPABASE_URL = readFileSync(new URL("src/storage-shim.js", ROOT), "utf8").match(/SUPABASE_URL = "([^"]+)"/)[1];
const env = Object.fromEntries(readFileSync(new URL(".env.local", ROOT), "utf8").split("\n").filter(l => l.includes("=") && !l.startsWith("#"))
  .map(l => { const i = l.indexOf("="); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")]; }));
const key = env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: "Bearer " + key };
const at = (name) => `${SUPABASE_URL}/storage/v1/object/instructor/${name}`;
const get = async (name) => { const r = await fetch(at(name), { headers: H }); return r.ok ? r.json() : null; };

const READ = "comm3-audio-story-read.json";
const read = await get(READ), ta = await get("comm3-audio-story-ta.json");
if (!read || !read.students || !ta) { console.error("The read or the proposal is not in the bucket."); process.exit(1); }

// A measured note from the proposal as the sentence the page shows.
const sentence = (n) => {
  let m;
  if (n === "clips at the ceiling") return "The loudest moments sit at the ceiling, which can sound distorted.";
  if ((m = n.match(/^(loud|quiet), (\d+) dB (over|under) the class$/))) return `The whole story is ${m[1]}, about ${m[2]} dB ${m[3]} the class's usual level.`;
  if ((m = n.match(/^(outside clip|interview) (\d+) dB (louder|quieter) than narration$/))) return `${m[1] === "interview" ? "The interview" : "An outside clip"} is about ${m[2]} dB ${m[3]} than the narration.`;
  if ((m = n.match(/^music (\d+) dB over narration$/))) return `The music is about ${m[1]} dB over the narration.`;
  return null;
};
const isPeers = (t) => /^(Classmates:|Only \d+ classmate|No classmate)/.test(t);

let style = 0, sound = 0, peers = 0;
const odd = [];
for (const s of ta.students) {
  if (!s.letters) continue;
  const r = read.students[String(s.email || "").trim().toLowerCase()];
  if (!r) continue;
  if (!r.ai && s.read && s.read.style) { r.ai = s.read.style; style++; }
  if (!(r.sound || []).length) {
    const lines = (s.soundNotes || []).map(n => { const t = sentence(n); if (!t) odd.push(n); return t; }).filter(Boolean);
    r.sound = (lines.length ? lines : ["No measured problem with the levels."]).map(say => ({ say, at: "" }));
    sound++;
  }
  if (!r.sound.some(x => isPeers(x.say))) {
    const said = (s.why.sound || []).find(isPeers);
    if (said) { r.sound.push({ say: said.replace(/,? so this starts at B\.$/, "."), at: "" }); peers++; }
  }
}
console.log(`Style note added for ${style}. Sound check written for ${sound}. Classmates' answers added for ${peers}.`);
if (odd.length) console.log("Measured notes with no sentence: " + [...new Set(odd)].join("; "));
const all = Object.values(read.students);
console.log(`Now: ${all.filter(r => r.ai).length} of ${all.length} have a style note, ${all.filter(r => (r.sound || []).length).length} have a sound check.`);

if (!process.argv.includes("--write")) { console.log("Nothing uploaded. Say --write to upload."); process.exit(0); }
const out = await fetch(at(READ), { method: "POST", headers: { ...H, "Content-Type": "application/json", "x-upsert": "true" }, body: JSON.stringify(read) });
console.log(out.ok ? "Uploaded " + READ + "." : "Upload failed: " + out.status + " " + (await out.text()));
