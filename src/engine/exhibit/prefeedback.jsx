// The review of final project pre-production, as two screens: the card a team
// reads at the top of the builder, and Claude's read with his notes and calls
// above each team on the review page. The rules are in premodel.js.
//
// Andrew, 2026-12-03, asked for what the audio story pre-production got: his
// feedback "very nicely on the top of the page for them on their next
// assignment". So the card is that card (audiostory/feedback.jsx): his note,
// the things to work on, then a mark and the team's own words for each part.
// No sentence of Claude's read of the team is on the card. The things to work
// on are Claude's draft until he edits them ("I draft them, you edit before
// anything goes out"), and nothing reaches a team before he presses Send
// feedback or Approve.

import { useEffect, useRef, useState } from "react";
import { NoteBody, FEEDBACK_CSS } from "../audiostory/note.jsx";
import { Rate, REVIEW_CSS } from "../audiostory/prepages.jsx";
import { Avatar } from "../Face.jsx";
import { Btn, Chip } from "../portal/bits.jsx";
import { asksOf, PART_SAY, OUTLINE_DUE } from "./model.js";
import { checksOf, PRE_GROUPS, SOURCE_LINES, SOURCE_SAY, PRE_GRADES, MORAL_REMINDER, feedbackOf, okOf, workOf, gradeFor } from "./premodel.js";
import { savePre } from "./client.js";

const PF_CSS = `
.pf{container-type:inline-size;margin:0 0 22px;text-align:left;color:var(--text-primary,#1c1917);font-family:var(--font-body,'Outfit',-apple-system,BlinkMacSystemFont,sans-serif)}
.pf .afb-rows{display:flex;flex-direction:column;gap:16px;padding-top:0;padding-bottom:20px}
.pf .afb-keep{margin:0}
.pf-state{margin:0 -24px;padding:12px 24px;font-size:17px;font-weight:600}
.pf-state.yes{background:var(--pt-done);color:var(--pt-done-ink)}
.pf-state.wait{background:var(--pt-due);color:var(--pt-due-ink)}
.pf .afb-from{margin-top:-16px}
.pf-g{margin:8px 0 -6px}
.pf-tiles{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}
.pf-list{margin:0;padding-left:20px;font-size:16px;line-height:1.5}
.pf-remind{background:var(--pt-dr);color:var(--pt-dr-ink)}
.pf-remind .apr-pl{color:var(--pt-dr-ink)}
.pf-needs{margin:0;font-size:16px;line-height:1.5;color:var(--text-secondary,#57534e);max-width:66ch}
@container (max-width:700px){ .pf .afb-top{padding:4px 16px} .pf .afb-rows{padding:0 16px 16px} .pf .afb-from{grid-template-columns:1fr;margin-left:-16px;margin-right:-16px;padding:16px} .pf-state{margin:0 -16px;padding:12px 16px} .pf .afb-h2{font-size:20px} }
`;

function Tile({ t }) {
  return (
    <div className={"afb-tile " + (t.reminder ? "pf-remind" : t.ok ? "afb-yes" : "afb-could")}>
      <div className="afb-tile-top"><h3 className="apr-pl">{t.name}</h3>{t.reminder ? null : <Rate ok={t.ok} />}</div>
      {t.reminder ? <p className="afb-tile-say">{t.reminder}</p> : null}
      {t.list ? <ul className="pf-list">{t.list.map((x, i) => <li key={i}>{x}</li>)}</ul> : null}
      {t.quote ? <p className="afb-tile-q">{"“"}<mark>{t.quote}</mark>{"”"}</p> : null}
      {t.say ? <p className="afb-tile-say">{t.say}</p> : null}
    </div>
  );
}

/** The card a team reads. `fb` is feedbackOf(...) from premodel.js. */
export function PreCard({ fb, headline = "", fixed = false }) {
  const [open, setOpen] = useState(() => { try { return localStorage.getItem("final-pre-feedback") !== "hidden"; } catch { return true; } });
  if (!fb) return null;
  const fold = () => { const next = !open; setOpen(next); try { localStorage.setItem("final-pre-feedback", next ? "open" : "hidden"); } catch { /* the fold is a convenience */ } };
  const shown = fixed || open;
  const note = [fb.note, fb.work].filter(Boolean).join("\n\n");
  return (
    <section className="afb-card pf" aria-labelledby="pf-h2">
      <style>{REVIEW_CSS + FEEDBACK_CSS + PF_CSS}</style>
      <div className="afb-top">
        <h2 id="pf-h2" className="afb-h2">{headline ? <>Feedback on <span className="afb-idea">{headline}</span></> : "Feedback on your pre-production"}</h2>
        {fixed ? null : <button type="button" className="afb-fold" aria-expanded={open} onClick={fold}>{open ? "Hide" : "Show"}</button>}
      </div>
      {shown ? (
        <div className="afb-rows">
          <p className={"pf-state " + (fb.approved ? "yes" : "wait")}>{fb.approved ? "Approved. The rest of the builder is open." : "Not approved yet. Update your pre-production and submit again."}</p>
          {note ? <div className="afb-from"><h3 className="apr-pl">From Dr. Ishak</h3><NoteBody note={note} work="Things to work on" /></div> : null}
          <p className="afb-keep">{fb.keep}</p>
          {PRE_GROUPS.map(([g, name]) => {
            const tiles = fb.tiles.filter(t => t.group === g);
            if (!tiles.length && g !== "src") return null;
            return (
              <div key={g} style={{ display: "contents" }}>
                <h3 className="apr-pl pf-g">{name}</h3>
                <div className="pf-tiles">
                  {tiles.map(t => <Tile key={t.k} t={t.k === "pages" && fb.few ? { ...t, say: [fb.few, t.say].filter(Boolean).join(" ") } : t} />)}
                  {g === "src" ? <div className="afb-tile pf-remind"><div className="afb-tile-top"><h3 className="apr-pl">Sources</h3></div><p className="afb-tile-say">{fb.sources}</p></div> : null}
                </div>
              </div>
            );
          })}
          {fb.needs ? <p className="pf-needs">{fb.needs}</p> : null}
        </div>
      ) : null}
    </section>
  );
}

// ─── his side ───

const PR_CSS = `
.pr{display:flex;flex-direction:column;gap:14px;padding:16px;border-radius:14px;background:var(--surface-page,#fafaf9);box-shadow:0 0 0 1px var(--line-strong,#e3ded8);margin:6px 0;min-width:0}
.pr .apr-v{font-size:15px;font-weight:700;white-space:nowrap}
.pr-top{display:flex;flex-wrap:wrap;gap:12px 16px;align-items:center}
.pr-faces{display:flex;gap:8px}
.pr-h{margin:0;font-size:17px;font-weight:700;line-height:1.3}
.pr-p{margin:0;font-size:16px;line-height:1.5;max-width:74ch;white-space:pre-wrap;overflow-wrap:anywhere}
.pr-sub{margin:0;font-size:15px;line-height:1.45;color:var(--text-secondary,#57534e);overflow-wrap:anywhere}
.pr-tiles{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(270px,1fr))}
.pr-tile{display:flex;flex-direction:column;gap:8px;padding:12px 14px;border-radius:12px;min-width:0;background:var(--surface-card,#fff);box-shadow:0 0 0 1px var(--line-soft,#f0edea)}
.pr-tile.yes{background:var(--pt-done);box-shadow:none}
.pr-tile.could{background:var(--pt-due);box-shadow:none}
.pr-tile-top{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;justify-content:space-between}
.pr-q{margin:0;font-size:15px;line-height:1.45;overflow-wrap:anywhere}
.pr-why{margin:0;font-size:15px;line-height:1.45;font-weight:600;overflow-wrap:anywhere}
.pr-calls{display:flex;flex-wrap:wrap;gap:6px}
.pr-calls .pt-chip{min-height:34px;font-size:14px;padding:0 12px}
.pr-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
@media (max-width:860px){ .pr-two{grid-template-columns:1fr} }
.pr-lab{display:flex;flex-direction:column;gap:6px;font-size:15px;font-weight:600}
.pr-lab textarea{min-height:150px;font-weight:400}
.pr-lab input{font-weight:400;min-height:38px;font-size:15px}
.pr-acts{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center}
.pr-acts select{min-height:40px;width:auto}
.pr-said{font-size:15px;font-weight:600}
.pr-sum{border-collapse:collapse;font-size:16px;background:var(--surface-card,#fff);border-radius:12px;box-shadow:0 0 0 1px var(--line-strong,#e3ded8);overflow:hidden}
.pr-sum th,.pr-sum td{text-align:left;padding:8px 16px;border-bottom:1px solid var(--line-soft,#f0edea)}
.pr-sum td.n,.pr-sum th.n{text-align:right;font-variant-numeric:tabular-nums}
.pr-sum tr:last-child td{border-bottom:0}
`;
const stamp = (t) => (t ? new Date(t).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "");
const FIELD_SAY = { headline: "Headline", summary: "Summary", topic: "Topic", way: "Kind of project", part: PART_SAY, pages: "Pages" };

// What the team has changed since the read was made, by field: [label, before, now].
function changedSince(c, read) {
  const snap = read?.snap;
  if (!snap) return [];
  const now = { headline: c.headline || "", summary: c.summary || "", topic: [c.topic?.text, c.topic?.change].filter(Boolean).join(" | "), way: c.way || "", part: c.part || "",
    pages: (c.pages || []).filter(p => p.name || p.plan).map(p => (p.name || "") + ": " + (p.plan || "")).join("\n") };
  for (const [k] of asksOf(c.cls)) now["q_" + k] = c.asks?.["q_" + k] || "";
  const say = (k) => FIELD_SAY[k] || (asksOf(c.cls).find(([a]) => "q_" + a === k) || [])[1] || k;
  return Object.keys(snap).filter(k => String(snap[k] || "").trim() !== String(now[k] ?? "").trim()).map(k => [say(k), snap[k], now[k] ?? ""]);
}

/** Claude's read of one team, his notes and calls, and the two presses. Sits above the team's work on the review page. */
export function PreRead({ config, c, read, pre: saved, grades = {}, photos = {}, approved, onDone }) {
  const [pre, setPre] = useState(saved || {});
  const [said, setSaid] = useState(""), [busy, setBusy] = useState(false), [show, setShow] = useState(false);
  const [grade, setGrade] = useState(saved?.grade || gradeFor(c.handedFirst || c.handed, OUTLINE_DUE));
  const timer = useRef(null), waiting = useRef({});
  useEffect(() => () => clearTimeout(timer.current), []);
  const send = async (change, after) => {
    setBusy(true); setSaid("Saving");
    try { const out = await savePre(config.id, { id: c.id, ...change }); setPre(out.pre); setSaid(out.said || after || "Saved"); if (change.approve || change.send || change.unsend) onDone && onDone(out); }
    catch (e) { setSaid(e.message); }
    setBusy(false);
  };
  // Typing saves a moment after the last key; a press saves at once.
  const later = (change) => { waiting.current = { ...waiting.current, ...change, ...(change.his ? { his: { ...(waiting.current.his || {}), ...change.his } } : {}) }; setSaid("Saving"); clearTimeout(timer.current); timer.current = setTimeout(() => { const w = waiting.current; waiting.current = {}; send(w); }, 800); };
  const flush = () => { clearTimeout(timer.current); const w = waiting.current; waiting.current = {}; return w; };
  const call = (k, ok) => { const cur = pre.his?.[k] || {}; const his = { ...cur }; if (cur.ok === ok) delete his.ok; else his.ok = ok; setPre(p => ({ ...p, his: { ...(p.his || {}), [k]: his } })); send({ ...flush(), his: { [k]: his } }); };
  const sayOf = (k, text) => { const his = { ...(pre.his?.[k] || {}), say: text }; setPre(p => ({ ...p, his: { ...(p.his || {}), [k]: his } })); later({ his: { [k]: his } }); };
  const names = c.names || [];
  const changed = changedSince(c, read);
  const src = pre.src || read?.sources || "none";
  const fb = feedbackOf(c.cls, read, pre, { approved, pages: c.way === "exhibit" ? (c.pages || []).filter(p => p.name).length : null });
  return (
    <div className="pr">
      <style>{PR_CSS}</style>
      <div className="pr-top">
        <span className="pr-faces">{names.map(n => <Avatar key={n} profile={{ avatar: photos[n] }} name={n} accent={config.accent} size={56} />)}</span>
        <span className="pr-h">{approved ? "Approved, builder open" + (pre.grade ? ", graded " + ((PRE_GRADES.find(([b]) => b === pre.grade) || [])[1] || pre.grade) : "") : pre.sent ? "Feedback sent " + stamp(pre.sent) + ", not approved" : read ? "Read, nothing sent" : "Not read yet"}</span>
      </div>
      {names.map(n => <p className="pr-sub" key={n}><b>{n}, grades so far.</b> {(grades[n] || []).length ? grades[n].map(g => g.title + " " + g.letter).join("; ") : "None released."}</p>)}
      {read?.mine?.good ? <div><h4 className="pr-h">My read</h4><p className="pr-p">{read.mine.good}</p></div> : null}
      {(read?.mine?.flags || []).length ? <p className="pr-p"><b>For your eyes only.</b> {read.mine.flags.join(" ")}</p> : null}
      {changed.length ? <div><h4 className="pr-h">Changed since my read</h4>{changed.map(([say, was, now]) => <p className="pr-sub" key={say}><b>{say}</b> Was: {was || "(blank)"} Now: {now || "(blank)"}</p>)}</div> : null}
      {read ? <>
        <div className="pr-tiles">
          {checksOf(c.cls).filter(k => read.checks?.[k.k]).map(k => { const r = read.checks[k.k], ok = okOf(read, pre, k.k), his = pre.his?.[k.k] || {};
            return <div className={"pr-tile " + (ok ? "yes" : "could")} key={k.k}>
              <div className="pr-tile-top"><h4 className="pr-h">{k.name}</h4><Rate ok={ok} /></div>
              {r.list ? <p className="pr-q">{r.list.join(" · ")}</p> : null}
              {r.quote ? <p className="pr-q">{"“" + r.quote + "”"}</p> : null}
              {r.why ? <p className="pr-why">{r.why}</p> : null}
              {k.k === "moral" && !ok ? <p className="pr-q">They get the reminder: {MORAL_REMINDER}</p> : null}
              <div className="pr-calls"><Chip on={his.ok === true} onClick={() => call(k.k, true)}>Works</Chip><Chip on={his.ok === false} onClick={() => call(k.k, false)}>Doesn't work</Chip></div>
              <label className="pr-lab"><span className="pr-sub">One sentence from you, shown on their card</span><input className="pt-field" type="text" value={his.say || ""} onChange={e => sayOf(k.k, e.target.value)} /></label>
            </div>; })}
        </div>
        <div><h4 className="pr-h">Sources</h4><p className="pr-sub">{read.sourcesWhy || ""}</p>
          <div className="pr-calls" style={{ marginTop: 6 }}>{Object.keys(SOURCE_LINES).map(k => <Chip key={k} on={src === k} onClick={() => { setPre(p => ({ ...p, src: k })); send({ ...flush(), src: k }); }}>{SOURCE_SAY[k]}</Chip>)}</div>
          <p className="pr-sub" style={{ marginTop: 6 }}>They read: {SOURCE_LINES[src]}</p></div>
      </> : null}
      <div className="pr-two">
        <label className="pr-lab">Your note to this team<textarea className="pt-field" value={pre.note || ""} onChange={e => { const v = e.target.value; setPre(p => ({ ...p, note: v })); later({ note: v }); }} /></label>
        <label className="pr-lab">Things to work on{typeof pre.work === "string" ? "" : " (my draft)"}<textarea className="pt-field" value={workOf(read, pre)} onChange={e => { const v = e.target.value; setPre(p => ({ ...p, work: v })); later({ work: v }); }} /></label>
      </div>
      <div className="pr-acts">
        <Chip on={show} onClick={() => setShow(x => !x)}>See their card</Chip>
        <Btn kind="plain" disabled={busy} onClick={() => send({ ...flush(), send: true }, "Feedback sent. They stay on pre-production.")}>{pre.sent ? "Send again" : "Send feedback, not approved"}</Btn>
        <label className="pr-sub">Grade <select className="pt-field" value={grade} onChange={e => setGrade(e.target.value)}>{PRE_GRADES.map(([b, say]) => <option key={b} value={b}>{say}</option>)}</select></label>
        <Btn disabled={busy} onClick={() => send({ ...flush(), approve: true, grade }, "Approved. Their builder is open and the grade is released.")}>{approved ? "Approve again" : "Approve"}</Btn>
        <span className="pr-said" role="status">{said}</span>
      </div>
      {show ? <PreCard fb={fb} headline={c.headline} fixed /> : null}
    </div>
  );
}

/** Each check across the teams read so far, as a table. Andrew said yes to a class summary to talk from. */
export function PreSummary({ cls, cards, reads, pre }) {
  const read = cards.filter(c => reads[c.id]);
  if (!read.length) return null;
  const rows = checksOf(cls).map(k => { const has = read.filter(c => reads[c.id].checks?.[k.k]); const yes = has.filter(c => okOf(reads[c.id], pre[c.id], k.k)).length; return [k.name, yes, has.length - yes]; }).filter(r => r[1] + r[2] > 0);
  const srcs = Object.keys(SOURCE_LINES).map(k => [SOURCE_SAY[k], read.filter(c => (pre[c.id]?.src || reads[c.id].sources || "none") === k).length]);
  return (
    <>
      <style>{PR_CSS}</style>
      <table className="pr-sum">
        <thead><tr><th>Check</th><th className="n">Yes</th><th className="n">Could be better</th></tr></thead>
        <tbody>{rows.map(([name, yes, no]) => <tr key={name}><td>{name}</td><td className="n">{yes}</td><td className="n">{no}</td></tr>)}</tbody>
      </table>
      <p className="pt-sub">Sources: {srcs.map(([say, n]) => say.toLowerCase() + " " + n).join(", ")}.</p>
    </>
  );
}
