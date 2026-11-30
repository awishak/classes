// Andrew's review of the final project preferences: /<class>/worksheets/
// final-prefs?review.
//
// Andrew, 2026-11-13: "I need a really good review page. I need it full of
// color. I need it indicating things really well. Don't give me a bunch of
// text." And then: "I want student faces ... when I match students to ideas
// or to pairs, I want them to go, wow, this is really beautiful."
//
// So the class is a board of faces, standing in groups (see Board below).
// Each face is ringed in the colour of the student's work preference.
// Pressing a face opens that student beside the board: their topics to
// approve (all three if he likes), their strengths, the sites they like, and who they
// picked. Dragging one face onto another pairs the two. The panel beside the
// board, with nobody picked, is the pairs suggested by model.js, each with
// its sentence of why.
//
// Nothing here reaches a student until Release. The decisions are one private
// file through /api/final-project; a student's page asks that route for
// their own part and gets nothing back before the release.
//
// ?review&demo draws the same page on made-up sheets, with the class's own
// faces, and keeps its decisions in the browser.

import { useEffect, useMemo, useRef, useState } from "react";
import { authHeaders } from "../session.js";
import { savedPin } from "../../InstructorGate.jsx";
import { useClassState } from "../store.js";
import { usePhotos } from "../photos.js";
import { sectionsOf, sectionOf, isLurker } from "../sections.js";
import { idOf, nameShown } from "../roster.js";
import { StudentLink } from "../StudentPage.jsx";
import { loadFont } from "../audiostory/bits.jsx";
import { StudentPicker, pickedStudent, pickStudent } from "../audiostory/control.jsx";
import { assignmentsOf } from "../profileTask.js";
import { standingOf, alive, boardOf } from "../grades.js";
import * as M from "./model.js";

const lower = (s) => String(s || "").trim().toLowerCase();
const when = (iso) => new Date(iso).toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" });
const isDemo = () => typeof window !== "undefined" && /[?&]demo\b/.test(window.location.search);
const hueOf = (name) => { let h = 0; for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const initials = (name) => String(name || "").trim().split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase();

// Made-up classmates, so the template class's ring is as full as a real one.
const EXTRAS = ["Ada Quill", "Bo Larkin", "Cy Marsh", "Dee Okafor", "Eli Trent", "Fay Monroe", "Gus Abel", "Hana Lim", "Ike Soto", "Joy Park", "Kai Reyes", "Lux Navarro", "Moe Darcy", "Nia Bell"];

const postSheets = async (body) => {
  const r = await fetch("/api/worksheet-submits", { method: "POST", headers: { "Content-Type": "application/json", ...(await authHeaders()) }, body: JSON.stringify({ pin: savedPin(), ...body }) });
  const out = await r.json().catch(() => null);
  if (!r.ok || !out || !out.ok) throw new Error(out?.error || "The server did not answer.");
  return out;
};
const fileUrl = (classId) => "/api/final-project?class=" + encodeURIComponent(classId) + (savedPin() ? "&pin=" + encodeURIComponent(savedPin()) : "");

/** The people of the class, each with their sheet read: live, or made up. */
function usePeople(config, worksheetKey, roster, data, photos, demo) {
  const [sheets, setSheets] = useState(demo ? [] : null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (demo) return undefined;
    let alive = true;
    const ask = () => {
      if (document.visibilityState === "hidden") return;
      postSheets({ groupKey: config.id, key: worksheetKey, all: true }).then(out => { if (alive) { setSheets(out.sheets); setError(""); } }).catch(e => { if (alive) setError(e.message); });
    };
    ask();
    const t = setInterval(ask, 20000);
    return () => { alive = false; clearInterval(t); };
  }, [config.id, worksheetKey, demo]);

  const people = useMemo(() => {
    let list = (roster || []).filter(s => !isLurker(s.name) && (demo || s.email));
    if (demo && list.length < 16) list = [...list, ...EXTRAS.slice(0, 24 - list.length).map(name => ({ name }))];
    const base = list.map(s => ({
      id: lower(s.email) || idOf(s), rid: idOf(s), student: s, name: s.name, shown: s.email || !demo ? nameShown(data, s.name) : s.name,
      section: sectionOf(s), photo: (photos || {})[s.name] || data?.profiles?.[s.name]?.avatar || "",
    }));
    // First names, with a last initial where two share one.
    const firsts = base.map(p => p.shown.split(" ")[0]);
    base.forEach((p, i) => { p.first = firsts.filter(f => f === firsts[i]).length > 1 ? firsts[i] + " " + (p.shown.split(" ").slice(-1)[0][0] || "") : firsts[i]; });
    const byName = new Map(base.map(p => [p.name, p.id]));
    const made = demo ? M.demoSheets(base, config.id) : null;
    const byEmail = new Map((sheets || []).map(s => [lower(s.viewer_id), s]));
    return base.map(p => {
      const sheet = demo ? (made[p.id] ? { submitted_at: "2026-11-18T22:10:00Z", answers: made[p.id] } : null) : byEmail.get(p.id) || null;
      const a = M.readAnswers(sheet && sheet.submitted_at ? sheet.answers : {});
      const ids = (x) => ({ ...x, top: byName.get(x.top) || "", also: x.also.map(n => byName.get(n)).filter(Boolean) });
      // A sheet started and not handed in is kept apart as a draft: shown on
      // the page, never read by the pairing, which goes by handed-in sheets.
      const d = sheet && !sheet.submitted_at ? M.readAnswers(sheet.answers) : null;
      return { ...p, state: sheet?.submitted_at ? "in" : sheet ? "started" : "none", at: sheet?.submitted_at || "", ...ids(a), draft: d && M.wroteAny(d) ? ids(d) : null };
    });
  }, [roster, data, photos, sheets, demo, config.id]);
  return [people, sheets === null, error];
}

/** The decisions file, and a way to change the file that saves the change. */
function useFile(config, demo) {
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState("");
  const timer = useRef(null);
  const key = "fp-demo:" + config.id;
  useEffect(() => {
    let alive = true;
    if (demo) { let got = null; try { got = JSON.parse(localStorage.getItem(key) || "null"); } catch { /* a fresh demo */ } setFile(M.tidyFile(got)); return undefined; }
    (async () => {
      try {
        const r = await fetch(fileUrl(config.id), { headers: await authHeaders() });
        const out = await r.json().catch(() => null);
        if (!alive) return;
        if (!r.ok || !out?.ok) { setStatus(out?.error || "The decisions could not be read."); return; }
        setFile(M.tidyFile(out.file));
      } catch { if (alive) setStatus("The decisions could not be read."); }
    })();
    return () => { alive = false; };
  }, [config.id, demo, key]);
  const push = async (next) => {
    if (demo) { try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* the demo keeps going unsaved */ } return; }
    setStatus("Saving");
    try {
      const r = await fetch(fileUrl(config.id), { method: "POST", headers: { "Content-Type": "application/json", ...(await authHeaders()) }, body: JSON.stringify({ pin: savedPin(), file: next }) });
      const out = await r.json().catch(() => null);
      setStatus(r.ok && out?.ok ? "Saved" : "Not saved: " + (out?.error || "the server did not answer"));
    } catch { setStatus("Not saved. Check the connection."); }
  };
  const change = (fn) => setFile(f => {
    const next = fn(f);
    if (!next || next === f) return f;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => push(next), 350);
    return next;
  });
  return [file, change, status];
}

function Disc({ p, size }) {
  const h = hueOf(p.name);
  return (
    <span className="fp-disc" style={{ width: size, height: size, fontSize: Math.round(size * 0.36), background: `linear-gradient(135deg, hsl(${h} 72% 58%), hsl(${(h + 48) % 360} 68% 38%))` }}>
      {p.photo ? <img src={p.photo} alt="" draggable={false} /> : initials(p.shown)}
    </span>
  );
}
// A student's grade so far, the number that colours the boxes on the grade
// board, and why they are in danger of failing when they are: under 70, or
// no grade yet on a challenge named in M.MUST_HAVE_GRADE. A card he has
// sorted and not yet released counts as a grade for that second rule.
function gradeFor(data, assignments, p, demo) {
  if (demo) { const score = 58 + (hueOf(p.name) % 42); return { score, letter: score >= 90 ? "A" : score >= 80 ? "B" : score >= 70 ? "C" : "D", missing: [], risk: score < M.DANGER_UNDER ? "at " + score + " percent" : "" }; }
  const st = standingOf(data, assignments, p.name);
  const missing = assignments.filter(a => M.MUST_HAVE_GRADE.includes(a.id)
    && !alive(data?.assignmentLog?.[a.id]?.[p.name]).some(e => e.type === "grade") && !boardOf(data, a.id).cards?.[p.name]?.bucket).map(a => a.title);
  const risk = [st && st.score < M.DANGER_UNDER ? "at " + st.score + " percent" : "", ...missing.map(t => "with no grade yet for the " + t)].filter(Boolean).join(" ");
  return { score: st ? st.score : null, letter: st ? st.letter : "", missing, risk };
}
function GradeBits({ p, on }) {
  const g = p.grade;
  if (!on || !g || (g.score == null && !g.risk)) return null;
  return (
    <>
      {g.score != null ? <span className={"fp-pill fp-gpill" + (g.risk ? " fp-bad" : "")}>{g.letter} {g.score}%</span> : null}
      {g.missing.map(t => <span key={t} className="fp-badsay">No grade yet for the {t}</span>)}
    </>
  );
}

const workClass = (p) => (p.state === "in" && p.work ? " fp-w-" + p.work : " fp-w-none");

// ─── the board ───
//
// It was a ring of faces with a line for every tie, and with a full section
// the lines crossed until none could be followed. Andrew, 2026-11-13: "ring
// is hard to read through, so why do a ring and why not do things spaced
// out." So the faces stand in groups with room between them: the pairs he
// made, the pairs suggested (each two side by side in one outline, coloured
// by how strong the tie is), the people still to place, the people working
// alone, and the people who have not submitted. Standing together is what
// says two people picked each other. Lines are drawn only for the one
// student he has open: to the people they picked, and from the people who
// picked them.
function groupsOf(people, file, suggested) {
  const byId = new Map(people.map(p => [p.id, p]));
  const name = (x, y) => x.shown.localeCompare(y.shown);
  const pairs = file.pairs.filter(([a, b]) => byId.has(a) && byId.has(b)).map(([a, b]) => [byId.get(a), byId.get(b)].sort(name)).sort((x, y) => name(x[0], y[0]));
  const used = new Set(pairs.flat().map(p => p.id));
  const sug = suggested.filter(s => byId.has(s.a) && byId.has(s.b) && !used.has(s.a) && !used.has(s.b)).map(s => ({ tie: s.tie, two: [byId.get(s.a), byId.get(s.b)] }));
  sug.forEach(s => s.two.forEach(p => used.add(p.id)));
  const solo = people.filter(p => !used.has(p.id) && file.solo.includes(p.id)).sort(name);
  solo.forEach(p => used.add(p.id));
  const open = people.filter(p => !used.has(p.id) && p.state === "in").sort(name);
  const out = people.filter(p => !used.has(p.id) && p.state !== "in").sort(name);
  return { pairs, sug, open, solo, out };
}

function Board({ people, file, who, lit, burst, suggested, onPick, onDrop, grades }) {
  const box = useRef(null);
  const els = useRef(new Map());
  const [pos, setPos] = useState(new Map());
  const [drag, setDrag] = useState(null);
  const dragRef = useRef(null);
  const g = useMemo(() => groupsOf(people, file, suggested), [people, file, suggested]);
  const byId = new Map(people.map(p => [p.id, p]));
  const face = people.length > 36 ? 58 : 70;

  // Where each face stands, measured off the page, for the lines and the drag.
  const sig = [g.pairs.flat(), g.sug.flatMap(s => s.two), g.open, g.solo, g.out].map(l => l.map(p => p.id).join(",")).join("|") + face;
  useEffect(() => {
    const measure = () => {
      if (!box.current) return;
      const r = box.current.getBoundingClientRect();
      const next = new Map();
      els.current.forEach((el, id) => { if (el) { const b = el.getBoundingClientRect(); next.set(id, { x: b.left - r.left + b.width / 2, y: b.top - r.top + b.height / 2 }); } });
      setPos(next);
    };
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro && box.current) ro.observe(box.current);
    return () => { if (ro) ro.disconnect(); };
  }, [sig]);

  const focus = who && byId.get(who);
  const linked = new Set();
  const lines = [];
  if (focus && pos.get(focus.id)) {
    const add = (a, b, cls, arrow, say) => {
      const p = pos.get(a), q = pos.get(b);
      if (!p || !q) return;
      const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
      const cx = (p.x + q.x) / 2 - (dy / d) * d * 0.14, cy = (p.y + q.y) / 2 + (dx / d) * d * 0.14;
      const trim = (from, pad) => { const ux = cx - from.x, uy = cy - from.y, u = Math.hypot(ux, uy) || 1; return { x: from.x + (ux / u) * pad, y: from.y + (uy / u) * pad }; };
      if (d < face * 1.6) return;
      const s = trim(p, face / 2 + 5), e = trim(q, face / 2 + (arrow ? 10 : 5));
      lines.push({ key: a + ">" + b + cls, d: `M${s.x.toFixed(1)},${s.y.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${e.x.toFixed(1)},${e.y.toFixed(1)}`, cls, arrow, say, tx: 0.25 * s.x + 0.5 * cx + 0.25 * e.x, ty: 0.25 * s.y + 0.5 * cy + 0.25 * e.y });
    };
    people.forEach(q => {
      if (q.id === focus.id) return;
      const out = M.pickOf(focus, q), back = M.pickOf(q, focus);
      if (!out && !back) return;
      linked.add(q.id);
      // Every line says what the line is. Andrew, 2026-11-13: "i don't get
      // why avery and yoshira have a yellow line between them." Gold is only
      // ever two people who are each other's top choice; a one-way pick is
      // grey and dashed whichever list the pick came from.
      const tie = M.tieOf(focus, q);
      if (out && back) add(focus.id, q.id, "fp-l-t" + tie + " fp-l-strong", false, tie === 3 ? "Each other's top choice" : tie === 2 ? (out === "top" ? q.first + " is " + focus.first + "'s top choice, and picked back" : focus.first + " is " + q.first + "'s top choice, and picked back") : "Picked each other");
      else if (out) add(focus.id, q.id, "fp-l-out", true, (out === "top" ? focus.first + "'s top choice" : focus.first + " picked " + q.first) + (q.state !== "in" ? (q.draft && M.pickOf(q.draft, focus) ? ", picked back in a draft" : ", not yet submitted") : ", not picked back"));
      else add(q.id, focus.id, "fp-l-in", true, q.first + " picked " + focus.first);
    });
    const partner = M.partnerOf(file, focus.id);
    if (partner) linked.add(partner);
  }
  // A label is kept inside the board and moved down off any label it would
  // sit on, so two picks that run the same way can both be read.
  {
    const W = box.current ? box.current.clientWidth : 0;
    const placed = [];
    lines.forEach(l => {
      if (!l.say) return;
      const half = l.say.length * 3.4 + 8;
      if (W) l.tx = Math.min(Math.max(l.tx, half), Math.max(half, W - half));
      for (let n = 0; n < 8 && placed.some(o => Math.abs(o.x - l.tx) < o.half + half && Math.abs(o.y - l.ty) < 17); n++) l.ty += 17;
      placed.push({ x: l.tx, y: l.ty, half });
    });
  }
  const litIds = lit ? lit.split("+") : [];

  const start = (e, id) => {
    if (e.button) return;
    const sx = e.clientX, sy = e.clientY;
    let moved = false;
    const move = (ev) => {
      if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 8) return;
      moved = true;
      const rect = box.current.getBoundingClientRect();
      const x = ev.clientX - rect.left, y = ev.clientY - rect.top;
      let over = "", best = face * 0.75;
      pos.forEach((pt, pid) => { if (pid === id) return; const d = Math.hypot(pt.x - x, pt.y - y); if (d < best) { best = d; over = pid; } });
      dragRef.current = { id, x, y, over };
      setDrag(dragRef.current);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      const d = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      if (!moved) onPick(id === who ? "" : id);
      else if (d && d.over) onDrop(id, d.over);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const dragging = drag && byId.get(drag.id);
  const over = drag && drag.over && byId.get(drag.over);
  const clean = dragging && over ? !M.blockOf(dragging, over) : false;

  const cell = (p) => {
    const dim = (focus && p.id !== focus.id && !linked.has(p.id)) || (litIds.length && !litIds.includes(p.id));
    const n = M.approvedOf(file, p.id).length;
    return (
      <div key={p.id} className={"fp-cell" + (dim ? " fp-dim" : "") + (p.id === who ? " fp-sel" : "")}>
        <button type="button" ref={el => { if (el) els.current.set(p.id, el); else els.current.delete(p.id); }}
          className={"fp-face" + workClass(p) + (p.id === who ? " fp-sel" : "") + (burst.includes(p.id) ? " fp-burst" : "") + (drag && drag.over === p.id ? (clean ? " fp-target" : " fp-target fp-warn") : "") + (drag && drag.id === p.id ? " fp-lift" : "")}
          style={{ width: face, height: face }} aria-label={p.shown} aria-pressed={p.id === who}
          onPointerDown={e => start(e, p.id)} onClick={e => { if (e.detail === 0) onPick(p.id === who ? "" : p.id); }}>
          <Disc p={p} size={face - 8} />
          {n ? <span className="fp-tick" aria-hidden="true">{n}</span> : null}
          {grades && p.grade && (p.grade.letter || p.grade.risk) ? <span className={"fp-grade" + (p.grade.risk ? " fp-bad" : "")} aria-label={p.grade.risk ? "In danger of failing" : "Grade " + p.grade.letter}>{p.grade.letter}</span> : null}
        </button>
        <span className="fp-cname">{p.first}</span>
      </div>
    );
  };
  const zone = (head, n, body, cls = "") => (n ? (
    <section className={"fp-zone " + cls}>
      <h2>{head}<b>{n}</b></h2>
      <div className="fp-zbody">{body}</div>
    </section>
  ) : null);

  return (
    <div className={"fp-board" + (drag ? " fp-dragging" : "")} ref={box}>
      {zone("Pairs", g.pairs.length, g.pairs.map(two => <div key={two[0].id} className="fp-two fp-two-made">{two.map(cell)}</div>))}
      {zone("Suggested pairs", g.sug.length, g.sug.map(s => <div key={s.two[0].id} className={"fp-two fp-tie" + s.tie + (lit === M.pairKey(s.two[0].id, s.two[1].id) ? " fp-two-lit" : "")}>{s.two.map(cell)}</div>))}
      {zone("To place", g.open.length, g.open.map(cell), "fp-loose")}
      {zone("Individual", g.solo.length, g.solo.map(cell), "fp-loose")}
      {zone("Not yet submitted", g.out.length, g.out.map(cell), "fp-loose")}
      <svg className="fp-lines" aria-hidden="true">
        <defs>
          <marker id="fp-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke" /></marker>
        </defs>
        {lines.map(l => <path key={l.key} d={l.d} className={"fp-l " + l.cls} markerEnd={l.arrow ? "url(#fp-arrow)" : undefined} />)}
        {lines.map(l => (l.say ? <text key={"t" + l.key} x={l.tx} y={l.ty} className={"fp-ltext " + l.cls}>{l.say}</text> : null))}
        {dragging && pos.get(drag.id) ? <line x1={pos.get(drag.id).x} y1={pos.get(drag.id).y} x2={over ? pos.get(over.id).x : drag.x} y2={over ? pos.get(over.id).y : drag.y} className={"fp-l fp-l-drag" + (over ? (clean ? " fp-l-clean" : " fp-l-warn") : "")} /> : null}
      </svg>
      {dragging ? <span className="fp-ghost" style={{ left: drag.x, top: drag.y }}><Disc p={dragging} size={face} /></span> : null}
    </div>
  );
}

// ─── the panel ───

function Duo({ a, b, size = 44 }) {
  return <span className="fp-duo"><span className={"fp-mini" + workClass(a)}><Disc p={a} size={size} /></span><span className={"fp-mini fp-second" + workClass(b)}><Disc p={b} size={size} /></span></span>;
}

function Overview({ people, file, sug, onLit, onPair, onPass, onSplit, onPick, onPairAll }) {
  const byId = new Map(people.map(p => [p.id, p]));
  const made = file.pairs.filter(([a, b]) => byId.has(a) && byId.has(b));
  const solo = file.solo.filter(id => byId.has(id) && !M.partnerOf(file, id));
  const inCount = people.filter(p => p.state === "in").length;
  const notIn = people.filter(p => p.state !== "in");
  const counts = M.WORK.map(w => ({ ...w, n: people.filter(p => p.state === "in" && p.work === w.id).length }));
  return (
    <div className="fp-over">
      <div className="fp-block">
        <div className="fp-workbar" role="img" aria-label={counts.map(w => w.short + " " + w.n).join(", ")}>
          {counts.filter(w => w.n).map(w => <span key={w.id} className={"fp-seg fp-w-" + w.id} style={{ flexGrow: w.n }}>{w.n}</span>)}
        </div>
        <ul className="fp-legend">
          {counts.map(w => <li key={w.id}><i className={"fp-dot fp-w-" + w.id} />{w.short}<b>{w.n}</b></li>)}
          <li><i className="fp-dot fp-w-none" />Not yet submitted<b>{people.length - inCount}</b></li>
        </ul>
      </div>

      {sug.pairs.length ? (
        <div className="fp-block">
          <div className="fp-bhead"><h2>Suggested pairs</h2><button type="button" className="fp-btn fp-go" onClick={onPairAll}>Pair all {sug.pairs.length}</button></div>
          {sug.pairs.map(s => {
            const a = byId.get(s.a), b = byId.get(s.b), key = M.pairKey(s.a, s.b);
            return (
              <div key={key} className={"fp-sug fp-tie" + s.tie} onMouseEnter={() => onLit(key)} onMouseLeave={() => onLit("")}>
                <Duo a={a} b={b} />
                <div className="fp-sugmain">
                  <p className="fp-names">{a.shown} <span>+</span> {b.shown}</p>
                  <p className="fp-why">{s.why}</p>
                  <div className="fp-acts">
                    <button type="button" className="fp-btn fp-go" onClick={() => onPair(s.a, s.b)}>Pair</button>
                    <button type="button" className="fp-btn" onClick={() => onPass(s.a, s.b)}>Pass</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {sug.maybe.length ? (
        <div className="fp-block">
          <div className="fp-bhead"><h2>One-way picks</h2></div>
          {sug.maybe.map(s => {
            const a = byId.get(s.a), b = byId.get(s.b), key = M.pairKey(s.a, s.b);
            return (
              <div key={key} className="fp-sug fp-oneway">
                <Duo a={a} b={b} size={36} />
                <div className="fp-sugmain">
                  <p className="fp-why">{s.why}</p>
                  <div className="fp-acts">
                    <button type="button" className="fp-btn" onClick={() => onPair(s.a, s.b)}>Pair anyway</button>
                    <button type="button" className="fp-btn" onClick={() => onPass(s.a, s.b)}>Pass</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {made.length ? (
        <div className="fp-block">
          <div className="fp-bhead"><h2>Pairs</h2></div>
          {made.map(([x, y]) => {
            const a = byId.get(x), b = byId.get(y);
            const n = M.approvedOf(file, x).length + M.approvedOf(file, y).length;
            return (
              <div key={x + y} className="fp-sug fp-made">
                <Duo a={a} b={b} size={36} />
                <div className="fp-sugmain">
                  <p className="fp-names"><button type="button" className="fp-link" onClick={() => onPick(a.id)}>{a.shown}</button> <span>+</span> <button type="button" className="fp-link" onClick={() => onPick(b.id)}>{b.shown}</button></p>
                  <p className="fp-why">{n ? n + (n === 1 ? " topic approved" : " topics approved") : "No topic approved yet"}</p>
                </div>
                <button type="button" className="fp-btn" onClick={() => onSplit(x)}>Split</button>
              </div>
            );
          })}
        </div>
      ) : null}

      {solo.length ? (
        <div className="fp-block">
          <div className="fp-bhead"><h2>Individual</h2></div>
          <div className="fp-chips">{solo.map(id => <button key={id} type="button" className="fp-person" onClick={() => onPick(id)}><Disc p={byId.get(id)} size={26} />{byId.get(id).shown}</button>)}</div>
        </div>
      ) : null}

      {notIn.length ? (
        <div className="fp-block">
          <div className="fp-bhead"><h2>Not yet submitted</h2></div>
          <div className="fp-chips">{notIn.map(p => <span key={p.id} className="fp-person fp-off"><Disc p={p} size={26} />{p.shown}</span>)}</div>
        </div>
      ) : null}
    </div>
  );
}

function Reasons({ all, on, onPress }) {
  const [typed, setTyped] = useState("");
  const isOn = (r) => on.some(x => x.toLowerCase() === r.toLowerCase());
  const add = () => { const r = typed.replace(/\s+/g, " ").trim().slice(0, 140); if (!r) return; setTyped(""); if (!isOn(r)) onPress(all.find(x => x.toLowerCase() === r.toLowerCase()) || r); };
  return (
    <div className="fp-reasons">
      {all.map(r => <button key={r} type="button" className={"fp-reason" + (isOn(r) ? " fp-set" : "")} aria-pressed={isOn(r)} onClick={() => onPress(r)}>{r}</button>)}
      <form onSubmit={e => { e.preventDefault(); add(); }}>
        <input type="text" value={typed} maxLength={140} placeholder="add a reason" aria-label="Add a reason" onChange={e => setTyped(e.target.value)} />
      </form>
    </div>
  );
}

const linked = (text) => String(text).split(/(https?:\/\/[^\s)]+)/g).map((part, i) => (i % 2 ? <a key={i} className="fp-link" href={part} target="_blank" rel="noreferrer">{part}</a> : part));
const hostOf = (site) => String(site || "").replace(/^https?:\/\//i, "").replace(/^www\./i, "").split(/[/?#]/)[0];
const hrefOf = (site) => (/^https?:\/\//i.test(site) ? site : "https://" + site);

function Student({ config, p, people, file, change, onPick, onPair, onAsk, flash, grades }) {
  const [open, setOpen] = useState("");
  const [full, setFull] = useState("");
  const byId = new Map(people.map(x => [x.id, x]));
  const partner = byId.get(M.partnerOf(file, p.id));
  const place = M.placeOf(file, p.id);
  const approved = M.approvedOf(file, p.id);
  const reasons = M.reasonsOf(file);
  const draft = p.state !== "in" ? p.draft : null;
  const v = draft || p;
  const picks = [v.top, ...v.also].map(id => byId.get(id)).filter(Boolean);
  const pickedBy = people.filter(q => q.id !== p.id && M.pickOf(q, p) && !M.pickOf(p, q));
  const press = (slot) => change(f => {
    const next = M.toggleTopic(f, p.id, slot);
    if (!next) { setFull(slot); setTimeout(() => setFull(""), 1600); return f; }
    return next;
  });
  const w = M.workOf(v.work);
  if (p.state !== "in" && !draft) return (
    <div className="fp-student">
      <div className="fp-hero"><span className={"fp-mini fp-big" + workClass(p)}><Disc p={p} size={84} /></span><div><h2 className="fp-name">{p.shown}</h2><p className="fp-sub"><GradeBits p={p} on={grades} /><span>{p.state === "started" ? "Started, not yet submitted" : "Not opened"}</span></p></div></div>
      {pickedBy.length ? <div className="fp-chips fp-by"><span className="fp-k">Picked by</span>{pickedBy.map(q => <button key={q.id} type="button" className="fp-person" onClick={() => onPick(q.id)}><Disc p={q} size={24} />{q.first}</button>)}</div> : null}
    </div>
  );
  return (
    <div className="fp-student" key={p.id}>
      <div className="fp-hero">
        <span className={"fp-mini fp-big" + workClass(p)}><Disc p={p} size={84} /></span>
        <div>
          <h2 className="fp-name">{p.student.email ? <StudentLink config={config} student={p.student} /> : p.shown}</h2>
          <p className="fp-sub">{w ? <span className={"fp-pill fp-w-" + w.id}>{w.short}</span> : null}<GradeBits p={p} on={grades} />{draft ? <span>Started, not yet submitted</span> : p.at ? <span>Submitted {when(p.at)}</span> : null}</p>
        </div>
      </div>

      <div className="fp-block">
        {partner ? (
          <div className="fp-sug fp-made">
            <Duo a={p} b={partner} size={40} />
            <div className="fp-sugmain"><p className="fp-names">Paired with <button type="button" className="fp-link" onClick={() => onPick(partner.id)}>{partner.shown}</button></p><p className="fp-why">{M.blockOf(p, partner) || M.whyOf(p, partner)}</p></div>
            <button type="button" className="fp-btn" onClick={() => change(f => M.splitUp(f, p.id))}>Split</button>
          </div>
        ) : draft ? null : (
          <div className="fp-placer">
            <button type="button" className={"fp-btn fp-solo" + (place === "solo" ? " fp-set" : "")} aria-pressed={place === "solo"} onClick={() => change(f => M.setSolo(f, p.id, place !== "solo"))}>{place === "solo" ? "Working individually" : "Set to individual"}</button>
          </div>
        )}
        {picks.map((q, i) => {
          const back = M.pickOf(q, p), block = M.blockOf(p, q), theirs = byId.get(M.partnerOf(file, q.id));
          const dback = q.state !== "in" && q.draft ? M.pickOf(q.draft, p) : "";
          return (
            <div key={q.id} className="fp-pickset">
            <div className={"fp-pick" + (back ? " fp-mutual" : "")}>
              <button type="button" className={"fp-mini" + workClass(q)} onClick={() => onPick(q.id)} aria-label={q.shown}><Disc p={q} size={38} /></button>
              <div className="fp-sugmain">
                <p className="fp-names">{q.shown}{i === 0 && v.top === q.id ? <span className="fp-star">top choice</span> : null}</p>
                <p className="fp-why">{q.state !== "in" ? "Not yet submitted" + (dback ? ". Draft picks " + p.first + (dback === "top" ? " as top choice" : "") : "") : back ? (back === "top" ? "Picked " + p.first + " as top choice" : "Picked " + p.first + " back") : "Did not pick " + p.first}{theirs && theirs.id !== p.id ? ". Paired with " + theirs.first : ""}{block && (back || p.risk || q.risk) && !draft ? ". " + block : ""}</p>
              </div>
              {draft || (partner && partner.id === q.id) ? null : <button type="button" className={"fp-btn" + (block ? "" : " fp-go")} onClick={() => (q.state !== "in" || p.risk || q.risk ? onAsk(p.id, q.id) : onPair(p.id, q.id))}>{block ? "Pair anyway" : "Pair"}</button>}
            </div>
            {q.state === "in" && q.topics.some(t => t.topic) ? (
              <div className="fp-theirs fp-of">
                <span className="fp-k">{q.first}'s topics</span>
                {q.topics.filter(t => t.topic).map(t => <p key={t.slot} className="fp-ttl fp-small">{t.topic}</p>)}
              </div>
            ) : null}
            </div>
          );
        })}
        {pickedBy.length ? <div className="fp-chips fp-by"><span className="fp-k">Picked by</span>{pickedBy.map(q => <button key={q.id} type="button" className="fp-person" onClick={() => onPick(q.id)}><Disc p={q} size={24} />{q.first}</button>)}</div> : null}
      </div>

      {v.define ? (
        <div className="fp-block">
          <div className="fp-bhead"><h2>Social justice, defined</h2></div>
          <div className="fp-topic">
            <p className="fp-part">{v.define}</p>
            {v.defineSource ? <p className="fp-part"><span className="fp-k">Source</span><span>{linked(v.defineSource)}</span></p> : null}
            {/* The field's standing definition, for him to read theirs against.
                Review only; the sheet makes each student find their own. */}
            <p className="fp-part"><span className="fp-k">{M.JUSTICE_REF.cite}</span>{M.JUSTICE_REF.say}</p>
          </div>
        </div>
      ) : null}

      <div className="fp-block">
        <div className="fp-bhead"><h2>Topics</h2>{draft ? null : <span className={"fp-count" + (full ? " fp-shake" : "")}>{approved.length} of {M.MAX_TOPICS} approved</span>}</div>
        {v.topics.map(t => {
          const on = approved.includes(t.slot), says = file.says?.[p.id]?.[t.slot] || [];
          return (
            <div key={t.slot} className={"fp-topic" + (on ? " fp-on" : "") + (full === t.slot ? " fp-shake" : "")}>
              {on ? <span className="fp-stamp">Approved</span> : null}
              <p className="fp-ttl">{t.topic || "Nothing written"}</p>
              {t.asks.length ? <ul className="fp-asks">{t.asks.map((q, i) => <li key={i}>{q}</li>)}</ul> : null}
              {[["Worthwhile", t.worth], ["Audience", t.audience], ["Concepts", t.concepts], ["Why", t.why], ["Angle", t.angle], ["Social justice", t.justice]].filter(x => x[1]).map(([k, v]) => <p key={k} className="fp-part"><span className="fp-k">{k}</span>{v}</p>)}
              {says.length && open !== t.slot ? <p className="fp-said">{says.join(" · ")}</p> : null}
              {draft ? null : <div className="fp-acts">
                <button type="button" className={"fp-btn" + (on ? "" : " fp-go")} disabled={!t.topic} onClick={() => press(t.slot)}>{on ? "Take back" : "Approve"}</button>
                <button type="button" className="fp-btn" aria-expanded={open === t.slot} onClick={() => setOpen(o => (o === t.slot ? "" : t.slot))}>Reasons</button>
              </div>}
              {open === t.slot ? <Reasons all={reasons} on={says} onPress={r => change(f => M.toggleReason(f, p.id, t.slot, r))} /> : null}
            </div>
          );
        })}
        {partner && M.approvedOf(file, partner.id).length ? (
          <div className="fp-theirs">
            <span className="fp-k">{partner.first}'s approved topics</span>
            {M.approvedOf(file, partner.id).map(s => <p key={s} className="fp-ttl fp-small">{partner.topics.find(t => t.slot === s)?.topic}</p>)}
          </div>
        ) : null}
      </div>

      {(v.liked || []).length ? (
        <div className="fp-block">
          <div className="fp-bhead"><h2>{M.LIKED_SAY}</h2></div>
          <div className="fp-chips">{v.liked.map(s => <span key={s} className="fp-strength" style={{ "--h": 340 }}>{s}</span>)}</div>
        </div>
      ) : null}

      {v.strengths.length ? (
        <div className="fp-block">
          <div className="fp-bhead"><h2>Strengths</h2></div>
          <div className="fp-chips">{v.strengths.map(s => <span key={s} className="fp-strength" style={{ "--h": (M.STRENGTHS.indexOf(s) + 1) * 36 }}>{s}</span>)}</div>
        </div>
      ) : null}

      {v.sites.some(s => s.site) ? (
        <div className="fp-block">
          <div className="fp-bhead"><h2>Sites</h2></div>
          {v.sites.filter(s => s.site).map(s => (
            <div key={s.slot} className="fp-site">
              <span className="fp-sitemark" style={{ "--h": hueOf(hostOf(s.site)) }}>{(hostOf(s.site)[0] || "?").toUpperCase()}</span>
              <div className="fp-sugmain">
                <a className="fp-link" href={hrefOf(s.site)} target="_blank" rel="noreferrer">{hostOf(s.site)}</a>
                {s.like ? <p className="fp-why">{s.like}</p> : null}
                {s.build ? <p className="fp-why fp-build">{s.build}</p> : null}
              </div>
            </div>
          ))}
        </div>
      ) : null}
      {flash}
    </div>
  );
}

// ─── the page ───

export default function FinalReview({ config, worksheetKey, roster }) {
  const demo = isDemo();
  const [data] = useClassState(config.storageKey);
  const [photos] = usePhotos(config.storageKey);
  const [all, loading, error] = usePeople(config, worksheetKey, roster, data, photos, demo);
  const [file, change, status] = useFile(config, demo);
  const sections = sectionsOf(config);
  const [section, setSection] = useState(sections[0] || "");
  const [who, setWho] = useState(() => (typeof window !== "undefined" ? pickedStudent() : ""));
  const [lit, setLit] = useState("");
  const [burst, setBurst] = useState([]);
  const [ask, setAsk] = useState(null);
  const [releasing, setReleasing] = useState(false);
  // Grades show when the page opens, and one button takes them off the page.
  // Andrew, 2026-11-22: "i want to see grades but yeah let me toggle them off."
  const [grades, setGrades] = useState(true);
  useEffect(() => { loadFont(); }, []);

  const people = useMemo(() => {
    const assignments = assignmentsOf(config, data);
    return all.filter(p => sections.length < 2 || !section || p.section === section).map(p => {
      const grade = gradeFor(data, assignments, p, demo);
      return { ...p, grade, risk: grade.risk ? (grades ? grade.risk : "hidden") : "" };
    });
  }, [all, section, sections.length, config, data, demo, grades]);
  const sug = useMemo(() => {
    if (!file) return { pairs: [], maybe: [] };
    const taken = new Set(people.filter(p => M.placeOf(file, p.id)).map(p => p.id));
    return M.suggest(people.filter(p => p.state === "in"), { taken, passed: new Set(file.passed) });
  }, [people, file]);

  if (error && loading) return <Shell><p className="fp-say">Could not read the sheets: {error}</p></Shell>;
  if (loading || !file) return <Shell><p className="fp-say">{status || "Loading the sheets."}</p></Shell>;

  const byId = new Map(people.map(p => [p.id, p]));
  const byRid = new Map(people.map(p => [p.rid, p]));
  const chosen = byRid.get(who) || null;
  const pick = (id) => { const p = byId.get(id); const rid = p ? p.rid : ""; setWho(rid); pickStudent(rid); setAsk(null); };
  const celebrate = (ids) => { setBurst(ids); setTimeout(() => setBurst([]), 1100); };
  const pair = (a, b) => { change(f => M.pairUp(f, a, b)); celebrate([a, b]); setAsk(null); setLit(""); };
  // A drop pairs two people outright when the pair is clean; otherwise the
  // page says why not and waits for him.
  const drop = (a, b) => { const why = M.blockOf(byId.get(a), byId.get(b)); if (why) setAsk({ a, b, why }); else pair(a, b); };
  const pairAll = () => { change(f => sug.pairs.reduce((g, s) => M.pairUp(g, s.a, s.b), f)); celebrate(sug.pairs.flatMap(s => [s.a, s.b])); };

  const inPairs = people.filter(p => M.placeOf(file, p.id) === "pair").length;
  const solo = people.filter(p => M.placeOf(file, p.id) === "solo").length;
  const open = people.filter(p => p.state === "in" && !M.placeOf(file, p.id)).length;
  const out = people.length - inPairs - solo - open;
  const decided = people.filter(p => M.decidedOf(file, p.id)).length;
  // To place is for a student who can be paired now. One whose picks have no
  // sheet in, and who is in no suggested pair, is waiting on those picks.
  const suggestedIds = new Set(sug.pairs.flatMap(s => [s.a, s.b]));
  const waitSay = (p) => { const on = suggestedIds.has(p.id) ? [] : M.waitingOn(p, byId); return on.length ? "Waiting on " + (on.length > 2 ? on.slice(0, -1).map(q => q.first).join(", ") + " and " + on[on.length - 1].first : on.map(q => q.first).join(" and ")) : ""; };
  const menu = [...people].sort((x, y) => x.shown.localeCompare(y.shown)).map(p => ({ id: p.rid, name: p.shown, status: p.state !== "in" ? "Not yet submitted" : M.decidedOf(file, p.id) ? "Decided" : M.placeOf(file, p.id) ? "No topic yet" : waitSay(p) || "To place" }));

  return (
    <Shell>
      <header className="fp-top">
        <div className="fp-titles">
          <h1>{M.FINAL_PREFS_TITLE}{demo ? <span className="fp-pill fp-demo">Demo</span> : null}</h1>
          {sections.length > 1 ? <div className="fp-tabs" role="tablist">{sections.map(s => <button key={s} type="button" role="tab" aria-selected={s === section} className={"fp-tab" + (s === section ? " fp-set" : "")} onClick={() => { setSection(s); pick(""); }}>{s}</button>)}</div> : null}
          <a className="fp-link" href={config.path + "/teams"}>Who is working together</a>
        </div>
        <div className="fp-progress">
          <div className="fp-pbar" role="img" aria-label={inPairs + " in pairs, " + solo + " individual, " + open + " to place, " + out + " not yet submitted"}>
            {inPairs ? <span className="fp-p-pair" style={{ flexGrow: inPairs }} /> : null}
            {solo ? <span className="fp-p-solo" style={{ flexGrow: solo }} /> : null}
            {open ? <span className="fp-p-open" style={{ flexGrow: open }} /> : null}
            {out ? <span className="fp-p-out" style={{ flexGrow: out }} /> : null}
          </div>
          <ul className="fp-legend fp-row">
            <li><i className="fp-dot fp-p-pair" />In pairs<b>{inPairs}</b></li>
            <li><i className="fp-dot fp-p-solo" />Individual<b>{solo}</b></li>
            <li><i className="fp-dot fp-p-open" />To place<b>{open}</b></li>
            <li><i className="fp-dot fp-p-out" />Not yet submitted<b>{out}</b></li>
          </ul>
        </div>
        <div className="fp-tools">
          <StudentPicker people={menu} value={chosen ? chosen.rid : ""} onPick={(rid) => { setWho(rid); pickStudent(rid); }} />
          <button type="button" className="fp-btn" aria-pressed={grades} onClick={() => setGrades(g => !g)}>{grades ? "Hide grades" : "Show grades"}</button>
          {file.released
            ? <button type="button" className="fp-btn fp-released" onClick={() => change(f => ({ ...f, released: false }))}>Released. Take back</button>
            : releasing
            ? <span className="fp-confirm">{decided} of {people.length} decided.<button type="button" className="fp-btn fp-go" onClick={() => { change(f => ({ ...f, released: true })); setReleasing(false); }}>Release to students</button><button type="button" className="fp-btn" onClick={() => setReleasing(false)}>Cancel</button></span>
            : <button type="button" className="fp-btn fp-release" onClick={() => setReleasing(true)}>Release</button>}
          <span className="fp-status" aria-live="polite">{demo ? "" : status}</span>
        </div>
      </header>

      <div className="fp-main">
        <div className="fp-left">
          <Board people={people} file={file} who={chosen ? chosen.id : ""} lit={lit} burst={burst} suggested={sug.pairs} onPick={pick} onDrop={drop} grades={grades} />
          {ask ? (
            <div className="fp-ask" role="alertdialog" aria-label="Pair anyway">
              <Duo a={byId.get(ask.a)} b={byId.get(ask.b)} size={36} />
              <p>{ask.why}</p>
              <button type="button" className="fp-btn fp-go" onClick={() => pair(ask.a, ask.b)}>Pair anyway</button>
              <button type="button" className="fp-btn" onClick={() => setAsk(null)}>Cancel</button>
            </div>
          ) : null}
          <ul className="fp-legend fp-row fp-key">
            <li><i className="fp-line fp-l-t3" />Each other's top choice</li>
            <li><i className="fp-line fp-l-t2" />One top choice, picked back</li>
            <li><i className="fp-line fp-l-t1" />On each other's lists</li>
            <li><i className="fp-line fp-l-oneway" />One-way pick</li>
          </ul>
        </div>
        <aside className="fp-panel">
          {chosen ? (
            <>
              <button type="button" className="fp-btn fp-back" onClick={() => pick("")}>Whole class</button>
              <Student config={config} grades={grades} p={chosen} people={people} file={file} change={change} onPick={pick} onPair={(a, b) => pair(a, b)} onAsk={(a, b) => setAsk({ a, b, why: M.blockOf(byId.get(a), byId.get(b)) })} />
            </>
          ) : (
            <Overview people={people} file={file} sug={sug} onLit={setLit} onPair={pair} onPass={(a, b) => { change(f => M.passOn(f, a, b)); setLit(""); }} onSplit={(id) => change(f => M.splitUp(f, id))} onPick={pick} onPairAll={pairAll} />
          )}
        </aside>
      </div>
    </Shell>
  );
}

function Shell({ children }) {
  return <div className="fp"><style>{CSS}</style><div className="fp-in">{children}</div></div>;
}

// The page keeps its own night palette whatever theme the class wears: the
// faces and the lines are the colour, and they read best on a dark ground.
const CSS = `
.fp{--bg:#0a0f1f;--bg2:#141c3a;--panel:#121934;--card:#1a2346;--card2:#222d58;--line:#2c3866;--ink:#f5f7ff;--dim:#b4bee0;--mute:#8793bd;
  --pair2:#34d399;--pair1:#60a5fa;--solo1:#fbbf24;--solo2:#fb7185;--none:#56618c;
  --t3:#ffd75e;--t2:#c4b5fd;--t1:#7dd3fc;--made:#ffffff;--go:#34d399;--go-ink:#052e1f;--warn:#fb923c;--bad:#f87171;
  font-family:'Outfit',-apple-system,BlinkMacSystemFont,sans-serif;color:var(--ink);
  background:radial-gradient(1100px 720px at 28% 18%,var(--bg2) 0%,var(--bg) 62%);min-height:calc(100vh - 60px);padding:18px 20px 60px;box-sizing:border-box}
.fp *{box-sizing:border-box}
.fp-in{max-width:1560px;margin:0 auto;display:flex;flex-direction:column;gap:14px}
.fp-say{font-size:17px;color:var(--dim);margin:40px 0}
.fp-top{display:grid;grid-template-columns:auto minmax(220px,1fr) auto;gap:14px 28px;align-items:center}
.fp-titles{display:flex;flex-direction:column;gap:8px}
.fp h1{margin:0;font-size:26px;font-weight:600;letter-spacing:-.01em;display:flex;align-items:center;gap:12px}
.fp h2{margin:0;font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--mute)}
.fp-tabs{display:flex;gap:6px}
.fp-tab,.fp-btn{font:inherit;font-size:14px;font-weight:600;min-height:34px;padding:0 14px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer;transition:transform .12s,background .15s,border-color .15s}
.fp-btn:hover,.fp-tab:hover{border-color:var(--dim)}
.fp-btn:active{transform:scale(.96)}
.fp-btn[disabled]{opacity:.35;cursor:default}
.fp-tab.fp-set{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.fp-btn.fp-go{background:var(--go);border-color:var(--go);color:var(--go-ink)}
.fp-btn.fp-go:hover{filter:brightness(1.08)}
.fp-btn.fp-release{background:linear-gradient(135deg,#ffd75e,#fb923c);border:0;color:#2a1600;padding:0 20px}
.fp-btn.fp-released{border-color:var(--go);color:var(--go)}
.fp-btn.fp-solo.fp-set{background:var(--solo1);border-color:var(--solo1);color:#2a1a00}
.fp-btn:focus-visible,.fp-tab:focus-visible,.fp-face:focus-visible,.fp-link:focus-visible,.fp-person:focus-visible,.fp-reason:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.fp-pill{display:inline-flex;align-items:center;font-size:12px;font-weight:600;border-radius:999px;padding:3px 10px;background:var(--w,var(--card2));color:#0a0f1f}
.fp-pill.fp-demo{background:var(--t2)}
.fp-tools{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:flex-end}
.fp-tools .stp select,.fp-tools .stp button{background:var(--card);color:var(--ink);border-color:var(--line);min-height:34px;font-size:14px;border-radius:999px}
.fp-status{font-size:13px;color:var(--mute);min-width:44px}
.fp-confirm{display:inline-flex;align-items:center;gap:8px;font-size:14px;color:var(--dim)}
.fp-progress{display:flex;flex-direction:column;gap:7px;min-width:0}
.fp-pbar,.fp-workbar{display:flex;height:12px;border-radius:999px;overflow:hidden;background:var(--card);gap:2px}
.fp-pbar span{transition:flex-grow .6s cubic-bezier(.2,.8,.2,1);min-width:4px}
.fp-p-pair{background:var(--go)}.fp-p-solo{background:var(--solo1)}.fp-p-open{background:var(--pair1)}.fp-p-out{background:var(--none)}
.fp-workbar{height:26px;border-radius:9px}
.fp-seg{display:grid;place-items:center;font-size:13px;font-weight:600;color:#0a0f1f;background:var(--w);min-width:22px}
.fp-legend{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:5px 16px;font-size:13px;color:var(--dim)}
.fp-legend.fp-row{display:flex;flex-wrap:wrap;gap:4px 18px}
.fp-legend li{display:flex;align-items:center;gap:7px}
.fp-legend b{color:var(--ink);font-weight:600;margin-left:auto;font-variant-numeric:tabular-nums}
.fp-legend.fp-row b{margin-left:2px}
.fp-dot{width:10px;height:10px;border-radius:50%;background:var(--w);flex:none}
.fp-dot.fp-p-pair{background:var(--go)}.fp-dot.fp-p-solo{background:var(--solo1)}.fp-dot.fp-p-open{background:var(--pair1)}.fp-dot.fp-p-out{background:var(--none)}
.fp-w-pair2{--w:var(--pair2)}.fp-w-pair1{--w:var(--pair1)}.fp-w-solo1{--w:var(--solo1)}.fp-w-solo2{--w:var(--solo2)}.fp-w-none{--w:var(--none)}
.fp-key{justify-content:center;padding-top:2px}
.fp-line{width:26px;height:0;border-top:3px solid var(--c);border-radius:2px;flex:none}
.fp-line.fp-l-t3{--c:var(--t3)}.fp-line.fp-l-t2{--c:var(--t2)}.fp-line.fp-l-t1{--c:var(--t1)}.fp-line.fp-l-oneway{--c:var(--dim);border-top-style:dashed;border-top-width:2px}

.fp-main{display:grid;grid-template-columns:minmax(0,1fr) minmax(380px,460px);gap:22px;align-items:start;min-height:calc(100vh - 78px)}
.fp-left{display:flex;flex-direction:column;gap:14px;position:sticky;top:78px;min-width:0}
.fp-ringbox{display:flex;justify-content:center;min-width:0}
.fp-stage{position:relative;flex:none;user-select:none;-webkit-user-select:none}
.fp-lines{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;z-index:2}
.fp-board{position:relative;display:flex;flex-direction:column;gap:26px;user-select:none;-webkit-user-select:none;padding:6px 4px 10px}
.fp-zone{display:flex;flex-direction:column;gap:12px}
.fp-zone h2{display:flex;align-items:center;gap:8px}
.fp-zone h2 b{font-weight:600;color:var(--dim);letter-spacing:0}
.fp-zbody{display:flex;flex-wrap:wrap;gap:18px 20px}
.fp-loose .fp-zbody{gap:20px 26px}
.fp-two{display:flex;gap:12px;padding:12px 16px 10px;border-radius:26px;border:2px dashed var(--c);background:color-mix(in srgb,var(--c) 9%,transparent);transition:background .2s,box-shadow .2s}
.fp-two-made{--c:var(--go);border-style:solid;background:color-mix(in srgb,var(--go) 14%,transparent);box-shadow:0 0 22px color-mix(in srgb,var(--go) 30%,transparent)}
.fp-two-lit{background:color-mix(in srgb,var(--c) 26%,transparent);box-shadow:0 0 30px color-mix(in srgb,var(--c) 55%,transparent)}
.fp-cell{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:76px;transition:opacity .3s}
.fp-cell.fp-dim .fp-face{opacity:.22}.fp-cell.fp-dim .fp-cname{opacity:.62}
.fp-cname{font-size:14px;font-weight:500;color:var(--dim);white-space:nowrap}
.fp-cell.fp-sel .fp-cname{color:var(--ink);font-weight:600}
.fp-orbit{fill:none;stroke:var(--line);stroke-width:1;stroke-dasharray:2 7;opacity:.7}
.fp-l{fill:none;stroke:var(--c);stroke-linecap:round;animation:fp-draw .7s ease both}
.fp-l-t3{--c:var(--t3);stroke-width:3}.fp-l-t2{--c:var(--t2);stroke-width:2.2}.fp-l-t1{--c:var(--t1);stroke-width:1.6}
.fp-l-faint{opacity:.2}
.fp-l-sug{opacity:.95;filter:drop-shadow(0 0 5px var(--c))}
.fp-l-strong{opacity:1;stroke-width:3.6;filter:drop-shadow(0 0 7px var(--c))}
.fp-l-lit{stroke-width:5}
.fp-l-hush{opacity:.06}
.fp-l-pair{--c:var(--made);stroke-width:5;filter:drop-shadow(0 0 8px var(--go))}
.fp-l-pair.fp-l-near{stroke-width:14;opacity:.9}
.fp-l-out{--c:var(--dim);stroke-width:1.8;stroke-dasharray:5 6}
.fp text.fp-ltext{font-size:12.5px;font-weight:600;text-anchor:middle;dominant-baseline:middle;fill:var(--c);stroke:var(--bg);stroke-width:5px;paint-order:stroke;stroke-linejoin:round;filter:none;stroke-dasharray:none;opacity:1;animation:fp-draw .7s ease both}
.fp-l-in{--c:var(--mute);stroke-width:1.4;stroke-dasharray:2 6}
.fp-l-drag{--c:var(--dim);stroke-width:3;stroke-dasharray:6 7;animation:none}
.fp-l-clean{--c:var(--go);stroke-dasharray:none;filter:drop-shadow(0 0 8px var(--go))}
.fp-l-warn{--c:var(--warn)}
@keyframes fp-draw{from{opacity:0}}
.fp-face{position:relative;border-radius:50%;padding:0;border:0;background:var(--w);cursor:grab;display:grid;place-items:center;touch-action:none;
  box-shadow:0 0 0 0 transparent,0 6px 18px rgba(0,0,0,.45);transition:transform .18s,opacity .3s,box-shadow .25s}
.fp-face:hover{transform:scale(1.1);z-index:3}
.fp-face.fp-w-none{background:transparent;box-shadow:inset 0 0 0 2px var(--none)}
.fp-face.fp-w-none .fp-disc{filter:grayscale(1) brightness(.6)}
.fp-face.fp-sel{transform:scale(1.22);z-index:4;box-shadow:0 0 0 4px var(--bg),0 0 0 7px var(--w),0 0 34px var(--w)}
.fp-face.fp-pair{box-shadow:0 0 0 3px var(--bg),0 0 0 5px var(--made),0 0 18px var(--go)}
.fp-face.fp-solo{box-shadow:0 0 0 3px var(--bg),0 0 0 5px var(--solo1)}
.fp-face.fp-dim,.fp-label.fp-dim{opacity:.2}
.fp-face.fp-target{transform:scale(1.25);box-shadow:0 0 0 4px var(--bg),0 0 0 8px var(--go),0 0 40px var(--go);z-index:4}
.fp-face.fp-target.fp-warn{box-shadow:0 0 0 4px var(--bg),0 0 0 8px var(--warn),0 0 40px var(--warn)}
.fp-face.fp-lift{opacity:.35}
.fp-face.fp-burst{animation:fp-burst 1s cubic-bezier(.2,.9,.2,1)}
@keyframes fp-burst{0%{transform:scale(1)}25%{transform:scale(1.45);box-shadow:0 0 0 6px var(--bg),0 0 0 12px var(--go),0 0 70px 10px var(--go)}100%{transform:scale(1)}}
.fp-disc{border-radius:50%;overflow:hidden;display:grid;place-items:center;font-weight:600;color:#fff;flex:none;pointer-events:none}
.fp-disc img{width:100%;height:100%;object-fit:cover;display:block}
.fp-tick{position:absolute;right:-3px;bottom:-3px;min-width:20px;height:20px;border-radius:999px;background:var(--go);color:var(--go-ink);font-size:12px;font-weight:700;display:grid;place-items:center;box-shadow:0 0 0 2px var(--bg)}
.fp-grade{position:absolute;left:-3px;top:-3px;min-width:22px;height:22px;padding:0 5px;border-radius:999px;background:var(--card2);color:var(--ink);font-size:12px;font-weight:700;display:grid;place-items:center;box-shadow:0 0 0 2px var(--bg)}
.fp-grade.fp-bad{background:var(--bad);color:#2a0606;box-shadow:0 0 0 2px var(--bg),0 0 14px var(--bad)}
.fp-pill.fp-gpill{background:var(--card2);color:var(--ink)}.fp-pill.fp-gpill.fp-bad{background:var(--bad);color:#2a0606}
.fp-badsay{color:var(--bad);font-weight:600}
.fp-label{position:absolute;transform:translate(-50%,-50%);font-size:12.5px;font-weight:500;color:var(--dim);white-space:nowrap;pointer-events:none;transition:left .75s cubic-bezier(.2,.85,.2,1),top .75s cubic-bezier(.2,.85,.2,1),opacity .3s}
.fp-label.fp-sel{color:var(--ink);font-weight:600}
.fp-ghost{position:absolute;display:block;transform:translate(-50%,-50%) scale(1.1);pointer-events:none;z-index:9;border-radius:50%;box-shadow:0 16px 40px rgba(0,0,0,.6);opacity:.95}
.fp-ask{position:sticky;bottom:24px;align-self:center;width:fit-content;max-width:92%;z-index:8;box-shadow:0 18px 50px rgba(0,0,0,.6);display:flex;align-items:center;gap:12px;background:var(--card2);border:1px solid var(--warn);border-radius:16px;padding:10px 14px;animation:fp-rise .25s ease both}
.fp-ask p{margin:0;font-size:15px}
@keyframes fp-rise{from{opacity:0;transform:translateY(8px)}}

.fp-panel{background:color-mix(in srgb,var(--panel) 88%,transparent);border:1px solid var(--line);border-radius:22px;padding:18px;display:flex;flex-direction:column;gap:14px;backdrop-filter:blur(8px);min-width:0;position:sticky;top:78px;max-height:calc(100vh - 150px);overflow-y:auto}
.fp-over,.fp-student{display:flex;flex-direction:column;gap:16px;animation:fp-rise .3s ease both}
.fp-block{display:flex;flex-direction:column;gap:9px}
.fp-bhead{display:flex;justify-content:space-between;align-items:center;gap:10px;min-height:30px}
.fp-count{font-size:13px;color:var(--dim)}
.fp-back{align-self:flex-start}
.fp-sug{display:flex;gap:12px;align-items:center;background:var(--card);border-radius:16px;padding:12px;border-left:4px solid var(--c,var(--line));transition:background .15s,transform .15s}
.fp-sug:hover{background:var(--card2)}
.fp-tie3{--c:var(--t3)}.fp-tie2{--c:var(--t2)}.fp-tie1{--c:var(--t1)}
.fp-made{--c:var(--go)}
.fp-oneway{--c:var(--none)}
.fp-sugmain{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}
.fp-names{margin:0;font-size:16px;font-weight:600;line-height:1.25;display:flex;flex-wrap:wrap;gap:0 6px;align-items:baseline}
.fp-names>span{color:var(--mute);font-weight:400}
.fp-names>span.fp-star,.fp-star{font-size:11.5px;font-weight:600;color:#2a1a00;background:var(--t3);border-radius:999px;padding:2px 8px}
.fp-why{margin:0;font-size:14px;line-height:1.4;color:var(--dim)}
.fp-build{color:var(--t1)}
.fp-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:3px}
.fp-duo{display:inline-flex;flex:none}
.fp-mini{display:inline-grid;place-items:center;border-radius:50%;padding:3px;background:var(--w);border:0;flex:none;cursor:default}
button.fp-mini{cursor:pointer}
.fp-mini.fp-second{margin-left:-12px;box-shadow:-3px 0 0 var(--card)}
.fp-mini.fp-big{padding:4px;box-shadow:0 0 30px color-mix(in srgb,var(--w) 55%,transparent)}
.fp-link{font:inherit;color:var(--ink);background:none;border:0;padding:0;cursor:pointer;text-decoration:underline;text-decoration-color:var(--line);text-underline-offset:3px;font-weight:600}
.fp-link:hover{text-decoration-color:var(--ink)}
.fp-chips{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
.fp-person{font:inherit;font-size:13.5px;color:var(--ink);display:inline-flex;align-items:center;gap:7px;background:var(--card);border:1px solid var(--line);border-radius:999px;padding:3px 12px 3px 3px;cursor:pointer}
.fp-person.fp-off{color:var(--mute);cursor:default}
.fp-person.fp-off .fp-disc{filter:grayscale(1) brightness(.7)}
.fp-k{font-size:12px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}
.fp-hero{display:flex;gap:16px;align-items:center}
.fp-name{font-size:25px!important;font-weight:600!important;letter-spacing:-.01em!important;text-transform:none!important;color:var(--ink)!important;margin:0 0 6px}
.fp-name a{color:inherit}
.fp-sub{margin:0;display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:13.5px;color:var(--dim)}
.fp-pick{display:flex;gap:11px;align-items:center;padding:8px 10px;border-radius:14px;border:1px dashed var(--line)}
.fp-pick.fp-mutual{border:1px solid color-mix(in srgb,var(--t3) 60%,transparent);background:color-mix(in srgb,var(--t3) 7%,transparent)}
.fp-by{padding-top:2px}
.fp-topic{position:relative;background:var(--card);border:1.5px solid var(--line);border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:8px;transition:background .3s,border-color .3s}
.fp-topic.fp-on{background:color-mix(in srgb,var(--go) 16%,var(--card));border-color:var(--go)}
.fp-ttl{margin:0;font-size:18px;font-weight:600;line-height:1.3;overflow-wrap:anywhere;padding-right:96px}
.fp-ttl.fp-small{font-size:15px;padding:0}
.fp-pickset{display:flex;flex-direction:column;gap:6px}.fp-theirs.fp-of{border-color:var(--line);margin-left:20px}
.fp-part{margin:0;font-size:14px;line-height:1.45;color:var(--dim);display:flex;flex-direction:column;gap:2px;white-space:pre-wrap;overflow-wrap:anywhere}
.fp-asks{margin:0;padding-left:18px;font-size:14px;line-height:1.45;color:var(--dim)}
.fp-said{margin:0;font-size:13px;color:var(--warn)}
.fp-stamp{position:absolute;top:12px;right:12px;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--go);border:2px solid var(--go);border-radius:8px;padding:2px 8px;transform:rotate(-6deg);animation:fp-stamp .45s cubic-bezier(.2,1.6,.4,1) both}
@keyframes fp-stamp{from{opacity:0;transform:rotate(-18deg) scale(2.4)}}
.fp-shake{animation:fp-shake .4s}
@keyframes fp-shake{25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}
.fp-theirs{display:flex;flex-direction:column;gap:5px;padding:10px 14px;border-radius:14px;border:1px dashed var(--go)}
.fp-reasons{display:flex;flex-wrap:wrap;gap:6px}
.fp-reason{font:inherit;font-size:13px;color:var(--dim);background:transparent;border:1px solid var(--line);border-radius:999px;padding:4px 11px;cursor:pointer}
.fp-reason.fp-set{background:var(--warn);border-color:var(--warn);color:#2a1200;font-weight:600}
.fp-reasons input{font:inherit;font-size:13px;color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:999px;padding:4px 12px;min-width:150px}
.fp-reasons input::placeholder{color:var(--mute)}
.fp-strength{font-size:13.5px;font-weight:600;border-radius:999px;padding:5px 13px;color:hsl(var(--h) 90% 82%);background:hsl(var(--h) 60% 22%);border:1px solid hsl(var(--h) 60% 38%)}
.fp-site{display:flex;gap:12px;align-items:flex-start;padding:4px 0}
.fp-sitemark{width:38px;height:38px;border-radius:11px;display:grid;place-items:center;font-weight:700;font-size:17px;color:#fff;background:linear-gradient(135deg,hsl(var(--h) 70% 52%),hsl(calc(var(--h) + 50) 70% 36%));flex:none}
@media (max-width:1080px){.fp-panel{position:static;max-height:none;overflow:visible}.fp-main{grid-template-columns:1fr;min-height:0}.fp-left{position:relative;top:0}.fp-top{grid-template-columns:1fr}.fp-tools{justify-content:flex-start}}
@media (prefers-reduced-motion:reduce){.fp *{animation:none!important;transition:none!important}}
`;
