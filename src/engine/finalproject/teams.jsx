// Who is working together on the final project, the whole class on one page:
// /comm3/worksheets/final-prefs?all, and the same under /comm118.
//
// Andrew, 2026-11-30: "give me a page that shows me who is working together",
// then "where can i and students access it?" So it is the sheet's page every
// student can open (WorksheetPage's `all`), and his too. Pairs, then the
// students working individually, one section at a time, each with the topics
// he approved. The instructor also sees who is not placed yet; a student
// never does.
//
// The decisions stay in the private file. The page asks
// /api/final-project?teams=1, which answers the instructor always and a
// student only after the release, and only one on the class roster.
// It keeps the night palette of the review board (review.jsx).

import { useEffect, useState } from "react";
import { authHeaders } from "../session.js";
import { savedPin } from "../../InstructorGate.jsx";
import { isInstructorEmail } from "../../instructors.js";
import { useClassState } from "../store.js";
import { usePhotos } from "../photos.js";
import { nameShown } from "../roster.js";
import { sectionOf, sectionsOf, isLurker } from "../sections.js";
import { loadFont } from "../audiostory/bits.jsx";
import * as M from "./model.js";

export const teamsHref = (classId) => "/" + classId + "/worksheets/" + M.FINAL_PREFS_KEY + "?all";

const lower = (s) => String(s || "").trim().toLowerCase();
const hueOf = (name) => { let h = 0; for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const initials = (name) => String(name || "").trim().split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase();

function Disc({ p, size }) {
  const h = hueOf(p.name);
  return (
    <span className="ft-disc" style={{ width: size, height: size, fontSize: Math.round(size * 0.36), background: `linear-gradient(135deg, hsl(${h} 72% 58%), hsl(${(h + 48) % 360} 68% 38%))` }}>
      {p.photo ? <img src={p.photo} alt="" /> : initials(p.shown)}
    </span>
  );
}
const Topics = ({ list }) => (list.length ? <div className="ft-topics">{list.map((t, i) => <p key={i} className="ft-topic">{t}</p>)}</div> : null);

export default function FinalTeams({ config, roster, viewer }) {
  const [data] = useClassState(config.storageKey);
  const [photos] = usePhotos(config.storageKey);
  const [got, setGot] = useState(null);
  const [error, setError] = useState("");
  const me = lower(viewer?.id);
  const staff = isInstructorEmail(me) || !!savedPin();
  const sections = sectionsOf(config);
  const mine = roster.find(s => lower(s.email) === me) || null;
  const [section, setSection] = useState((mine && sectionOf(mine)) || sections[0] || "");

  useEffect(() => { loadFont(); }, []);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const pin = savedPin();
        const r = await fetch("/api/final-project?class=" + encodeURIComponent(config.id) + "&teams=1" + (pin ? "&pin=" + encodeURIComponent(pin) : ""), { headers: await authHeaders() });
        const out = await r.json().catch(() => null);
        if (!alive) return;
        if (!r.ok || !out?.ok) setError(out?.error || "The teams could not be read.");
        else setGot(out);
      } catch { if (alive) setError("The teams could not be read."); }
    })();
    return () => { alive = false; };
  }, [config.id]);

  const shell = (inside) => <div className="ft"><style>{CSS}</style><div className="ft-in"><div className="ft-top"><h1>Who is working together</h1><a className="ft-go" href={"/" + config.id + "/worksheets/" + M.FINAL_PROJECT_KEY}>Final pre-production document</a></div>{inside}</div></div>;
  if (error) return shell(<p className="ft-say">{error}</p>);
  if (!got) return shell(<p className="ft-say">Loading.</p>);
  if (!got.released && !staff) return shell(<p className="ft-say">The teams are not released yet.</p>);

  const people = new Map(roster.filter(s => s.email && s.name && !isLurker(s.name)).map(s => [lower(s.email), { id: lower(s.email), name: s.name, shown: nameShown(data, s.name), photo: (photos || {})[s.name] || "", section: sectionOf(s) }]));
  const inSection = (p) => !sections.length || sections.length < 2 || p.section === section;
  const topicsOf = (ids) => [...new Set(ids.flatMap(id => got.topics[id] || []))];
  const pairs = got.pairs.map(p => p.map(id => people.get(id))).filter(p => p[0] && p[1] && inSection(p[0])).sort((x, y) => x[0].shown.localeCompare(y[0].shown));
  const solo = got.solo.map(id => people.get(id)).filter(p => p && inSection(p)).sort((x, y) => x.shown.localeCompare(y.shown));
  const placed = new Set([...got.pairs.flat(), ...got.solo]);
  const open = staff ? [...people.values()].filter(p => !placed.has(p.id) && inSection(p)).sort((x, y) => x.shown.localeCompare(y.shown)) : [];

  return shell(
    <>
      {sections.length > 1 ? <div className="ft-tabs" role="tablist">{sections.map(s => <button key={s} type="button" role="tab" aria-selected={s === section} className={"ft-tab" + (s === section ? " ft-set" : "")} onClick={() => setSection(s)}>{s}</button>)}</div> : null}
      {pairs.length ? (
        <section key={"p" + section}>
          <h2>Pairs</h2>
          <div className="ft-grid">
            {pairs.map(([a, b], i) => (
              <div key={a.id} className="ft-card ft-pair" style={{ animationDelay: i * 35 + "ms" }}>
                <span className="ft-duo"><Disc p={a} size={84} /><Disc p={b} size={84} /></span>
                <p className="ft-names">{a.shown} <span>and</span> {b.shown}</p>
                <Topics list={topicsOf([a.id, b.id])} />
              </div>
            ))}
          </div>
        </section>
      ) : null}
      {solo.length ? (
        <section key={"s" + section}>
          <h2>Individual</h2>
          <div className="ft-grid">
            {solo.map((p, i) => (
              <div key={p.id} className="ft-card ft-solo" style={{ animationDelay: i * 35 + "ms" }}>
                <Disc p={p} size={64} />
                <div className="ft-main"><p className="ft-names">{p.shown}</p><Topics list={topicsOf([p.id])} /></div>
              </div>
            ))}
          </div>
        </section>
      ) : null}
      {open.length ? (
        <section key={"o" + section}>
          <h2>Not placed</h2>
          <div className="ft-row">{open.map(p => <span key={p.id} className="ft-chip"><Disc p={p} size={36} />{p.shown}</span>)}</div>
        </section>
      ) : null}
    </>
  );
}

// The night palette of the review board: one dark ground, round things are
// people, rounded rectangles are content, a solid edge is a decision made.
const CSS = `
.ft{--bg:#0a0f1f;--bg2:#141c3a;--card:#1a2346;--card2:#222d58;--line:#2c3866;--ink:#f5f7ff;--dim:#b4bee0;--mute:#8793bd;--pair:#34d399;--solo:#fbbf24;
  font-family:'Outfit',-apple-system,BlinkMacSystemFont,sans-serif;color:var(--ink);
  background:radial-gradient(1100px 720px at 28% 18%,var(--bg2) 0%,var(--bg) 62%);min-height:calc(100vh - 60px);padding:28px 20px 70px;box-sizing:border-box}
.ft *{box-sizing:border-box}
.ft-in{max-width:1240px;margin:0 auto;display:flex;flex-direction:column;gap:26px}
.ft h1{margin:0;font-size:34px;font-weight:600;letter-spacing:-.015em;line-height:1.1}
.ft h2{margin:0 0 14px;font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--mute)}
.ft-top{display:flex;flex-wrap:wrap;gap:14px 24px;align-items:center;justify-content:space-between}
.ft-go{font-size:16px;font-weight:600;min-height:44px;padding:0 22px;border-radius:999px;background:var(--pair);color:#052e1f;text-decoration:none;display:inline-flex;align-items:center;transition:transform .12s,filter .15s}
.ft-go:hover{filter:brightness(1.08)}.ft-go:active{transform:scale(.96)}.ft-go:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.ft-say{font-size:17px;color:var(--dim);margin:0}
.ft-tabs{display:flex;gap:6px;flex-wrap:wrap}
.ft-tab{font:inherit;font-size:15px;font-weight:600;min-height:40px;padding:0 18px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer;transition:transform .12s,background .15s,border-color .15s}
.ft-tab:hover{border-color:var(--dim)}
.ft-tab:active{transform:scale(.96)}
.ft-tab.ft-set{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.ft-tab:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.ft-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:14px}
.ft-card{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:20px;animation:ft-rise .45s cubic-bezier(.2,.8,.2,1) both;transition:transform .18s cubic-bezier(.2,.8,.2,1),border-color .15s,background .15s}
.ft-card:hover{transform:translateY(-3px);background:var(--card2)}
.ft-pair{border-top:3px solid var(--pair);display:flex;flex-direction:column;gap:14px}
.ft-solo{border-left:3px solid var(--solo);display:flex;gap:16px;align-items:center}
.ft-main{min-width:0;display:flex;flex-direction:column;gap:10px}
.ft-duo{display:flex}
.ft-duo .ft-disc{box-shadow:0 0 0 3px var(--card);transition:transform .18s cubic-bezier(.2,.8,.2,1)}
.ft-duo .ft-disc+.ft-disc{margin-left:-18px}
.ft-card:hover .ft-duo .ft-disc{box-shadow:0 0 0 3px var(--card2)}
.ft-card:hover .ft-duo .ft-disc+.ft-disc{transform:translateX(6px)}
.ft-disc{border-radius:50%;overflow:hidden;display:grid;place-items:center;font-weight:600;color:#fff;flex:none}
.ft-disc img{width:100%;height:100%;object-fit:cover;display:block}
.ft-names{margin:0;font-size:20px;font-weight:600;line-height:1.25;overflow-wrap:anywhere}
.ft-names span{color:var(--mute);font-weight:400}
.ft-solo .ft-names{font-size:18px}
.ft-topics{display:flex;flex-direction:column;gap:6px}
.ft-topic{margin:0;font-size:15px;line-height:1.35;color:var(--dim);background:rgba(255,255,255,.05);border-radius:10px;padding:8px 12px;overflow-wrap:anywhere}
.ft-row{display:flex;flex-wrap:wrap;gap:8px}
.ft-chip{display:inline-flex;align-items:center;gap:8px;font-size:15px;font-weight:500;color:var(--dim);border:1px dashed var(--line);border-radius:999px;padding:4px 14px 4px 4px}
.ft-chip .ft-disc{filter:grayscale(1) brightness(.75)}
@keyframes ft-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.ft-card,.ft-tab,.ft-duo .ft-disc{animation:none;transition:none}.ft-card:hover,.ft-card:hover .ft-duo .ft-disc+.ft-disc{transform:none}}
@media (max-width:560px){.ft h1{font-size:27px}.ft-grid{grid-template-columns:1fr}}
`;
