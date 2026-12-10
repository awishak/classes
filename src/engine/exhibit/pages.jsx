// The pages around the builder: one project read at its own address, the
// class gallery, and the instructor's two pages.
//
// Andrew, 2026-11-23:
//   - "A gallery per class", at /<class>/exhibits, each card the cover,
//     headline, names and summary, grouped by topic area and shuffled inside
//     a group so nobody is always first. Nothing shows until he presses
//     Release.
//   - A private preview link opens a draft for anyone who holds the link, and
//     a reader there can leave a note on any block ("they can get reviews
//     anytime by sharing with friends and others in class"). The makers and
//     he read the notes.
//   - A film gets "a page in our design": the player, then headline, summary,
//     makers and sources.

import { Fragment, useEffect, useMemo, useState } from "react";
import Reader, { useExhibitFonts } from "./reader.jsx";
import { SAMPLE } from "./sample.js";
import Guide from "./guide.jsx";
import { exhibitHref, FINAL_DUE, OUTLINE_DUE, idOfSlug, asksOf } from "./model.js";
import { loadOne, loadGallery, loadCards, sendNote, setState, runTa } from "./client.js";
import { getSession } from "../session.js";
import { Shell, pickedStudent, pickStudent } from "../audiostory/control.jsx";
import ReviewFrame, { teamName, shortName, lateLevel, usePerformance } from "../ReviewFrame.jsx";
import { lateText } from "../lateness.js";
import { checksOf, okOf } from "./premodel.js";
import { Sec, Row, Btn, Chip } from "../portal/bits.jsx";
import { usePhotos } from "../photos.js";
import { Avatar } from "../Face.jsx";
import { PreRead, PreSummary } from "./prefeedback.jsx";

const NOTE_CSS = `
.xn{position:relative}
.xn .nb{position:absolute;right:8px;top:8px;z-index:5;font:600 15px 'Outfit',system-ui,sans-serif;background:#1c1917;color:#fff;border:0;border-radius:12px;min-height:40px;padding:0 14px;cursor:pointer;opacity:0;transition:opacity .12s}
.xn:hover .nb,.xn .nb:focus-visible,.xn.open .nb{opacity:1}
.xn .box{max-width:740px;margin:12px auto 0;background:#fff;color:#1c1917;border-radius:16px;box-shadow:0 0 0 1px #e3ded8,0 12px 30px rgba(28,25,23,.12);padding:16px;font:16px/1.4 'Outfit',system-ui,sans-serif}
.xn .box textarea,.xn .box input{width:100%;box-sizing:border-box;font:16px/1.4 'Outfit',system-ui,sans-serif;color:#1c1917;background:#fff;border:1.5px solid #e3ded8;border-radius:12px;padding:10px 13px;margin-bottom:8px}
.xn .box textarea:focus,.xn .box input:focus{outline:0;border-color:#1c1917}
.xn .box button{font:600 15px 'Outfit',system-ui,sans-serif;color:#fff;background:#1c1917;border:0;border-radius:12px;min-height:44px;padding:0 16px;cursor:pointer;margin-right:8px}
.xn .box button:disabled{opacity:.5;cursor:default}
.xn .box .q{background:#f6f4f1;color:#1c1917}
.xdraft{position:sticky;top:0;z-index:40;background:#fdf1e6;color:#7c3a05;font:600 15px 'Outfit',system-ui,sans-serif;padding:10px 20px;display:flex;gap:6px 18px;flex-wrap:wrap}
.xdraft a{color:inherit}
@media (hover:none){ .xn .nb{opacity:1} }
`;

function NoteOn({ b, classId, id, preview, children }) {
  const [open, setOpen] = useState(false), [text, setText] = useState(""), [state, setSt] = useState("");
  const [name, setName] = useState(() => { try { return localStorage.getItem("exhibit-note-name") || ""; } catch { return ""; } });
  const signedIn = !!getSession();
  const send = async () => {
    setSt("Sending");
    try { await sendNote(classId, { id, preview, block: b.id, text, name }); try { localStorage.setItem("exhibit-note-name", name); } catch { /* private mode */ } setText(""); setSt("Sent"); setTimeout(() => { setOpen(false); setSt(""); }, 900); }
    catch (e) { setSt(e.message); }
  };
  return <div className={"xn" + (open ? " open" : "")}>
    <button type="button" className="nb" onClick={() => setOpen(o => !o)}>Leave a note</button>
    {children}
    {open && <div className="box">
      {!signedIn && <input type="text" value={name} placeholder="Your name" aria-label="Your name" onChange={e => setName(e.target.value)} />}
      <textarea rows={3} value={text} aria-label="Your note" onChange={e => setText(e.target.value)} />
      <button type="button" onClick={send} disabled={!text.trim() || (!signedIn && !name.trim())}>Send the note</button><button type="button" className="q" onClick={() => setOpen(false)}>Close</button> {state}
    </div>}
  </div>;
}

/** One project at /<class>/exhibits/<slug>. With ?preview=<token> a draft opens and takes notes. */
export function ExhibitPage({ config, slug }) {
  useExhibitFonts();
  const preview = useMemo(() => new URLSearchParams(window.location.search).get("preview") || "", []);
  const [got, setGot] = useState(null), [err, setErr] = useState("");
  const guide = slug === "blocks";
  const sample = slug === "sample" || guide;
  useEffect(() => {
    if (sample) return;
    let on = true;
    loadOne(config.id, slug, preview).then(o => on && setGot(o)).catch(e => on && setErr(e.message));
    return () => { on = false; };
  }, [config.id, slug, preview, sample]);
  useEffect(() => { const d = sample ? SAMPLE : got?.doc; if (d?.headline) document.title = d.headline; }, [got, sample]);
  if (guide) return <Guide classId={config.id} accent={config.accent} />;
  if (sample) return <Reader doc={SAMPLE} />;
  if (err) return <p style={{ padding: 24, font: "17px system-ui" }}>{err}</p>;
  if (!got) return null;
  const doc = { ...got.doc, term: config.code };
  const notes = !got.released && got.can?.note;
  const id = idOfSlug(slug);
  return <>
    {!got.released && <div className="xdraft"><style>{NOTE_CSS}</style><span>Draft. Not public yet.</span>{notes && <span>Point at any block to leave a note for the makers.</span>}{got.can?.edit && <a href={`/${config.id}/worksheets/final-project`}>Back to building</a>}</div>}
    <Reader doc={doc} around={notes ? (b, node) => (node ? <NoteOn b={b} classId={config.id} id={id} preview={preview}>{node}</NoteOn> : null) : undefined} />
  </>;
}

// The gallery is a page of the class site, so the ground, the greys and the
// title are the class site's own. A card keeps the colours and the type its
// makers picked: that is what makes the wall read as many people's work.
const GAL_CSS = `
.xg{min-height:100vh;background:var(--surface-page,#fafaf9);color:var(--text-primary,#1c1917);font:17px/1.45 var(--font-body,'Outfit',-apple-system,BlinkMacSystemFont,sans-serif);padding:56px max(20px, env(safe-area-inset-right, 0px)) 96px max(20px, env(safe-area-inset-left, 0px));text-align:left}
.xg *{box-sizing:border-box}
.xg .in{max-width:1240px;margin:0 auto}
.xg h1{font:500 clamp(36px,5vw,56px)/1.05 'Lora',Georgia,serif;letter-spacing:-.01em;margin:0}
.xg .lede{margin:14px 0 0;font-size:20px;color:var(--text-secondary,#57534e)}
.xg section{display:grid;grid-template-columns:190px minmax(0,1fr);gap:16px 28px;align-items:start;margin-top:40px;padding-top:28px;border-top:1px solid var(--line-strong,#e3ded8)}
.xg section.solo{display:block;border-top:0;padding-top:0}
.xg h2{font:600 22px/1.15 'Lora',Georgia,serif;margin:0;position:sticky;top:20px;text-wrap:balance}
.xg .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px}
@media (max-width:860px){ .xg section{grid-template-columns:minmax(0,1fr)} .xg h2{position:static} }
.xg .card{display:flex;flex-direction:column;min-height:250px;border-radius:16px;overflow:hidden;text-decoration:none;position:relative;transition:transform .18s ease, box-shadow .18s ease}
.xg .card:hover{transform:translateY(-4px);box-shadow:0 18px 40px rgba(28,25,23,.18)}
.xg .card:focus-visible{outline:2px solid var(--text-primary,#1c1917);outline-offset:2px}
.xg .card .pic{aspect-ratio:3/2;background-size:cover;background-position:center}
.xg .card .tx{flex:1;padding:16px 16px 16px;display:flex;flex-direction:column;gap:8px}
.xg .card h3{margin:0;font-size:22px;line-height:1.08;text-wrap:balance}
.xg .card:not(:has(.pic)) h3{font-size:28px;margin-top:auto}
.xg .card p{margin:0;font-size:15px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.xg .card .by{margin-top:auto;padding-top:6px;font-size:14px;font-weight:600}
.xg .card:not(:has(.pic)) .by{margin-top:0}
.xg .card .way{position:absolute;left:10px;top:10px;font-size:13px;font-weight:600;background:#fff;color:#1c1917;border-radius:999px;padding:4px 10px}
.xg .card[data-pal="orange"]{background:#d9541e;color:#fff8ef}
.xg .card[data-pal="green"]{background:#1c7a41;color:#f6fff3}
.xg .card[data-pal="blue"]{background:#1560c8;color:#f4f9ff}
.xg .card[data-pal="red"]{background:#b01f2d;color:#fff5f2}
.xg .card[data-pal="violet"]{background:#5a3ed2;color:#f8f6ff}
.xg .card[data-type="news"] h3{font-family:"Newsreader",Georgia,serif;font-weight:600}
.xg .card[data-type="museum"] h3{font-family:"Archivo",sans-serif;font-weight:850;font-stretch:72%;text-transform:uppercase}
.xg .card[data-type="magazine"] h3{font-family:"Instrument Serif",Georgia,serif;font-style:italic;font-weight:400;font-size:27px}
@media (prefers-reduced-motion:reduce){ .xg .card{transition:none} }
`;
// The same order for one visit, a new one the next.
function shuffled(list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function Card({ c }) {
  const pic = c.cover?.url || "";
  return <a className="card" href={exhibitHref(c)} data-pal={c.pal} data-type={c.type}>
    {pic && <div className="pic" role="img" aria-label={c.cover.alt || ""} style={{ backgroundImage: `url("${String(pic).replace(/["\\\n]/g, "")}")` }} />}
    {c.way !== "exhibit" && <span className="way">{c.way === "film" ? "Film" : "Own page"}</span>}
    <div className="tx"><h3>{c.headline}</h3>{c.summary && <p>{c.summary}</p>}<div className="by">{(c.names || []).join(" and ")}</div></div>
  </a>;
}

/** The class gallery at /<class>/exhibits. */
export function GalleryPage({ config }) {
  useExhibitFonts();
  const [got, setGot] = useState(null);
  useEffect(() => { let on = true; loadGallery(config.id).then(o => on && setGot(o)).catch(() => on && setGot({ cards: [], released: false })); return () => { on = false; }; }, [config.id]);
  const groups = useMemo(() => {
    const by = new Map();
    for (const c of shuffled(got?.cards || [])) { const k = String(c.area || "").trim(); if (!by.has(k)) by.set(k, []); by.get(k).push(c); }
    return [...by.entries()].sort((a, b) => (a[0] === "" ? 1 : b[0] === "" ? -1 : a[0].localeCompare(b[0])));
  }, [got]);
  return <div className="xg"><style>{GAL_CSS}</style><div className="in">
    <h1>{config.code} final projects</h1>
    {groups.map(([area, cards]) => <section key={area} className={!area && groups.length === 1 ? "solo" : undefined}>{(area || groups.length > 1) && <h2>{area || "More"}</h2>}<div className="grid">{cards.map(c => <Card key={c.id} c={c} />)}</div></section>)}
  </div></div>;
}

// ─── the instructor's pages ───

const stamp = (t) => (t ? new Date(t).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "");
const WAY_SAY = { exhibit: "exhibit", film: "film", html: "own HTML" };
const wayOf = (c) => (c.way === "film" ? "Film" : c.way === "html" ? "Own HTML" : `Exhibit, ${(c.pages || []).length} ${(c.pages || []).length === 1 ? "page" : "pages"}`);

const STEP_CSS = `
.xst{display:grid;gap:14px;padding:16px 18px;border-radius:16px;background:var(--surface-card,#fff);border:1px solid var(--line-soft,#ddd)}
.xst-row{display:grid;grid-template-columns:170px 1fr;gap:12px;align-items:start}
.xst-name{font-size:16px;font-weight:700;color:var(--text-primary,#111);display:flex;align-items:center;gap:8px;min-height:44px}
.xst-n{font-size:15px;font-weight:700;min-width:28px;padding:2px 9px;border-radius:999px;text-align:center;background:var(--text-primary,#111);color:var(--surface-card,#fff)}
.xst-faces{display:flex;flex-wrap:wrap;gap:8px}
.xst-team{display:inline-flex;padding:3px;border:0;border-radius:999px;background:transparent}
button.xst-team{cursor:pointer}
button.xst-team:hover,.xst-team[aria-pressed="true"]{box-shadow:0 0 0 3px var(--text-primary,#111)}
.xst-team>*+*{margin-left:-12px}
@media (max-width:700px){.xst-row{grid-template-columns:1fr}}
`;

// ─── the final project, as the class builds it ───
//
// Andrew, 2026-12-06, of the pre-production review's Class summary: "need a
// page like this but for final project to stay updated on them. type, how
// much work, words, parts, links". One row a team in the same frame, at
// ?progress: what they are making, the builder's own checklist as a bar,
// the words, what is in the file, when they last saved, and the ways in.
// Every heading sorts. The page opens on the teams with the least done.
const PROG_CSS = `
.xpg-wrap{border-radius:16px;background:var(--surface-card,#fff);box-shadow:0 0 0 1px var(--line-soft,#ddd);overflow:hidden}
.xpg{width:100%;border-collapse:collapse;font-size:16px;line-height:1.3}
.xpg th,.xpg td{padding:0 16px;text-align:left;vertical-align:middle;color:var(--text-primary,#111)}
.xpg thead th{font-size:15px;font-weight:700;white-space:nowrap;padding:6px 8px;background:var(--surface-page,#f6f4f1);box-shadow:inset 0 -1px 0 var(--line-strong,#bbb)}
.xpg thead th:first-child{padding-left:50px}
.xpg thead button{font:inherit;color:inherit;background:transparent;border:0;border-radius:10px;min-height:44px;padding:0 8px;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.xpg thead button:hover{background:var(--surface-card,#fff)}
.xpg thead .xpg-all{float:right;font-weight:600}
.xpg tr.xpg-top{cursor:pointer}
.xpg tr.xpg-top td{height:64px;border-top:1px solid var(--line-soft,#ddd)}
.xpg tbody tr.xpg-top:first-child td{border-top:0}
.xpg tr.xpg-top:hover td,.xpg tr.xpg-top.on td{background:var(--surface-page,#f6f4f1)}
.xpg-team{display:flex;align-items:center;gap:12px;width:100%;min-height:44px;padding:0;border:0;background:transparent;font:inherit;font-weight:700;color:inherit;text-align:left;cursor:pointer}
.xpg-caret{flex:none;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:transform .15s}
.xpg-top.on .xpg-caret{transform:rotate(90deg)}
.xpg-faces{display:inline-flex;flex:none}
.xpg-faces>*+*{margin-left:-10px}
.xpg-num{display:flex;align-items:center;gap:12px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.xpg-num>b{min-width:52px;font-weight:700}
.xpg-bar{display:block;flex:none;width:96px;height:10px;border-radius:999px;background:var(--line-soft,#e3ded8);overflow:hidden}
.xpg-bar>span{display:block;height:100%;border-radius:999px;background:var(--text-primary,#111)}
.xpg-bar.low>span{background:var(--pt-late-ink,#8b2a1f)}
.xpg-bar.mid>span{background:var(--pt-due-ink,#7c3a05)}
.xpg-bar.all>span{background:var(--pt-done-ink,#166534)}
.xpg-bar.words>span{background:var(--xpg-accent,var(--text-primary,#111))}
.xpg-tags{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
.xpg-top .xpg-tags{flex-wrap:nowrap}
.xpg-tag{display:inline-block;font-size:13px;font-weight:700;line-height:1.2;padding:3px 8px;border-radius:8px;white-space:nowrap;background:var(--pt-done,#e3f1e7);color:var(--pt-done-ink,#1b6b3a)}
.xpg-tag.zero{background:var(--pt-late,#fbe7e4);color:var(--pt-late-ink,#8b2a1f)}
.xpg-tag.miss{background:var(--pt-due,#fdf1e6);color:var(--pt-due-ink,#7c3a05)}
.xpg-tag.stop{background:var(--pt-late-ink,#8b2a1f);color:var(--pt-late,#fbe7e4)}
.xpg-tag.new{background:var(--xpg-accent,var(--text-primary,#111));color:#fff}
.xpg-kind{display:inline-block;font-size:14px;font-weight:700;padding:4px 10px;border-radius:8px;white-space:nowrap;background:var(--pt-dr,#e3ecf7);color:var(--pt-dr-ink,#2c4f80)}
.xpg-kind.film{background:var(--pt-gc,#fbf0c9);color:var(--pt-gc-ink,#6d5200)}
.xpg-kind.html{background:var(--pt-ga,#dff2e4);color:var(--pt-ga-ink,#17603a)}
.xpg-more .xpg-tags{gap:6px}
.xpg-pills{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.xpg-pill{display:inline-block;font-size:15px;font-weight:600;padding:4px 11px;border-radius:999px;background:var(--surface-page,#f1eeea);box-shadow:inset 0 0 0 1px var(--line-soft,#ddd);color:var(--text-primary,#111);white-space:nowrap}
.xpg-pill.new{background:var(--text-primary,#111);color:var(--surface-card,#fff);box-shadow:none}
.xpg-top .xpg-pill{background:var(--surface-card,#fff)}
.xpg-top .xpg-pill.new{background:var(--text-primary,#111)}
.xpg-when{display:flex;align-items:center;gap:8px;white-space:nowrap;font-weight:600}
.xpg tr.xpg-sub td{padding:4px 16px 20px 50px;background:var(--surface-page,#f6f4f1)}
.xpg-more{display:grid;grid-template-columns:110px 1fr;gap:12px 16px;align-items:start}
.xpg-more dt{font-weight:700;min-height:26px;display:flex;align-items:center}
.xpg-more dd{margin:0}
.xpg-sub .xpg-pill{background:var(--surface-card,#fff)}
.xpg-sub .xpg-pill.new{background:var(--text-primary,#111)}
@media (max-width:900px){.xpg-bar{width:60px}.xpg th,.xpg td{padding:0 10px}.xpg-wrap{overflow-x:auto}}
`;
const PROG_COLS = [["team", "Team"], ["type", "Type"], ["work", "Work"], ["words", "Words"], ["parts", "Parts"], ["changed", "Last change"]];
const kindOf = (c) => (c.way === "film" ? "Film" : c.way === "html" ? "Own HTML" : "Exhibit");
const seenKey = (cls) => "exhibit-progress-seen-" + cls;

function ExhibitProgress({ config, cards, notStarted, photos, base, opened }) {
  const [sort, setSort] = useState({ col: "work", dir: 1 });
  // Andrew, 2026-12-06, of the first table, every pill in every row: "ugly need
  // to make a better table, maybe with clickable expanders". A row is one line;
  // a press opens what is still missing, the parts and the links under it.
  const [openIds, setOpenIds] = useState(() => new Set());
  const toggle = (id) => setOpenIds(o => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  // The teams that saved since he last opened this page get a mark. The last visit is kept in this browser.
  const [seen] = useState(() => { try { return Number(localStorage.getItem(seenKey(config.id))) || 0; } catch { return 0; } });
  useEffect(() => { try { localStorage.setItem(seenKey(config.id), String(Date.now())); } catch { /* a convenience */ } }, [config.id]);
  const rows = cards.map(c => { const list = c.list || [], ok = list.filter(l => l.ok).length, t = c.tally || {};
    return { c, t, list, ok, share: list.length ? ok / list.length : 0, words: (c.words || 0) + (t.filmWords || 0), name: (c.names || []).join(" and ") }; });
  const top = Math.max(1, ...rows.map(r => r.words));
  const by = { team: r => r.name.toLowerCase(), type: r => kindOf(r.c), work: r => r.share, words: r => r.words, parts: r => (r.t.blocks || 0) + (r.t.pics || 0) + (r.t.audio || 0) + (r.t.video || 0) + (r.t.sources || 0), changed: r => r.c.updated || 0 };
  const shown = [...rows].sort((a, b) => { const x = by[sort.col](a), y = by[sort.col](b); return (x < y ? -1 : x > y ? 1 : 0) * sort.dir || a.words - b.words || a.name.localeCompare(b.name); });
  const press = (col) => setSort(s => (s.col === col ? { col, dir: -s.dir } : { col, dir: col === "changed" ? -1 : 1 }));
  const allOpen = rows.length > 0 && rows.every(r => openIds.has(r.c.id));
  // Andrew, 2026-12-06: "use color. make smaller notications. for things like
  // pages, blocks sources etc." Each count is a small tag in the row, green
  // when something is there and red at zero.
  const partsOf = ({ c, t }) => (c.way === "film" ? [["Link", t.film?.link], ["Transcript", t.film?.text], ["Audio", t.film?.audio]]
    : c.way === "html" ? [["File", t.html]]
    : [[(t.pages || 0) + " Pages", t.pages], [(t.blocks || 0) + " Blocks", t.blocks], [(t.pics || 0) + " Pics", t.pics], [(t.audio || 0) + " Audio", t.audio], [(t.video || 0) + " Video", t.video]])
    .concat([[(t.sources || 0) + " Sources", t.sources]]);
  return <>
    <style>{PROG_CSS}</style>
    <div className="xpg-wrap" style={{ "--xpg-accent": config.accent }}><table className="xpg">
      <thead><tr>
        {PROG_COLS.map(([k, say], i) => <th key={k} scope="col" aria-sort={sort.col === k ? (sort.dir > 0 ? "ascending" : "descending") : "none"}>
          <button type="button" className="pt-focus" onClick={() => press(k)}>{say}<span aria-hidden="true">{sort.col === k ? (sort.dir > 0 ? "↑" : "↓") : "↕"}</span></button>
          {i === PROG_COLS.length - 1 && <button type="button" className="xpg-all pt-focus" onClick={() => setOpenIds(allOpen ? new Set() : new Set(rows.map(r => r.c.id)))}>{allOpen ? "Close all" : "Open all"}</button>}
        </th>)}
      </tr></thead>
      <tbody>
        {shown.map(r => { const { c, list, ok } = r, miss = list.filter(l => !l.ok), film = /^https?:\/\//i.test(c.film?.url || "") ? c.film.url : "", on = openIds.has(c.id), ready = !!opened?.[c.id];
          return <Fragment key={c.id}><tr className={"xpg-top" + (on ? " on" : "")} onClick={() => toggle(c.id)}>
            <td><button type="button" className="xpg-team pt-focus" aria-expanded={on} onClick={e => { e.stopPropagation(); toggle(c.id); }}>
              <svg className="xpg-caret" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4" /></svg>
              <span className="xpg-faces">{(c.names || []).map(n => <Avatar key={n} profile={{ avatar: (photos || {})[n] }} name={n} accent={config.accent} size={36} />)}</span><span>{r.name}</span></button></td>
            <td><span className={"xpg-kind" + (c.way === "film" ? " film" : c.way === "html" ? " html" : "")}>{kindOf(c)}</span></td>
            <td><span className="xpg-num"><span className={"xpg-bar " + (list.length && !miss.length ? "all" : r.share < 0.34 ? "low" : "mid")}><span style={{ width: Math.round(r.share * 100) + "%" }} /></span><b>{ok} of {list.length}</b></span></td>
            <td><span className="xpg-num"><span className="xpg-bar words"><span style={{ width: Math.round((r.words / top) * 100) + "%" }} /></span><b>{r.words.toLocaleString("en-US")}</b></span></td>
            <td><span className="xpg-tags">{partsOf(r).map(([say, has]) => <span className={"xpg-tag" + (has ? "" : " zero")} key={say}>{say}</span>)}</span></td>
            <td><span className="xpg-when">{stamp(c.updated)}{seen && (c.updated || 0) > seen ? <span className="xpg-tag new">Changed</span> : null}</span></td>
          </tr>
          {on && <tr className="xpg-sub"><td colSpan={PROG_COLS.length}><dl className="xpg-more">
            {(miss.length > 0 || !ready) && <><dt>Still missing</dt><dd><span className="xpg-tags">
              {!ready && <span className="xpg-tag stop">Pre-production not approved</span>}
              {miss.map(l => <span className="xpg-tag miss" key={l.id}>{l.say}{l.need > 1 ? ` (${l.have} of ${l.need})` : ""}</span>)}
            </span></dd></>}
            <dt>Links</dt><dd><span className="xpg-pills"><Chip href={`${exhibitHref(c)}?preview=${c.preview}`}>Read</Chip><Chip href={`${base}?s=${encodeURIComponent((c.makers || [])[0] || "")}`}>Their file</Chip>{film && <Chip href={film}>Film link</Chip>}<Chip href={`${base}?review&st=${c.id}`}>Pre-production</Chip></span></dd>
          </dl></td></tr>}
          </Fragment>; })}
      </tbody>
    </table></div>
    {notStarted.length > 0 && <><Sec name="Not started" />
      <div className="pt-row off"><div className="pt-main"><span className="pt-text">{notStarted.join(", ")}</span></div></div></>}
  </>;
}

/** Every project in the class: where each stands, the outline, the checklist, Release and reopen. */
export function ExhibitReview({ config, roster = [], pages = [] }) {
  const [got, setGot] = useState(null), [err, setErr] = useState(""), [showWho, setShowWho] = useState(false);
  // One team at a time, picked from the menu and kept in the address, the audio review's way.
  const [who, setWho] = useState(() => (typeof window !== "undefined" ? pickedStudent() : ""));
  const pick = (id) => { setWho(id); pickStudent(id); };
  // ?progress is the final project as the class builds it (ExhibitProgress), read again every minute while it is open.
  // It asks for the projects alone, without the TA feedback and the grades the review needs, so the page comes up sooner.
  const progress = useMemo(() => typeof window !== "undefined" && new URLSearchParams(window.location.search).has("progress"), []);
  const load = () => (progress ? loadCards(config.id) : loadGallery(config.id, true)).then(setGot).catch(e => setErr(e.message));
  useEffect(() => { load(); }, [config.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!progress) return undefined; const t = setInterval(load, 60000); return () => clearInterval(t); }, [config.id, progress]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [photos] = usePhotos(config.storageKey);
  const standing = usePerformance(config);
  // Andrew, 2026-12-03, evening: "rerun the review of all the ... projects that
  // have not been approved, but have been submitted ... can you add a button
  // for that on the page?" One team at a time, so a press never writes two
  // teams' feedback into the file at once. `ta` is the line under the button.
  const [ta, setTa] = useState(null);
  const runAll = async (list) => {
    const bad = [];
    for (let i = 0; i < list.length; i++) {
      setTa({ busy: true, say: `Writing TA feedback, ${i + 1} of ${list.length}: ${teamName(list[i].names)}. About a minute a team. Keep this page open.` });
      try { await runTa(config.id, list[i].id); } catch (e) { bad.push(teamName(list[i].names) + " (" + e.message + ")"); }
    }
    await load();
    const n = list.length - bad.length;
    setTa({ say: (n === 1 ? "TA feedback is written for 1 team." : `TA feedback is written for ${n} teams.`) + " Nothing was sent to them." + (bad.length ? " Not written: " + bad.join("; ") + "." : "") });
  };
  if (err) return <Shell config={config}><p className="pt-sub">{err}</p></Shell>;
  if (!got) return null;
  const reads = got.reads || {}, pre = got.pre || {};
  // Andrew, 2026-12-03, approves in batches, in "the order they submitted":
  // submitted and waiting on him first, oldest first, then the approved, then
  // everyone who has not submitted, by name.
  const rank = (c) => (got.outlines?.[c.id] ? 1 : c.handed ? 0 : 2);
  // Andrew, 2026-12-04: "scarlett and hannah are a team". Each had started a
  // project alone before pairing up, and the empty one showed her by herself.
  // A project nobody submitted, with no headline, whose students are all on a
  // submitted project, is that leftover: left off the review, deleted nowhere.
  const onSubmitted = new Set(got.cards.filter(c => !c.staff && c.handed).flatMap(c => c.makers || []));
  const leftover = (c) => !c.handed && !String(c.headline || "").trim() && (c.makers || []).length > 0 && (c.makers || []).every(m => onSubmitted.has(m));
  const cards = [...got.cards].filter(c => !c.staff && !leftover(c)).sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? (a.handed || 0) - (b.handed || 0) : String(a.names?.[0] || "").localeCompare(String(b.names?.[0] || ""))));
  const waitingOn = cards.filter(c => rank(c) === 0).length, approvedN = cards.filter(c => rank(c) === 1).length;
  const started = new Set(cards.flatMap(c => c.makers || []));
  const notStarted = roster.filter(s => s.email && !started.has(String(s.email).toLowerCase())).map(s => s.name);
  const release = (on) => setState(config.id, { released: on }).then(load).catch(e => setErr(e.message));
  const reopen = (c) => { const until = new Date(Date.now() + 24 * 3600 * 1000).toISOString(); setState(config.id, { unlock: { id: c.id, until: got.unlocks?.[c.id] ? "" : until } }).then(load).catch(e => setErr(e.message)); };
  const mark = (c) => setState(config.id, { outline: { id: c.id, ok: !got.outlines?.[c.id] } }).then(load).catch(e => setErr(e.message));
  const past = Date.now() > Date.parse(FINAL_DUE);
  const work = (c) => { const list = c.list || [], miss = list.filter(l => !l.ok); return <>
          {c.topic?.text && <span className="pt-text"><b>Topic.</b> {c.topic.text}</span>}
          {c.topic?.change && <span className="pt-text"><b>{c.topic.text ? "Modification." : "Topic, written in."}</b> {c.topic.change}</span>}
          {c.part && <span className="pt-text"><b>Their part.</b> {c.part}</span>}
          {/* A film's pre-production can be a link, a transcript or an audio file. Andrew, 2026-12-03, asked for a team's audio file to be used in the evaluation. */}
          {c.film?.url && <span className="pt-text"><b>Film link.</b> <a href={c.film.url} target="_blank" rel="noreferrer">{c.film.url}</a></span>}
          {c.film?.audio && <span className="pt-text"><b>Audio file.</b><audio controls preload="metadata" src={c.film.audio} style={{ display: "block", width: "100%", maxWidth: 560, marginTop: 6 }} /></span>}
          {c.film?.audio && reads[c.id]?.heard?.text && <span className="pt-text"><b>Audio file, transcribed.</b> {reads[c.id].heard.text}</span>}
          {c.film?.text && <span className="pt-text" style={{ whiteSpace: "pre-wrap" }}><b>Transcript or description.</b> {c.film.text}</span>}
          {asksOf(c.cls).filter(([k]) => c.asks?.["q_" + k]).map(([k, say]) => <span className="pt-text" key={k}><b>{say}</b> {c.asks["q_" + k]}</span>)}
          <span className="pt-text">Pre-production {c.outline ? "done" : "not done yet"}{(c.pages || []).some(p => p.name) ? ": " + (c.pages || []).filter(p => p.name).map(p => p.name + " (" + (p.blocks === 1 ? "1 block" : (p.blocks || 0) + " blocks") + ")").join(", ") : ""}. {c.handed ? "Submitted " + stamp(c.handed) + (c.handedFirst && c.handedFirst !== c.handed ? ", first submitted " + stamp(c.handedFirst) : "") + "." : "Not submitted."} {c.final ? "Final submitted " + stamp(c.final) + (c.finalFirst && c.finalFirst !== c.final ? ", first submitted " + stamp(c.finalFirst) : "") + "." : past ? "Final not submitted. The lock took the page as it stood." : "Final not submitted."}</span>
          <span className="pt-text">Checklist {list.length - miss.length} of {list.length}{miss.length ? ". Still missing: " + miss.map(l => l.say + (l.need > 1 ? ` (${l.have} of ${l.need})` : "")).join("; ") : ""}.</span>
          {(c.wayLog || []).map((w, i) => <span className="pt-text" key={i}><b>Changed kind.</b> From {WAY_SAY[w.from] || w.from} to {WAY_SAY[w.to] || w.to}, {stamp(w.at)}{w.by ? ", by " + w.by : ""}.{w.why ? " Their reason: " + w.why : ""}</span>)}
          {showWho && c.who && <span className="pt-text"><b>Who did what.</b> {c.who}</span>}
          {/* Andrew, 2026-12-02, asked whether he wants to read the makers' notes: "yes". Open notes in full, finished ones as a count. */}
          {(c.memos || []).filter(m => !m.done).map(m => <span className="pt-text" key={m.id}><b>Note{m.by ? " from " + m.by : ""}, {stamp(m.at)}.</b> {m.text}</span>)}
          {(c.memos || []).some(m => m.done) && <span className="pt-text">{(c.memos || []).filter(m => m.done).length === 1 ? "1 note is marked done." : (c.memos || []).filter(m => m.done).length + " notes are marked done."}</span>}
  </>; };
  const acts = (c) => <><Btn href={`${exhibitHref(c)}?preview=${c.preview}`}>Read</Btn><Chip href={`${base}?s=${encodeURIComponent((c.makers || [])[0] || "")}`}>Their file</Chip><Chip on={!!got.outlines?.[c.id]} onClick={() => mark(c)}>{got.outlines?.[c.id] ? "Pre-production complete, builder open" : "Mark pre-production complete"}</Chip>{past && <Chip on={!!got.unlocks?.[c.id]} onClick={() => reopen(c)}>{got.unlocks?.[c.id] ? "Reopened, close again" : "Reopen for a day"}</Chip>}</>;
  // What the frame's menu draws beside each team: nothing in, waiting on him,
  // sent back, graded, or graded Not quite; and how late the first submit was.
  const due = Date.parse(OUTLINE_DUE);
  const stateOf = (c) => (got.outlines?.[c.id] ? (pre[c.id]?.grade === "notquite" ? "bad" : "done") : !c.handed ? "none" : pre[c.id]?.sent && new Date(pre[c.id].sent).getTime() >= c.handed ? (pre[c.id]?.grade === "notquite" ? "bad" : "back") : "waiting");
  const people = cards.map(c => { const first = c.handedFirst || c.handed || 0, ms = first ? Math.max(0, first - due) : 0;
    return { id: c.id, name: teamName(c.names), first: (c.names || [])[0] || "", title: (c.names || []).join(" and "), state: stateOf(c), late: lateLevel(ms), lateText: lateText(ms), submitted: c.handed || 0, c }; });
  const chosen = people.find(m => m.id === who) || null;
  const base = `/${config.id}/worksheets/final-project`;
  const partsOf = (c) => { const read = reads[c.id];
    const sub = read ? [...checksOf(c.cls).filter(k => read.checks?.[k.k]).map(k => ({ id: "rf-ck-" + k.k, name: k.name, mark: okOf(read, pre[c.id], k.k) ? "ok" : "mid" })), { id: "rf-ck-sources", name: "Sources" }] : [];
    return [{ id: "rf-overview", name: "Overview" }, { id: "rf-summary", name: "Student summary" }, { id: "rf-ta", name: "TA feedback", sub }, { id: "rf-notes", name: "Your notes" }, { id: "rf-work", name: "Their work" }]; };
  const classes = ["comm3", "comm118"].includes(config.id) ? [["comm3", "COMM 3"], ["comm118", "COMM 118"]].map(([id, say]) => ({ say, href: `/${id}/worksheets/final-project?${progress ? "progress" : "review"}`, on: id === config.id })) : [];
  const menu = [...pages.map(l => (progress ? { ...l, on: false } : l)), { say: "Progress", href: base + "?progress", on: progress }];
  if (progress) return <ReviewFrame plain config={config} title="Final project" pages={menu} classes={classes} people={[]} value=""
    summary={<ExhibitProgress config={config} cards={cards} notStarted={notStarted} photos={photos} base={base} opened={got.outlines || {}} />} />;
  const summary = <>
    <style>{".aic .pt-meta,.aic .pt-sub,.aic .pt-quiet{font-size:16px;color:var(--text-primary)}"}</style>
    <div className="pt-stack">
      <p className="pt-sub">Pre-production due {stamp(OUTLINE_DUE)}. Locks {stamp(FINAL_DUE)}. {cards.length} started{notStarted.length ? `, ${notStarted.length} not started` : ""}. {got.released ? "Released to the gallery." : "Not released."}</p>
      <p className="pt-sub">{waitingOn === 1 ? "1 team is" : waitingOn + " teams are"} submitted and waiting on you, {approvedN} approved, {cards.length - waitingOn - approvedN} not submitted.</p>
    </div>
    <div className="pt-acts">
      {got.released ? <Btn kind="plain" onClick={() => release(false)}>Take back the release</Btn> : <Btn onClick={() => release(true)}>Release to the public gallery</Btn>}
      <Chip href={`/${config.id}/exhibits`}>The gallery</Chip><Chip href={`/${config.id}/exhibits/sample`}>The sample</Chip><Chip href={`/${config.id}/exhibits/blocks`}>What each block does</Chip><Chip href={base + "?control"}>How the builder works</Chip>
      <Chip on={showWho} onClick={() => setShowWho(x => !x)}>Who did what</Chip>
    </div>
    <div className="pt-acts">
      <Btn kind="plain" disabled={!waitingOn || !!ta?.busy} onClick={() => runAll(cards.filter(c => rank(c) === 0))}>{waitingOn === 1 ? "Write TA feedback for the 1 team waiting" : `Write TA feedback for the ${waitingOn} teams waiting`}</Btn>
      <span className="rf-said" role="status">{ta?.say || ""}</span>
    </div>
    {/* Andrew, 2026-12-03: "give me their avatars at eachs tep". Every face under the step its team is at; a press opens the team. */}
    <style>{STEP_CSS}</style>
    <div className="xst">
      {[["Waiting on you", 0], ["Approved", 1], ["Not submitted", 2]].map(([say, r]) => { const at = cards.filter(c => rank(c) === r); return at.length ? <div className="xst-row" key={say}>
        <span className="xst-name">{say}<span className="xst-n">{at.length}</span></span>
        <span className="xst-faces">{at.map(c => <button type="button" className="xst-team pt-focus" key={c.id} title={(c.names || []).join(" and ")} aria-label={(c.names || []).join(" and ")} onClick={() => pick(c.id)}>{(c.names || []).map(n => <Avatar key={n} profile={{ avatar: (photos || {})[n] }} name={n} accent={config.accent} size={44} />)}</button>)}</span>
      </div> : null; })}
      {notStarted.length > 0 && <div className="xst-row">
        <span className="xst-name">Not started<span className="xst-n">{notStarted.length}</span></span>
        <span className="xst-faces">{notStarted.map(n => <span className="xst-team" key={n} title={n}><Avatar profile={{ avatar: (photos || {})[n] }} name={n} accent={config.accent} size={44} /></span>)}</span>
      </div>}
    </div>
    <PreSummary cls={config.id} cards={cards} reads={reads} pre={pre} />
    <Sec name="Projects" />
    <div className="pt-stack">
      {cards.length === 0 && <div className="pt-row off"><div className="pt-main"><span className="pt-title say">Nobody has started a project yet.</span></div></div>}
      {cards.map(c => { const list = c.list || [], miss = list.filter(l => !l.ok), all = list.length > 0 && miss.length === 0;
        return <Row key={c.id} tint={all ? "done" : c.outline ? "" : "due"}>
          <span className="pt-title">{c.headline || "No headline yet"}</span>
          <span className="pt-meta">{(c.names || []).join(" and ")} · {wayOf(c)} · {(c.words || 0).toLocaleString("en-US")} words · Last change {stamp(c.updated)}</span>
          {work(c)}
          <span className="pt-acts">{acts(c)}</span>
        </Row>; })}
    </div>
    {notStarted.length > 0 && <><Sec name="Not started" />
      <div className="pt-row off"><div className="pt-main"><span className="pt-text">{notStarted.join(", ")}</span></div></div></>}
  </>;
  return (
    <ReviewFrame config={config} title="Final pre-production" pages={menu} classes={classes} people={people} others={notStarted.map(shortName)} value={who} onPick={pick} parts={chosen ? partsOf(chosen.c) : []} summary={summary}>
      {chosen ? <PreRead key={chosen.id} config={config} c={chosen.c} read={reads[chosen.id]} pre={pre[chosen.id]} photos={photos} approved={!!got.outlines?.[chosen.id]} onDone={load} standing={standing}>
        <span className="pt-acts">{acts(chosen.c)}</span>
        {work(chosen.c)}
        {(chosen.c.pages || []).filter(x => x.name || x.plan).map((x, i) => <span className="pt-text" key={i}><b>Page {i + 1}, {x.name || "no name"}.</b> {x.plan || ""}</span>)}
      </PreRead> : null}
    </ReviewFrame>
  );
}

const RULES = [
  // Andrew, 2026-12-09: a running list of changes on every tool, newest first.
  ["Updates", [
    "December 10. The builder has a Submit button at the top right. A press asks the student to confirm, in your words, and the same button then reads Unsubmit beside the time. Nothing locks on a submit. Each team's row on the review page says whether the final is submitted.",
  ]],
  ["What a project is", [
    "One of three things: an exhibit built on the page, a film linked from YouTube, Vimeo or Google Drive, or one .html file the student made.",
    "A film project can hold a link to the film, a transcript or long description written in a box, and an uploaded audio file. The student can do any and all of the three, and the builder says so. The checklist counts the film as there with any one of them, and asks for captions only when a film is linked. The project page shows the film, then the audio, then the words.",
    "Every project carries a headline, a summary of up to 50 words, sources, and a line on how AI was used.",
    "A pair shares one project. Who is a pair comes from the pairs on the preferences review. Everyone else works alone.",
    "A student gets no project until Release is pressed on the preferences review. Before that the builder's address shows one line saying the final project is not open yet. A practice class has no preferences and is always open.",
    "If two students are paired after one of them started, the pair's project begins as the fuller of their two files.",
  ]],
  ["Pre-production", [
    "A student can change between exhibit, film and own HTML on their own at any time before the lock. Once pre-production has been submitted, the builder asks for a reason first, and the server takes no change without one. Every change of kind is written on the project's review row with the time, who made the change and the reason. Pages, blocks, the film link and the HTML file all stay in the file through a change, and come back if the student changes again.",
    "The first step of the builder: the topic, the way of making, a headline, a summary, and for an exhibit each page named with what goes on the page.",
    "Pre-production lists every topic approved for the team, a pair's six at most. The team picks one and can write a modification under the list. A student with no approved topic gets the write-in box alone. In COMM 3 the list is every topic off the team's sheets, each marked Approved or Not approved yet, with who the student is working with above the list and one more question under the list, seen only by the makers and Dr. Ishak. Under the summary COMM 3 answers seven questions from the visual story and audio story pre-productions, whichever way the project is made, and pre-production is Done only with all of them answered.",
    "Under the summary COMM 118 answers five questions: what will make the project unique, what concepts it connects to from class, how the team defines those concepts, what new information would surprise people, and who is being interviewed, when and why. Pre-production is Done only with all five answered, whichever way the project is made.",
    "Submit pre-production is the button at the bottom of the step, in both classes. It can be pressed at any time, and the server writes the time. If pre-production is not Done, the builder first asks: \"Are you sure? You haven't completed everything. It's okay to submit now and fix later if you'd like to, but better to submit when completed.\" Submit now sends it, Keep working does not. The review row still says not done yet beside the submit time. A team can press it again after a change; the review page shows the latest time and the first one. It can be pressed after December 3, and the time shows that.",
    "A submit does three more things. The Final pre-production challenge reads as turned in for every maker on the team, so the challenge leaves their to-do list and counts on To Grade. The Final projects door on the instructor's home turns amber, says how many teams are submitted and waiting, and shows their faces until each is approved. And the review page lists every face under the step its team is at: Waiting on you, Approved, Not submitted, Not started.",
    "Until Mark pre-production complete is pressed for a team on the review page, pre-production is the only step that team sees. Pressing the chip again closes the other steps.",
    "Due Thursday, December 3, at 11:59 PM. The review page says Done once a topic picked or written in, a headline, a summary and a plan on every page are there.",
    "Nothing locks on December 3. Pre-production is the skeleton the student keeps building on, in the same file.",
  ]],
  ["The pre-production review", [
    "The review page is drawn in the review frame every review uses. The header holds a menu of the teams with Previous and Next, and one Sort button for Submitted, Status, Last name, First name and Ungraded only. Beside each team: a yellow dot when it is waiting on the instructor, an amber arrow when feedback went back without an approval, a green check when graded, a red X for Not quite, a gray name when nothing is submitted, and a clock when the first submit was late, orange up to a day and red past a day. The page opens on the first team waiting, in the order they submitted. Class summary is the first entry of the menu: a table with bars counts each check across the teams with TA feedback so far.",
    "A team's page has a drawer on the left that scrolls to each part. Overview: the students' pictures and names, when the work came in, where it stands, a health check for each student in words, and on the right the proposed grade with one line of why, Approve and Send feedback. Student summary: the team's headline and its summary as written, with the interesting phrases marked. TA feedback: the things to work on, then the checks as one table, anything flagged for the instructor alone, and what the team has changed since the feedback was written. Then the instructor's notes and the team's pre-production as written.",
    "Each check has a mark, the team's own words, and the reason for the mark. Works and Doesn't work change the mark. One sentence typed under a check shows on the team's card.",
    "COMM 3 is checked on its pages, the tie to social justice, the four parts of a frame (define the problem, diagnose the cause, make a moral judgment, suggest a remedy), the interview, and the student's own part. COMM 118 is checked on its pages, the concepts from class, three concepts named, the definitions, what makes the project unique, and the interview.",
    "Nothing on pre-production asks for a moral judgment. A team that made one gets a checkmark. A team that did not gets a reminder in place of a mark.",
    "Sources get one of three lines, picked on the review. An exhibit with fewer than four pages gets a reminder on its Pages tile.",
    "Things to work on starts as the TA's draft and is the instructor's to edit. The note is his alone.",
    "Write TA feedback for the teams waiting, on Class summary, writes the TA feedback now for every team that has submitted and is not approved, one team at a time, about a minute a team. A team's own page has Write the TA feedback again for that team alone. The feedback is written by the same rules as before and every quoted line is tested against the team's own words before it is saved. A press replaces the TA's earlier feedback for that team. It sends nothing to the team, and the instructor's notes, calls and his own edit of the things to work on are kept. A press cannot listen to an audio file or open a film link; the feedback says so when there is one.",
    "A team sees nothing until Send feedback or Approve is pressed. Send feedback shows the team its card and leaves the team on pre-production. Approve shows the card, opens the rest of the builder for that team, and writes and releases the grade for the Final pre-production document: Complete, Late but complete when the first submit came after the deadline, or Not quite when that is picked.",
    "If other cards on that grade board are sorted and not yet released, Approve puts the team's card on the board and releases nothing, and says so.",
    "The card sits at the top of the builder on every step, with a Hide button. The TA feedback written for the instructor and the reasons for the marks are never on the card.",
  ]],
  ["Saving and the deadline", [
    "Submit is a button at the top right of the builder, in both classes, once the rest of the builder is open for a team. A press asks: \"Are you sure? You can always unsubmit, but whatever is on this page at the deadline will be your submission.\" Submit sends it, Keep working does not. The server writes the time and one submit covers both partners. Nothing locks: the team can keep building, and the lock takes the page as it stands. After a submit the button reads Unsubmit, beside the time, and one press takes the submit back. A submit marks the Final challenge as turned in for every maker, so it leaves their to-do list and counts on To Grade; Unsubmit puts it back. The review page says Final submitted with the time, or Final not submitted. A team that never presses Submit has still turned in what is on the page at the lock.",
    "The final itself has no hand-in button. The builder saves about a second after each change.",
    "When two partners edit at once, each save is merged with the other: the newer copy of each block, page and source wins, and a deleted thing stays deleted.",
    "At 11:59 PM on Friday, December 11, the server stops taking saves and uploads. What is there is the final.",
    "Reopen for a day, on the review page after the deadline, lets one project save again for 24 hours.",
  ]],
  ["The look", [
    "A student picks one of three type styles, one of five light palettes, and pages or one scroll. Nothing else about the design can be changed.",
    "An exhibit has up to six pages. Text takes bold, italic, source links, and a note on any words that opens when a reader presses them.",
    "Blocks are added from a list: dragged onto the page, or pressed. Since December 2 the list also holds a divider, a person card, a chart, a sortable table, guess first, flip cards, story cards, filter cards, expanders, views, a scroll story, a scored quiz and a poll. A gallery can show as a wall.",
    "A link inside a paragraph is always a source. A reader who clicks the words sees the citation, the student's note on why the source was used, and a link out.",
    "Photos come in four placements: column width, full width, two side by side, and beside the text below. Every image asks for a description and a credit.",
  ]],
  ["The checklist", [
    "COMM 3: a headline, a summary, the AI line, 5 sources with at least 2 academic, an audio clip, an interview, and images or video.",
    "COMM 118: a headline, a summary, the AI line, 5 academic and 5 popular press sources, 3 concepts, an audio clip, and 10 images, graphics, videos or interactive things.",
    "Toward the ten, every image counts, so a gallery of four is four. A video, a post or chart, a timeline, a map and a quiz count one each. So does each chart, table, guess first, set of cards, expanders, views, scroll story, scored quiz and poll once something is in the block. A divider, a person card and audio do not count.",
    "Every image needs a description and a credit, and every audio clip needs a transcript. A linked film needs captions.",
    "The checklist never blocks anything. It shows the student, and the review page, what is still missing.",
  ]],
  ["Sharing and release", [
    "The builder has a Notes drawer: notes the makers leave for each other, or for themselves. The notes are saved in the project's file and never reach the public page. The review page shows each project's open notes in full and says how many are marked done.",
    "Each project has a private preview link. Anyone holding the link can read the draft and leave a note on any block.",
    "A reader who is signed in is named from the roster. Anyone else types a name. Only the makers and the instructor see the notes.",
    "Nothing appears in the class gallery until Release is pressed on the review page. Take back the release hides every project again.",
    "The gallery shows the cover, headline, names and summary, grouped by the topic area the student typed and shuffled inside each group on every visit.",
    "Full names show on the public page. Who did what is private and stays hidden on the review page until Show who did what is pressed.",
  ]],
  ["Where things are kept", [
    "Each project is one file in the private instructor bucket, read and written only by the server.",
    "Images, audio and HTML files go to the public notes bucket under exhibits. A photo is shrunk in the browser before upload. The cap is 50 MB a file.",
    "A student's HTML file runs inside a sandboxed frame with no access to the site's sign-in.",
    "A poll keeps a count for each answer, in one file beside the project. No names and no addresses are kept, and a browser remembers the reader's pick. The makers can clear a poll's votes. Quiz and guess answers are not saved anywhere.",
  ]],
];
/** How every rule of the builder works, for the instructor. */
export function ExhibitControl({ config }) {
  const base = `/${config.id}/worksheets/final-project`;
  return <Shell config={config}>
    <h1 className="pt-h1">Final project, how the builder works</h1>
    <div className="pt-acts"><Chip href={base}>The builder</Chip><Chip href={base + "?review"}>Review</Chip><Chip href={`/${config.id}/exhibits/sample`}>The sample</Chip><Chip href={`/${config.id}/exhibits/blocks`}>What each block does</Chip><Chip href={`/${config.id}/exhibits`}>The gallery</Chip></div>
    {RULES.map(([head, lines]) => <section key={head} className="pt-stack"><Sec name={head} />
      <div className="pt-row"><div className="pt-main"><ul className="aic-list" style={{ fontSize: 17, display: "grid", gap: 8 }}>{lines.map(l => <li key={l}>{l}</li>)}</ul></div></div></section>)}
  </Shell>;
}
