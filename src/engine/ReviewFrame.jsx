// The one frame every review of student work is drawn in. REVIEWS.md is the
// written template; this is the code behind it.
//
// Andrew, 2026-12-03: "any time we're going to review student work, it should
// be the same process for me reviewing it, the same look every time." So a
// review page hands this frame its students and its parts and draws nothing
// of the layout itself.
//
//   - The header: "a drop down with all the students' names, but also a
//     forward and next button," sorted by submitted, status, last name or
//     first name, with an ungraded filter. The class summary is "a separate
//     thing, class summary, at the very top" of the menu.
//   - A symbol beside every name: grayed out when nothing is submitted; a
//     yellow dot when it is waiting on him ("I'd like that to be clearer.
//     Like a yellow"); an amber arrow when feedback went back without an
//     approval; a green check when graded; a red X for F, Incomplete and Not
//     quite. Late work also gets a clock, "orange if it's up to a day late,
//     red if it's more than a day late."
//   - The drawer on the left: the parts of the assignment. A press "scrolls
//     to that part, and I want to scroll nicely."
//   - A team with no name is first name and last initial, by his pick.

import { useEffect, useMemo, useRef, useState } from "react";
import { Shell } from "./audiostory/control.jsx";
import { useClassData } from "./store.js";
import { useWithWorksheetSubmits } from "./worksheetSubmits.js";
import { assignmentsOf } from "./profileTask.js";
import { inDueOrder } from "./AssignmentCards.jsx";
import { standingReport } from "./portal/GradesGrid.jsx";
import { studentHref } from "./StudentPage.jsx";

/** The menu's own entry for the whole class, in the address as st=class. */
export const SUMMARY = "class";
export const DAY = 24 * 3600 * 1000;
/** 0 on time, 1 up to a day late, 2 more than a day. */
export const lateLevel = (ms) => (ms > DAY ? 2 : ms > 0 ? 1 : 0);

const parts = (name) => String(name || "").trim().split(/\s+/).filter(Boolean);
/** "Emma A." */
export const shortName = (name) => { const p = parts(name); return p.length > 1 ? p[0] + " " + p[p.length - 1][0] + "." : p[0] || ""; };
/** A team with no name of its own: "Emma A. and Cate S." */
export const teamName = (names) => (names || []).map(shortName).join(" and ") || "No name";
const lastOf = (name) => { const p = parts(name); return (p[p.length - 1] || "").toLowerCase(); };
const firstOf = (name) => (parts(name)[0] || "").toLowerCase();

const STATE_SAY = { none: "Not submitted", waiting: "Waiting on you", back: "Feedback sent, not approved", done: "Graded", bad: "Graded, not passing" };
const STATE_RANK = { waiting: 0, back: 1, done: 2, bad: 2, none: 3 };
export const SORTS = [["submitted", "Submitted"], ["status", "Status"], ["last", "Last name"], ["first", "First name"]];

/** The students in the order of one sort. Submitted is the order they came in, nothing submitted last. */
export function inOrder(people, sort) {
  const by = {
    submitted: (a, b) => (a.submitted ? 0 : 1) - (b.submitted ? 0 : 1) || (a.submitted || 0) - (b.submitted || 0) || a.name.localeCompare(b.name),
    status: (a, b) => STATE_RANK[a.state] - STATE_RANK[b.state] || (a.submitted || 0) - (b.submitted || 0) || a.name.localeCompare(b.name),
    last: (a, b) => lastOf(a.first).localeCompare(lastOf(b.first)) || a.name.localeCompare(b.name),
    first: (a, b) => firstOf(a.first).localeCompare(firstOf(b.first)) || a.name.localeCompare(b.name),
  }[sort] || (() => 0);
  return [...people].sort(by);
}

/** The symbol beside a name. */
export function Mark({ state }) {
  const say = STATE_SAY[state] || "";
  return (
    <span className={"rf-mark rf-" + state} role="img" aria-label={say} title={say}>
      {state === "done" ? <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>
        : state === "bad" ? <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
        : state === "back" ? <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 4L3 7.5 6.5 11M3.5 7.5H10a3 3 0 0 1 0 6H8" /></svg>
        : null}
    </span>
  );
}
/** The clock on late work. */
export function Clock({ level, text = "" }) {
  if (!level) return null;
  const say = text || (level === 2 ? "More than a day late" : "Late, within a day");
  return <span className={"rf-clock " + (level === 2 ? "rf-l2" : "rf-l1")} role="img" aria-label={say} title={say}><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" /><path d="M8 4.5V8l2.5 1.5" /></svg></span>;
}

/** Every student's standing in the class so far: { status, why, rows } with the status in his five words (All great to Should drop). Null until the class loads. */
export function usePerformance(config) {
  const [stored] = useClassData(config.storageKey);
  const data = useWithWorksheetSubmits(stored, config);
  const assignments = useMemo(() => (data ? inDueOrder(assignmentsOf(config, data)) : []), [config, data]);
  return (name) => { try { return data && assignments.length ? standingReport(config, data, assignments, name) : null; } catch { return null; } };
}
export const PERF_TONE = { great: "ok", good: "ok", fine: "mid", worried: "low", drop: "low" };
const CELL_TONE = { great: "ok", good: "ok", ok: "mid", bad: "low" };

/**
 * The health check chip (his name for it; it was "past performance" for an hour). Andrew, 2026-12-03: "that chip should be
 * clickable with a popup with their grade report." A press opens the status,
 * the reason for it, and every assignment with its grade.
 */
export function Standing({ config, name, report }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    const key = (e) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [open]);
  if (!report || !report.status) return <Pill>Nothing graded yet</Pill>;
  const tone = PERF_TONE[report.status.id];
  return (
    <>
      <button type="button" className={"rf-pill rf-press pt-focus rf-p-" + (tone === "ok" ? "ok" : tone === "mid" ? "mid" : "low")} aria-haspopup="dialog" onClick={() => setOpen(true)}>{report.status.label}</button>
      {open ? (
        <div className="rf-scrim" onMouseDown={e => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div className="rf-pop" role="dialog" aria-modal="true" aria-label={name + ", grade report"}>
            <div className="rf-pop-top">
              <h3 className="rf-h2">{name}</h3>
              <a className="rf-step rf-a" href={studentHref(config, name)} target="_blank" rel="noopener">Their page</a>
              <button type="button" className="rf-step pt-focus" onClick={() => setOpen(false)}>Close</button>
            </div>
            <Fact label="Health check"><Pill tone={tone}>{report.status.label}</Pill></Fact>
            <Fact label="Why"><span className="rf-why">{report.why}</span></Fact>
            <table className="rf-report">
              <thead><tr><th scope="col">Assignment</th><th scope="col">Grade</th></tr></thead>
              <tbody>
                {report.rows.map(r => { const c = r.cell, t = CELL_TONE[c.tone] || (c.kind === "missed" ? "low" : "");
                  return <tr key={r.id}><th scope="row">{r.title}</th><td><Pill tone={t}>{c.title || "Not graded yet"}</Pill></td></tr>; })}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </>
  );
}

/**
 * One button that opens a short list of places to go. Andrew, 2026-12-03, of
 * the row of page chips above the header and the class chips in it: "the 5
 * buttons at top should not be 5 separate buttons. should be a drop down.
 * same for the class." links: [{ say, href, on }].
 */
function LinkDrop({ label, links }) {
  const [open, setOpen] = useState(false), box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const down = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const key = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", down); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  const here = links.find(l => l.on);
  return (
    <span className="rf-menu" ref={box}>
      <button type="button" className="rf-step rf-sortb pt-focus" aria-haspopup="menu" aria-expanded={open} aria-label={label} onClick={() => setOpen(o => !o)}>
        {here ? here.say : label}<svg className="rf-caret" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
      </button>
      {open ? <div className="rf-list rf-links" role="menu" aria-label={label}>{links.map(l => <a role="menuitem" key={l.href} className="rf-opt pt-focus" aria-checked={l.on ? "true" : undefined} href={l.href}><span className="rf-opt-name">{l.say}</span></a>)}</div> : null}
    </span>
  );
}

const KEEP = "review-frame";
const kept = () => { try { return JSON.parse(localStorage.getItem(KEEP) || "{}"); } catch { return {}; } };

/**
 * people: [{ id, name, first, title, state, late, lateText, submitted }], where
 * `first` is the full name the name sorts read. others: names with nothing
 * started, drawn gray at the foot of the menu. parts: [{ id, name, sub }] for
 * the drawer. summary: what Class summary shows. children: the picked one.
 * pages: the challenge's other pages (Control, Grade and the rest) and
 * classes: the same review in another class, each [{ say, href, on }].
 */
export default function ReviewFrame({ config, title, pages = [], classes = [], people, others = [], value, onPick, parts: drawer = [], summary = null, plain = false, children }) {
  const [sort, setSort] = useState(() => (SORTS.some(([k]) => k === kept().sort) ? kept().sort : "submitted"));
  const [only, setOnly] = useState(() => !!kept().only);
  const [open, setOpen] = useState(false), [sorting, setSorting] = useState(false), [at, setAt] = useState("");
  const root = useRef(null), head = useRef(null), menu = useRef(null), sorter = useRef(null);
  useEffect(() => { try { localStorage.setItem(KEEP, JSON.stringify({ sort, only })); } catch { /* a convenience */ } }, [sort, only]);

  const ordered = useMemo(() => inOrder(people, sort), [people, sort]);
  const shown = only ? ordered.filter(p => p.state === "waiting") : ordered;
  const chosen = people.find(p => p.id === value) || null;
  // `plain`: a page that is the summary alone, with no students to walk (the final project's progress page).
  const onSummary = plain || value === SUMMARY || (!chosen && !!value);
  // With nobody in the address the page opens on the first one waiting on him, in the order they submitted.
  useEffect(() => {
    if (plain || value) return;
    const first = inOrder(people, "submitted").find(p => p.state === "waiting");
    onPick(first ? first.id : SUMMARY);
  }, [value, people]);   // eslint-disable-line react-hooks/exhaustive-deps

  const i = chosen ? shown.findIndex(p => p.id === chosen.id) : -1;
  const step = (by) => { const next = shown[i < 0 ? (by > 0 ? 0 : shown.length - 1) : i + by]; if (next) { onPick(next.id); window.scrollTo({ top: 0 }); } };
  const pick = (id) => { setOpen(false); onPick(id); window.scrollTo({ top: 0 }); };

  // The header sticks under the class's own bar; the drawer and every part clear both.
  useEffect(() => {
    const el = root.current; if (!el) return undefined;
    const size = () => {
      const nav = el.previousElementSibling, pos = nav ? getComputedStyle(nav).position : "";
      el.style.setProperty("--aic-nav", (pos === "sticky" || pos === "fixed" ? Math.round(nav.getBoundingClientRect().height) : 0) + "px");
      if (head.current) el.style.setProperty("--rf-head", Math.round(head.current.getBoundingClientRect().height) + "px");
    };
    size();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(size) : null;
    if (ro && head.current) ro.observe(head.current);
    window.addEventListener("resize", size);
    return () => { if (ro) ro.disconnect(); window.removeEventListener("resize", size); };
  }, []);
  // The menu closes on a press outside it and on Escape. Left and right arrows walk the students.
  useEffect(() => {
    const down = (e) => { if (open && menu.current && !menu.current.contains(e.target)) setOpen(false); if (sorting && sorter.current && !sorter.current.contains(e.target)) setSorting(false); };
    const key = (e) => {
      if (e.key === "Escape") { setOpen(false); setSorting(false); return; }
      const t = e.target, typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") step(1); else if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("mousedown", down); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  });
  // The drawer marks the part under the header as the page scrolls.
  const ids = useMemo(() => drawer.flatMap(p => [p.id, ...(p.sub || []).map(s => s.id)]), [drawer]);
  useEffect(() => {
    if (onSummary || !ids.length) return undefined;
    let raf = 0;
    const read = () => {
      raf = 0;
      const line = (head.current ? head.current.getBoundingClientRect().bottom : 0) + 32;
      let cur = ids[0];
      for (const id of ids) { const el = document.getElementById(id); if (el && el.getBoundingClientRect().top <= line) cur = id; }
      setAt(cur);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(read); };
    read();
    window.addEventListener("scroll", on, { passive: true });
    return () => { window.removeEventListener("scroll", on); if (raf) cancelAnimationFrame(raf); };
  }, [ids, value, onSummary]);
  const go = (id) => { const el = document.getElementById(id); if (el) { el.scrollIntoView({ behavior: "smooth", block: "start" }); setAt(id); } };

  const row = (p) => (
    <button type="button" role="option" aria-selected={!!chosen && chosen.id === p.id} key={p.id} className={"rf-opt pt-focus" + (p.state === "none" ? " rf-off" : "")} title={p.title || p.name} onClick={() => pick(p.id)}>
      <Mark state={p.state} /><span className="rf-opt-name">{p.name}</span><Clock level={p.late} text={p.lateText} />
    </button>
  );
  return (
    <Shell config={config} root={root}>
      <style>{RF_CSS}</style>
      <div className="rf">
        <header className="rf-head" ref={head}>
          <div className="rf-line">
            {pages.length > 1 ? <LinkDrop label="Pages" links={pages} /> : null}
            {classes.length > 1 ? <LinkDrop label="Class" links={classes} /> : null}
            <h1 className="rf-title">{title}</h1>
            {plain ? null : <span className="rf-nav">
              {/* Andrew, 2026-12-03: "the previous and next buttons can be small arrows." */}
              <button type="button" className="rf-step rf-arrow pt-focus" aria-label="Previous" title="Previous" disabled={!shown.length || i === 0} onClick={() => step(-1)}><svg className="rf-caret" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 4L6 8l4 4" /></svg></button>
              <span className="rf-menu" ref={menu}>
                <button type="button" className="rf-pick pt-focus" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(o => !o)}>
                  {chosen ? <><Mark state={chosen.state} /><span className="rf-opt-name">{chosen.name}</span><Clock level={chosen.late} text={chosen.lateText} /></> : <span className="rf-opt-name">Class summary</span>}
                  <svg className="rf-caret" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
                </button>
                {open ? (
                  <div className="rf-list" role="listbox" aria-label="Students">
                    <button type="button" role="option" aria-selected={onSummary} className="rf-opt rf-sum pt-focus" onClick={() => pick(SUMMARY)}><span className="rf-opt-name">Class summary</span></button>
                    {shown.map(row)}
                    {only ? null : others.map(n => <span className="rf-opt rf-off" key={n}><Mark state="none" /><span className="rf-opt-name">{n}</span></span>)}
                  </div>
                ) : null}
              </span>
              <button type="button" className="rf-step rf-arrow pt-focus" aria-label="Next" title="Next" disabled={!shown.length || i === shown.length - 1} onClick={() => step(1)}><svg className="rf-caret" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4" /></svg></button>
              <span className="rf-count">{i >= 0 ? (i + 1) + " of " + shown.length : shown.length + (only ? " ungraded" : "")}</span>
              {/* Andrew, 2026-12-03: the sorter "should be a single button next to the drop down." */}
              <span className="rf-menu" ref={sorter}>
                <button type="button" className="rf-step rf-sortb pt-focus" aria-haspopup="menu" aria-expanded={sorting} onClick={() => setSorting(o => !o)}>
                  Sort: {(SORTS.find(([k]) => k === sort) || [])[1]}{only ? ", ungraded only" : ""}
                  <svg className="rf-caret" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" /></svg>
                </button>
                {sorting ? (
                  <div className="rf-list rf-sorts" role="menu" aria-label="Sort">
                    {SORTS.map(([k, say]) => <button type="button" role="menuitemradio" aria-checked={sort === k} key={k} className="rf-opt pt-focus" onClick={() => { setSort(k); setSorting(false); }}><span className="rf-opt-name">{say}</span></button>)}
                    <button type="button" role="menuitemcheckbox" aria-checked={only} className="rf-opt rf-only pt-focus" onClick={() => setOnly(x => !x)}><span className="rf-opt-name">Ungraded only</span></button>
                  </div>
                ) : null}
              </span>
            </span>}
          </div>
        </header>
        {onSummary ? <div className="rf-wide pt-body">{summary}</div> : (
          <div className="rf-body">
            <nav className="rf-draw" aria-label="Parts">
              {drawer.map(p => (
                <div className="rf-part" key={p.id}>
                  <button type="button" className={"rf-go pt-focus" + (at === p.id ? " on" : "")} aria-current={at === p.id ? "true" : undefined} onClick={() => go(p.id)}>{p.name}</button>
                  {(p.sub || []).map(s => <button type="button" key={s.id} className={"rf-go rf-sub pt-focus" + (at === s.id ? " on" : "")} aria-current={at === s.id ? "true" : undefined} onClick={() => go(s.id)}>{s.mark ? <span className={"rf-tick rf-t-" + s.mark} aria-hidden="true" /> : null}{s.name}</button>)}
                </div>
              ))}
            </nav>
            <div className="rf-main">{children}</div>
          </div>
        )}
      </div>
    </Shell>
  );
}

const flat = (t) => String(t || "").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"');
/** A text with phrases of it marked: one quote or a list. Curly and straight quotes count as the same. */
export function Marked({ text, quote }) {
  const t = String(text || ""), low = flat(t).toLowerCase();
  const spans = [].concat(quote || []).map(q => String(q || "").trim()).filter(Boolean).map(q => [low.indexOf(flat(q).toLowerCase()), q.length]).filter(([i]) => i >= 0).sort((x, y) => x[0] - y[0]);
  if (!spans.length) return t;
  const out = []; let at = 0;
  for (const [i, n] of spans) { if (i < at) continue; if (i > at) out.push(t.slice(at, i)); out.push(<mark className="rf-hl" key={i}>{t.slice(i, i + n)}</mark>); at = i + n; }
  if (at < t.length) out.push(t.slice(at));
  return <>{out}</>;
}
/**
 * What the student said, over the page. Andrew, 2026-12-03: "everything you
 * say in TA feedback or in the table should be sourced from their work. when
 * i click on it, it should pop up for me with what they said." blocks:
 * [{ label, text }], the question and their answer as written.
 */
export function Said({ title, blocks, quote = "", onClose }) {
  useEffect(() => {
    const key = (e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [onClose]);
  return (
    <div className="rf-scrim" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="rf-pop rf-said-pop" role="dialog" aria-modal="true" aria-label={title}>
        <div className="rf-pop-top"><h3 className="rf-h2">{title}</h3><button type="button" className="rf-step pt-focus" onClick={onClose}>Close</button></div>
        {blocks.map((b, i) => <div className="rf-block" key={i}><p className="rf-q">{b.label}</p><p className="rf-a-text"><Marked text={b.text} quote={quote} /></p></div>)}
      </div>
    </div>
  );
}

/** One part of a student's page: the heading the drawer scrolls to. */
export function Part({ id, name, children, className = "" }) {
  return <section id={id} className={"rf-sec " + className} aria-labelledby={id + "-h"}><h2 id={id + "-h"} className="rf-h2">{name}</h2>{children}</section>;
}
/** A label, a colon, then what it holds as chips: "Submitted: [Thu, Dec 3, 4:12 PM]". */
export function Fact({ label, children }) {
  return <div className="rf-fact"><span className="rf-label">{label}:</span><span className="rf-vals">{children}</span></div>;
}
export const Pill = ({ tone = "", children }) => <span className={"rf-pill" + (tone ? " rf-p-" + tone : "")}>{children}</span>;

const RF_CSS = `
.aic .aic-in:has(.rf){max-width:1480px}
.rf{display:flex;flex-direction:column;gap:20px;font-size:17px;color:var(--text-primary)}
.rf-head{position:sticky;top:var(--aic-nav,0px);z-index:30;display:flex;flex-direction:column;gap:10px;margin:-20px -16px 0;padding:12px 16px;background:var(--surface-page);box-shadow:0 1px 0 var(--line-strong)}
.rf-line{display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap}
.rf-title{margin:0 0 0 4px;font-family:var(--pt-serif);font-size:22px;font-weight:600;line-height:1.15}
.rf-set{display:flex;gap:6px;flex-wrap:wrap}
.rf-nav{display:flex;gap:8px;align-items:center;margin-left:auto;min-width:0}
.rf-count{font-size:16px;font-weight:600;font-variant-numeric:tabular-nums}
.rf-step,.rf-pick{font:inherit;font-size:16px;font-weight:600;min-height:44px;padding:0 16px;border-radius:12px;border:0;background:var(--surface-card);color:var(--text-primary);box-shadow:0 0 0 1px var(--line-strong);cursor:pointer;white-space:nowrap}
.rf-step:disabled{opacity:.4;cursor:default}
.rf-menu{position:relative;min-width:0}
.rf-pick{display:flex;align-items:center;gap:10px;width:320px;max-width:100%;text-align:left}
.rf-caret{width:16px;height:16px;flex:none;margin-left:auto;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.rf-list{position:absolute;right:0;top:calc(100% + 6px);z-index:40;width:400px;max-width:calc(100vw - 32px);max-height:min(70vh,640px);overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:2px;padding:6px;border-radius:16px;background:var(--surface-card);box-shadow:0 0 0 1px var(--line-strong),0 18px 40px -18px rgba(0,0,0,.4)}
.rf-opt{font:inherit;font-size:16px;font-weight:500;display:flex;align-items:center;gap:10px;min-height:42px;padding:0 10px;border:0;border-radius:10px;background:transparent;color:var(--text-primary);text-align:left;cursor:pointer}
span.rf-opt{cursor:default}
button.rf-opt:hover{background:var(--surface-sunk)}
.rf-opt[aria-selected="true"],.rf-opt[aria-checked="true"]{background:var(--text-primary);color:var(--surface-card)}
.rf-sorts{width:230px}
.rf-links{width:240px;left:0;right:auto}
a.rf-opt{text-decoration:none}
a.rf-opt:hover{background:var(--surface-sunk)}
.rf-arrow{padding:0;width:40px;display:inline-flex;align-items:center;justify-content:center}
.rf-arrow .rf-caret{margin:0}
.rf-step,.rf-pick{min-height:40px}
.rf-sortb{display:flex;align-items:center;gap:8px}
.rf-only{margin-top:4px;border-radius:0 0 10px 10px;box-shadow:0 -1px 0 var(--line-strong)}
.rf-only[aria-checked="true"]{border-radius:10px;box-shadow:none}
.rf-opt-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rf-off .rf-opt-name{color:var(--text-muted)}
.rf-sum{font-weight:700;border-radius:10px 10px 0 0;box-shadow:0 1px 0 var(--line-strong);margin-bottom:4px}
.rf-mark,.rf-clock{width:22px;height:22px;flex:none;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;box-sizing:border-box}
.rf-mark svg{width:16px;height:16px;fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.rf-none{border:2px dashed var(--line-ghost);border-radius:50%}
.rf-waiting{border-radius:50%;background:#facc15;box-shadow:inset 0 0 0 2px #a16207}
.rf-back{background:#c2410c}
.rf-done{background:#15803d}
.rf-bad{background:#c81e1e}
.rf-opt[aria-selected="true"] .rf-mark,.rf-opt[aria-selected="true"] .rf-clock{box-shadow:0 0 0 2px var(--surface-card)}
.rf-opt[aria-selected="true"] .rf-clock{background:var(--surface-card);border-radius:50%}
.rf-clock svg{width:22px;height:22px;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.rf-l1 svg{stroke:#c2410c}
.rf-l2 svg{stroke:#c81e1e}
.rf-body{display:grid;grid-template-columns:230px minmax(0,1fr);gap:28px;align-items:start}
.rf-draw{position:sticky;top:calc(var(--aic-nav,0px) + var(--rf-head,110px) + 16px);max-height:calc(100vh - var(--aic-nav,0px) - var(--rf-head,110px) - 32px);overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding:10px;border-radius:16px;background:var(--surface-sunk)}
.rf-part{display:flex;flex-direction:column;gap:2px}
.rf-go{font:inherit;font-size:16px;font-weight:600;display:flex;align-items:center;gap:8px;min-height:40px;padding:6px 12px;border:0;border-radius:10px;background:transparent;color:var(--text-primary);text-align:left;cursor:pointer}
.rf-go:hover{background:var(--surface-card)}
.rf-go.on{background:var(--surface-card);box-shadow:0 0 0 1px var(--line-strong)}
.rf-sub{font-weight:500;min-height:36px;padding-left:22px}
.rf-tick{width:10px;height:10px;border-radius:50%;flex:none}
.rf-t-ok{background:#15803d}
.rf-t-mid{background:#c2410c}
.rf-main{min-width:0;display:flex;flex-direction:column;gap:20px}
.rf-wide{min-width:0}
.rf-sec{scroll-margin-top:calc(var(--aic-nav,0px) + var(--rf-head,110px) + 16px);display:flex;flex-direction:column;gap:16px;padding:24px 28px 28px;border-radius:16px;background:var(--surface-card);box-shadow:0 0 0 1px var(--line-soft)}
.rf-sec [id]{scroll-margin-top:calc(var(--aic-nav,0px) + var(--rf-head,110px) + 16px)}
.rf-h2{margin:0;font-family:var(--pt-serif);font-size:24px;font-weight:600;line-height:1.2}
.rf-over{display:grid;grid-template-columns:minmax(0,1fr) minmax(320px,380px);gap:28px 40px;align-items:start}
.rf-over>.rf-h2{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.rf-id{display:flex;flex-direction:column;gap:18px;min-width:0}
.rf-faces{display:flex;gap:14px;flex-wrap:wrap}
.rf-vals>.pr-line{display:inline-flex;flex:0 0 auto;flex-wrap:nowrap;margin-right:8px}
.rf-name a{color:inherit;text-decoration:none}
.rf-name a:hover{text-decoration:underline;text-underline-offset:6px;text-decoration-thickness:2px}
.rf-name{margin:0;font-family:var(--pt-serif);font-size:clamp(32px,3.6vw,52px);font-weight:500;line-height:1.05;overflow-wrap:anywhere}
.rf-facts{display:flex;flex-direction:column;gap:12px}
.rf-fact{display:grid;grid-template-columns:150px minmax(0,1fr);gap:6px 12px;align-items:start}
.rf-label{min-height:36px;display:flex;align-items:center}
.rf-label{font-size:17px;font-weight:700}
.rf-vals{display:flex;flex-wrap:wrap;gap:8px;align-items:center;min-width:0}
.rf-pill{display:inline-flex;align-items:center;gap:8px;min-height:36px;padding:0 14px;border-radius:999px;font-size:16px;font-weight:600;background:var(--surface-sunk);color:var(--text-primary);box-shadow:0 0 0 1px var(--line-strong)}
.rf-pill b{font-weight:700}
.rf-p-ok{background:var(--pt-done);color:var(--pt-done-ink);box-shadow:0 0 0 1.5px currentColor}
.rf-p-mid{background:var(--pt-due);color:var(--pt-due-ink);box-shadow:0 0 0 1.5px currentColor}
.rf-p-low{background:var(--pt-late);color:var(--pt-late-ink);box-shadow:0 0 0 1.5px currentColor}
button.rf-press{font-family:inherit;border:0;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.rf-scrim{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(28,25,23,.45)}
.rf-pop{width:100%;max-width:640px;max-height:100%;overflow-y:auto;display:flex;flex-direction:column;gap:14px;padding:22px 24px 24px;border-radius:20px;background:var(--surface-card);color:var(--text-primary);box-shadow:0 24px 64px rgba(28,25,23,.3);font-size:17px}
.rf-pop-top{display:flex;align-items:center;gap:10px}
.rf-pop-top .rf-h2{margin-right:auto}
.rf-a{display:inline-flex;align-items:center;text-decoration:none}
.rf-pop .rf-fact{grid-template-columns:170px minmax(0,1fr)}
.rf-report{width:100%;border-collapse:collapse;font-size:16px}
.rf-report th{text-align:left;font-weight:600;padding:7px 12px 7px 0}
.rf-report thead th{font-weight:700;border-bottom:1px solid var(--line-strong)}
.rf-report td{padding:5px 0}
.rf-report tbody tr+tr th,.rf-report tbody tr+tr td{border-top:1px solid var(--line-soft)}
.rf-report .rf-pill{min-height:30px;font-size:15px}
.rf-said-pop{max-width:760px}
.rf-block{display:flex;flex-direction:column;gap:6px;padding-top:12px;border-top:1px solid var(--line-soft)}
.rf-q{margin:0;font-size:16px;font-weight:700}
.rf-a-text{margin:0;font-family:var(--pt-serif);font-size:18px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}
.rf-hl{color:inherit;font-weight:600;background:var(--pt-done);padding:2px 3px;border-radius:4px;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.aic .rf-src{font:inherit;color:inherit;text-align:left;display:block;width:100%;padding:0;border:0;background:transparent;cursor:pointer;border-radius:8px}
.aic .rf-src:hover{background:var(--surface-sunk);box-shadow:0 0 0 6px var(--surface-sunk)}
.rf-grade{display:flex;flex-direction:column;gap:14px;padding:20px 22px 22px;border-radius:16px;background:var(--surface-sunk)}
.rf-grade .rf-fact{grid-template-columns:110px minmax(0,1fr)}
.rf-why{margin:0;font-size:17px;line-height:1.5}
.aic .rf-sel{font:inherit;font-size:16px;font-weight:700;min-height:40px;padding:0 14px;border-radius:999px;border:0;background:var(--surface-card);color:var(--text-primary);box-shadow:0 0 0 1.5px var(--text-primary);cursor:pointer}
.rf-acts{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.rf-said{font-size:16px;font-weight:700;min-height:24px}
@media (max-width:1000px){
  .rf-body{grid-template-columns:minmax(0,1fr)}
  .rf-draw{position:static;max-height:none;flex-direction:row;flex-wrap:wrap}
  .rf-sub{display:none}
  .rf-over{grid-template-columns:minmax(0,1fr)}
  .rf-nav{margin-left:0;width:100%}
  .rf-menu{flex:1 1 auto}
  .rf-pick{width:100%}
  .rf-fact{grid-template-columns:minmax(0,1fr)}
  .rf-sec{padding:18px 16px 20px}
}
`;
