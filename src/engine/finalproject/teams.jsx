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
import { AREAS_118, areaOf } from "./areas118.js";

// Andrew, 2026-11-30: "i need like a page to show my comm 118 class. here are
// the teams for the final project, here are the topics people are interested
// in", then "also need a turkey bowl summary, who won". So COMM 118's page has
// three views, chosen by a pill and kept in the address as ?all&v=topics or
// v=turkey. Topics is everything on the sheets ("everything"), by area
// ("area"), opening on one chart with the topics behind each bar. A solid top
// edge is a topic he approved, a dashed one is a topic he has not marked.
const VIEWS = { comm118: [["teams", "Teams"], ["topics", "Topics"], ["turkey", "Turkey Bowl"]] };
// The sheet's own sentence above the topic boxes (sheet.jsx, topicHint).
const TOPIC_SAY = "Your topic will be a question at the intersection of communication and sport.";
const HUE = { "Identity and nation": "#a78bfa", "Gender": "#f472b6", "Politics and power": "#fbbf24", "Media and fans": "#38bdf8", "Teams": "#34d399" };
const viewNow = () => { try { return new URLSearchParams(window.location.search).get("v") || "teams"; } catch { return "teams"; } };
const keepView = (v) => { try { const u = new URL(window.location.href); if (v === "teams") u.searchParams.delete("v"); else u.searchParams.set("v", v); window.history.replaceState(null, "", u.pathname + u.search.replace(/all=(&|$)/, "all$1")); } catch { /* the view still changes */ } };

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

function Bars({ rows, picked, onPick }) {
  const max = Math.max(1, ...rows.map(r => r.n));
  return (
    <div className="ft-bars">
      {rows.map((r, i) => {
        const inside = <><span className="ft-bname">{r.name}</span><span className="ft-btrack"><span className="ft-bfill" style={{ width: (r.n / max) * 100 + "%", animationDelay: i * 50 + "ms" }} /><b>{r.shownN || r.n}</b></span></>;
        const cls = "ft-bar" + (picked && picked !== r.key ? " ft-dim" : "") + (picked === r.key ? " ft-on" : "");
        return onPick
          ? <button key={r.key} type="button" className={cls} style={{ "--c": r.hue }} aria-pressed={picked === r.key} onClick={() => onPick(picked === r.key ? "" : r.key)}>{inside}</button>
          : <div key={r.key} className={cls} style={{ "--c": r.hue }}>{r.p ? <Disc p={r.p} size={36} /> : null}{inside}</div>;
      })}
    </div>
  );
}

function TopicsView({ got, people, staff }) {
  const [area, setArea] = useState("");
  const [likes, setLikes] = useState(false);
  const rows = Object.entries(got.all || {}).flatMap(([id, list]) => { const p = people.get(id); return p ? list.map(t => ({ ...t, p, area: areaOf(t.topic) })) : []; });
  const loose = staff && rows.some(r => !r.area);
  const chart = [...AREAS_118, ...(loose ? [""] : [])].map(a => ({ key: a || "none", name: a || "Not sorted", hue: HUE[a] || "#8793bd", n: rows.filter(r => r.area === a).length }));
  const pick = area === "none" ? "" : area;
  const shown = rows.filter(r => area && r.area === pick).sort((x, y) => x.p.shown.localeCompare(y.p.shown));
  const liked = Object.entries(got.liked || {}).filter(([id]) => people.has(id)).flatMap(([, list]) => list);
  const examples = M.EXAMPLES_118.filter(g => !area || g.area === area).flatMap(g => g.topics.map(t => ({ key: t.say, name: t.say, hue: HUE[g.area], n: liked.filter(x => x === t.say).length }))).sort((x, y) => y.n - x.n);
  return (
    <>
      <Bars rows={chart} picked={area} onPick={setArea} />
      <div className="ft-tabs"><button type="button" className={"ft-tab" + (likes ? " ft-set" : "")} aria-pressed={likes} onClick={() => setLikes(x => !x)}>{M.LIKED_SAY}</button></div>
      {likes ? (
        <section key={"l" + area}>
          <p className="ft-ask">{M.LIKED_SAY}</p>
          <Bars rows={examples.map(e => ({ ...e, shownN: String(e.n) }))} />
        </section>
      ) : shown.length ? (
        <section key={"t" + area}>
          <div className="ft-grid ft-wide">
            {shown.map((r, i) => (
              <div key={r.p.id + r.slot} className={"ft-card ft-tcard" + (r.ok ? " ft-ok" : "")} style={{ "--c": HUE[r.area] || "#8793bd", animationDelay: i * 25 + "ms" }}>
                <p className="ft-ttext">{r.topic}</p>
                <span className="ft-by"><Disc p={r.p} size={36} />{r.p.shown}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

// The game's one leaderboard (api/turkey-bowl.js, action "board"), which
// anyone can read: first name and last initial, the class tag and the score.
function TurkeyView({ people }) {
  const [rows, setRows] = useState(null);
  useEffect(() => {
    let alive = true;
    fetch("/api/turkey-bowl", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "board" }) })
      .then(r => r.json()).then(out => { if (alive) setRows(out?.ok ? out.rows : []); }).catch(() => { if (alive) setRows([]); });
    return () => { alive = false; };
  }, []);
  if (!rows) return <p className="ft-say">Loading.</p>;
  if (!rows.length) return null;
  // A face for a class row, when exactly one student goes by that first name and last initial.
  const short = (n) => { const w = String(n || "").trim().split(/\s+/); return w.length > 1 ? w[0] + " " + w[w.length - 1][0] + "." : w[0]; };
  const faceOf = (row) => { const hits = row.tag ? [...people.values()].filter(p => lower(short(p.shown)) === lower(row.name)) : []; return hits.length === 1 ? { ...hits[0], shown: row.name } : { name: row.name, shown: row.name, photo: "" }; };
  const medal = ["#fbbf24", "#cbd5e1", "#e0915a"];
  const list = rows.map((r, i) => ({ key: r.name + i, name: r.name, n: r.score, shownN: r.score.toLocaleString("en-US"), hue: medal[i] || (r.tag ? "#34d399" : "#8793bd"), p: faceOf(r) }));
  const first = list[0];
  return (
    <>
      <div className="ft-win" style={{ "--c": first.hue }}><Disc p={first.p} size={150} /><div><p className="ft-wname">{first.name}</p><p className="ft-wscore">{first.shownN}</p></div></div>
      <Bars rows={list} />
    </>
  );
}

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
  const views = VIEWS[config.id] || [];
  const [view, setView] = useState(() => (views.some(([k]) => k === viewNow()) ? viewNow() : "teams"));
  const go = (v) => { setView(v); keepView(v); };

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

  const shell = (inside) => <div className="ft"><style>{CSS}</style><div className="ft-in">{views.length ? <div className="ft-tabs ft-views" role="tablist">{views.map(([k, say]) => <button key={k} type="button" role="tab" aria-selected={k === view} className={"ft-tab" + (k === view ? " ft-set" : "")} onClick={() => go(k)}>{say}</button>)}</div> : null}<div className="ft-top">{view === "topics" ? <h1 className="ft-q">{TOPIC_SAY}</h1> : <h1>{view === "turkey" ? "Turkey Bowl" : "Who is working together"}</h1>}{view === "teams" ? <a className="ft-go" href={"/" + config.id + "/worksheets/" + M.FINAL_PROJECT_KEY}>Final pre-production document</a> : null}</div>{inside}</div></div>;
  if (error) return shell(<p className="ft-say">{error}</p>);
  if (!got) return shell(<p className="ft-say">Loading.</p>);
  if (!got.released && !staff) return shell(<p className="ft-say">The teams are not released yet.</p>);

  const people = new Map(roster.filter(s => s.email && s.name && !isLurker(s.name)).map(s => [lower(s.email), { id: lower(s.email), name: s.name, shown: nameShown(data, s.name), photo: (photos || {})[s.name] || "", section: sectionOf(s) }]));
  if (view === "topics") return shell(<TopicsView got={got} people={people} staff={staff} />);
  if (view === "turkey") return shell(<TurkeyView people={people} />);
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
.ft-views .ft-tab{font-size:17px;min-height:46px;padding:0 24px}
.ft h1.ft-q{font-size:44px;line-height:1.12;max-width:22ch;text-wrap:balance}
.ft-ask{margin:0 0 18px;font-size:30px;font-weight:600;line-height:1.15}
.ft-bars{display:flex;flex-direction:column;gap:10px}
.ft-bar{--c:var(--pair);font:inherit;color:var(--ink);text-align:left;display:flex;align-items:center;gap:16px;width:100%;min-height:58px;padding:6px 14px;border-radius:16px;border:1px solid transparent;background:none;transition:opacity .2s,background .15s,border-color .15s,transform .12s}
button.ft-bar{cursor:pointer}
button.ft-bar:hover{background:var(--card);border-color:var(--line)}
button.ft-bar:active{transform:scale(.985)}
button.ft-bar:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.ft-bar.ft-on{background:var(--card);border-color:var(--c)}
.ft-bar.ft-dim{opacity:.35}
.ft-bname{flex:none;width:min(300px,38%);font-size:21px;font-weight:600;line-height:1.2;overflow-wrap:anywhere}
.ft-btrack{flex:1;min-width:0;display:flex;align-items:center;gap:12px}
.ft-bfill{display:block;height:30px;min-width:4px;border-radius:8px;background:var(--c);transform-origin:left center;animation:ft-grow .7s cubic-bezier(.2,.8,.2,1) both}
.ft-btrack b{flex:none;font-size:22px;font-weight:600;font-variant-numeric:tabular-nums}
.ft-wide{grid-template-columns:repeat(auto-fill,minmax(330px,1fr))}
.ft-tcard{--c:var(--pair);border-top:3px dashed var(--line);display:flex;flex-direction:column;justify-content:space-between;gap:16px}
.ft-tcard.ft-ok{border-top:3px solid var(--c)}
.ft-ttext{margin:0;font-size:21px;font-weight:500;line-height:1.3;overflow-wrap:anywhere}
.ft-by{display:inline-flex;align-items:center;gap:10px;font-size:16px;font-weight:500;color:var(--dim)}
.ft-win{--c:var(--solo);display:flex;align-items:center;gap:28px;flex-wrap:wrap;animation:ft-rise .5s cubic-bezier(.2,.8,.2,1) both}
.ft-win .ft-disc{box-shadow:0 0 0 4px var(--bg),0 0 0 8px var(--c),0 0 60px -6px var(--c);animation:ft-stamp .6s cubic-bezier(.2,1.5,.4,1) both}
.ft-wname{margin:0;font-size:64px;font-weight:600;letter-spacing:-.02em;line-height:1}
.ft-wscore{margin:8px 0 0;font-size:40px;font-weight:600;color:var(--c);font-variant-numeric:tabular-nums;line-height:1}
@keyframes ft-grow{from{transform:scaleX(0)}to{transform:none}}
@keyframes ft-stamp{from{opacity:0;transform:scale(1.5)}to{opacity:1;transform:none}}
@keyframes ft-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.ft-card,.ft-tab,.ft-duo .ft-disc,.ft-bar,.ft-bfill,.ft-win,.ft-win .ft-disc{animation:none;transition:none}.ft-card:hover,.ft-card:hover .ft-duo .ft-disc+.ft-disc{transform:none}}
@media (max-width:560px){.ft h1{font-size:27px}.ft h1.ft-q{font-size:28px}.ft-grid{grid-template-columns:1fr}.ft-bname{font-size:16px;width:42%}.ft-wname{font-size:40px}.ft-wscore{font-size:28px}.ft-ask{font-size:22px}}
`;
