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
import { Rate, Bars, REVIEW_CSS } from "../audiostory/prepages.jsx";
import { Avatar } from "../Face.jsx";
import { Btn, Chip } from "../portal/bits.jsx";
import { asksOf, PART_SAY, OUTLINE_DUE } from "./model.js";
import { checksOf, PRE_GROUPS, SOURCE_LINES, SOURCE_SAY, PRE_GRADES, MORAL_REMINDER, feedbackOf, okOf, workOf, gradeFor } from "./premodel.js";
import { savePre } from "./client.js";

const PF_CSS = `
.pf{container-type:inline-size;margin:0 0 22px;text-align:left;color:var(--text-primary,#1c1917);font-family:var(--font-body,'Outfit',-apple-system,BlinkMacSystemFont,sans-serif)}
.pf-state{margin:0 -24px;padding:12px 24px;font-size:17px;font-weight:600}
.pf-state.yes{background:var(--pt-done);color:var(--pt-done-ink)}
.pf-state.wait{background:var(--pt-due);color:var(--pt-due-ink)}
.pf-list{margin:0;padding-left:20px;font-size:16px;line-height:1.5}
.pf-remind{background:var(--pt-dr);color:var(--pt-dr-ink)}
.pf-remind .apr-pl{color:var(--pt-dr-ink)}
.pf .afb-tiles:last-of-type{padding-bottom:18px}
@container (max-width:700px){ .pf-state{margin:0 -16px;padding:12px 16px} .pf .afb-h2{font-size:20px} }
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
        <div className="afb-rows apr-read">
          <p className={"pf-state " + (fb.approved ? "yes" : "wait")}>{fb.approved ? "Approved. The rest of the builder is open." : "Not approved yet. Update your pre-production and submit again."}</p>
          {note ? <div className="afb-from"><h3 className="apr-pl">From Dr. Ishak</h3><NoteBody note={note} work="Things to work on" /></div> : null}
          <p className="afb-keep">{fb.keep}</p>
          {PRE_GROUPS.map(([g]) => {
            const tiles = fb.tiles.filter(t => t.group === g);
            const n = tiles.length + (g === "src" ? 1 : 0);
            if (!n) return null;
            return (
              <div key={g} className={"afb-tiles " + (n === 4 ? "afb-four" : "afb-three")} style={n === 4 ? { paddingBottom: 0 } : undefined}>
                {tiles.map(t => <Tile key={t.k} t={t.k === "pages" && fb.few ? { ...t, say: [fb.few, t.say].filter(Boolean).join(" ") } : t} />)}
                {g === "src" ? <div className="afb-tile pf-remind"><div className="afb-tile-top"><h3 className="apr-pl">Sources</h3></div><p className="afb-tile-say">{fb.sources}</p></div> : null}
              </div>
            );
          })}
          {fb.needs ? <p className="afb-keep">{fb.needs}</p> : null}
        </div>
      ) : null}
    </section>
  );
}

// ─── his side ───

// His side is the audio pre-production review's page (audiostory/prepages.jsx):
// the card's head, his notes, then Claude's read as ruled rows with the mark on
// the left and the team's words on the right, then the team's work as written.
// Andrew, 2026-12-03: "you should be using the same template style each time,"
// and of small gray text, "i am banning it. never again." So every class here
// is that page's, and no line is written in the secondary ink.
const PR_CSS = `
.pr-faces{display:flex;gap:8px}
.pr .afb-card{max-width:860px}
.pr .afb-from{margin:0}
.pr-grades{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.pr-who{font-size:17px;font-weight:700;margin-right:4px}
.pr-g{box-shadow:0 0 0 1.5px currentColor;display:inline-flex;align-items:center;gap:10px;min-height:36px;padding:0 14px;border-radius:999px;font-size:16px;font-weight:500;background:var(--pt-done);color:var(--pt-done-ink)}
.pr-g b{font-weight:700;font-size:17px}
.pr-g.mid{background:var(--pt-due);color:var(--pt-due-ink)}
.pr-g.low{background:var(--pt-late);color:var(--pt-late-ink)}
.pr .apr-bars thead th,.pr .apr-bars caption{font-size:16px;font-weight:700;letter-spacing:0;text-transform:none;color:var(--text-primary)}
.pr .apr-v{font-size:16px}
.pr .apr-row .apr-main label{display:flex;flex-direction:column;gap:6px;font-size:16px;font-weight:600;color:var(--text-primary)}
.pr-ink,.aic .pr-ink{color:var(--text-primary);font-size:17px;line-height:1.5}
.aic .apr-note.pr-one{max-width:780px;min-height:44px;resize:none}
.aic .apr-note.pr-pick{width:auto;min-height:44px;padding:0 14px}
.pr .pr-acts{display:flex;flex-direction:row;flex-wrap:wrap;justify-content:flex-start;gap:10px 14px;align-items:center}
.pr-work{display:flex;flex-direction:column;gap:10px;font-size:17px;line-height:1.5}
.pr-work .pt-text{font-size:17px;color:var(--text-primary)}
`;
// A team's words with the picked phrases marked. A phrase that is no longer in the words marks nothing.
function marked(text, picks) {
  const s = String(text || "").trim();
  const spans = (picks || []).map(q => [s.indexOf(q), q.length]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0]);
  const out = []; let at = 0;
  for (const [i, n] of spans) { if (i < at) continue; if (i > at) out.push(s.slice(at, i)); out.push(<mark className="apr-hl apr-meets" key={i}>{s.slice(i, i + n)}</mark>); at = i + n; }
  if (at < s.length) out.push(s.slice(at));
  return out;
}
const toneOf = (letter) => { const l = String(letter || "").trim().toLowerCase(); return /^a|^complete$/.test(l) ? "" : /^[bc]|late/.test(l) ? "mid" : "low"; };
const stamp =(t) => (t ? new Date(t).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "");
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
export function PreRead({ config, c, read, pre: saved, grades = {}, photos = {}, approved, onDone, children }) {
  const [pre, setPre] = useState(saved || {});
  const [said, setSaid] = useState(""), [busy, setBusy] = useState(false), [show, setShow] = useState(false), [edit, setEdit] = useState(false);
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
  const first = names.map(n => n.split(" ")[0]).join(" and ");
  const checks = read ? checksOf(c.cls).filter(k => read.checks?.[k.k]) : [];
  const yes = checks.filter(k => okOf(read, pre, k.k)).length;
  const state = approved ? "Approved, builder open" + (pre.grade ? ", graded " + ((PRE_GRADES.find(([b]) => b === pre.grade) || [])[1] || pre.grade) : "") : pre.sent ? "Feedback sent " + stamp(pre.sent) + ", not approved" : c.handed ? "Submitted " + stamp(c.handed) + ", waiting on you" : "Started, not submitted";
  return (
    <article className={"pt-row aic-card pr" + (approved ? "" : " due")}>
      <style>{REVIEW_CSS + FEEDBACK_CSS + PR_CSS}</style>
      <div className="aic-head">
        <div className="aic-who">
          <span className="pr-faces">{names.map(n => <Avatar key={n} profile={{ avatar: photos[n] }} name={n} accent={config.accent} size={56} />)}</span>
          <div className="pt-main">
            <p className="pt-title">{names.join(" and ")}</p>
            <p className="pr-ink"><b>{state}</b></p>
          </div>
        </div>
      </div>
      {/* Andrew, 2026-12-03: "i also want to see their summary of their idea at
          the top, make it clear, and you highlight the interesting parts of it,"
          then "but i want to see their words." Their headline and summary as
          written; the marked phrases are read.hl, Claude's picks, each one
          word for word from the summary. */}
      <div className="apr-own">
        <h2 className="apr-rt">{c.headline || "No headline yet"}</h2>
        {c.summary ? <blockquote className="apr-quote">{"“"}{marked(c.summary, read?.hl)}{"”"}</blockquote> : <p className="apr-say"><b>No summary yet.</b></p>}
      </div>
      {/* Andrew, 2026-12-03: "give me your 3 pieces of advice up top like last
          time," drawn the way the team will read them, and "when i ask for
          grades, make them easy to read pills." */}
      <div className="apr-own">
        <div className="afb-card">
          <div className="afb-from">
            <h3 className="apr-pl">{typeof pre.work === "string" ? "Things to work on" : "Claude's advice, a draft"}</h3>
            <NoteBody note={workOf(read, pre) || "Nothing drafted yet."} />
          </div>
        </div>
        <div className="pt-chips"><Chip on={edit} onClick={() => setEdit(x => !x)}>{edit ? "Done editing" : "Edit the advice"}</Chip></div>
        {edit ? <textarea aria-label="Things to work on" className="apr-note pt-focus" rows={8} value={workOf(read, pre)} onChange={e => { const v = e.target.value; setPre(p => ({ ...p, work: v })); later({ work: v }); }} /> : null}
      </div>
      <div className="apr-own">
        <h3 className="apr-pl">Grades so far</h3>
        {names.map(n => <div className="pr-grades" key={n}><span className="pr-who">{n}</span>{(grades[n] || []).length ? grades[n].map((g, i) => <span className={"pr-g " + toneOf(g.letter)} key={i}>{g.title} <b>{g.letter}</b></span>) : <span className="pr-ink">None released.</span>}</div>)}
      </div>
      <div className="apr-notes">
        <label className="apr-pl" htmlFor={"pr-note-" + c.id}>{"Your notes for " + first}</label>
        <textarea id={"pr-note-" + c.id} className="apr-note pt-focus" rows={4} value={pre.note || ""} onChange={e => { const v = e.target.value; setPre(p => ({ ...p, note: v })); later({ note: v }); }} />
      </div>
      {read ? (
        <div className="apr-read">
          <div className="apr-rh"><h2 className="apr-rt">Claude's read</h2><span className="apr-n">{yes} of {checks.length} yes</span></div>
          {read.mine?.good ? <p className="apr-lede">{read.mine.good}</p> : null}
          {(read.mine?.flags || []).length ? <p className="apr-lede"><b>For your eyes only.</b> {read.mine.flags.join(" ")}</p> : null}
          {changed.length ? <p className="apr-lede"><b>Changed since this read.</b> {changed.map(([say, was, now]) => say + ": was “" + (was || "blank") + "”, now “" + (now || "blank") + "”").join(". ")}</p> : null}
          {checks.map(k => { const r = read.checks[k.k], ok = okOf(read, pre, k.k), his = pre.his?.[k.k] || {};
            return (
              <section className={"apr-row " + (ok ? "apr-meets" : "apr-partly")} key={k.k}>
                <div className="apr-side">
                  <h3 className="apr-pl">{k.name}</h3>
                  <Rate ok={ok} />
                </div>
                <div className="apr-main">
                  {r.list ? <p className="apr-say">{r.list.join(" · ")}</p> : null}
                  {r.quote ? <blockquote className="apr-quote">{"“"}<mark className="apr-hl">{r.quote}</mark>{"”"}</blockquote> : null}
                  {r.why ? <p className="apr-say">{r.why}</p> : null}
                  {k.k === "moral" && !ok ? <p className="apr-say">They get the reminder: {MORAL_REMINDER}</p> : null}
                  <div className="pt-chips"><Chip on={his.ok === true} onClick={() => call(k.k, true)}>Works</Chip><Chip on={his.ok === false} onClick={() => call(k.k, false)}>Doesn't work</Chip></div>
                  <label>One sentence from you, shown on their card<input className="apr-note pr-one pt-focus" type="text" value={his.say || ""} onChange={e => sayOf(k.k, e.target.value)} /></label>
                </div>
              </section>
            ); })}
          <section className="apr-row apr-fact">
            <div className="apr-side"><h3 className="apr-pl">Sources</h3></div>
            <div className="apr-main">
              {read.sourcesWhy ? <p className="apr-say">{read.sourcesWhy}</p> : null}
              <div className="pt-chips">{Object.keys(SOURCE_LINES).map(k => <Chip key={k} on={src === k} onClick={() => { setPre(p => ({ ...p, src: k })); send({ ...flush(), src: k }); }}>{SOURCE_SAY[k]}</Chip>)}</div>
              <p className="apr-say">They read: {SOURCE_LINES[src]}</p>
            </div>
          </section>
        </div>
      ) : <p className="apr-lede"><b>Not read yet.</b></p>}
      <div className="apr-notes pr-acts">
        <Chip on={show} onClick={() => setShow(x => !x)}>See their card</Chip>
        <Btn kind="plain" disabled={busy} onClick={() => send({ ...flush(), send: true }, "Feedback sent. They stay on pre-production.")}>{pre.sent ? "Send again" : "Send feedback, not approved"}</Btn>
        <label className="pr-ink">Grade <select className="apr-note pr-pick" value={grade} onChange={e => setGrade(e.target.value)}>{PRE_GRADES.map(([b, say]) => <option key={b} value={b}>{say}</option>)}</select></label>
        <Btn disabled={busy} onClick={() => send({ ...flush(), approve: true, grade }, "Approved. Their builder is open and the grade is released.")}>{approved ? "Approve again" : "Approve"}</Btn>
        <span className="pr-ink" role="status"><b>{said}</b></span>
      </div>
      {show ? <PreCard fb={fb} headline={c.headline} fixed /> : null}
      <p className="apr-work">{first + "'s pre-production, as written"}</p>
      <div className="pr-work">{children}</div>
    </article>
  );
}

/** Each check across the teams read so far, as a table. Andrew said yes to a class summary to talk from. */
export function PreSummary({ cls, cards, reads, pre }) {
  const read = cards.filter(c => reads[c.id]);
  if (!read.length) return null;
  const rows = checksOf(cls).map(k => { const has = read.filter(c => reads[c.id].checks?.[k.k]); const yes = has.filter(c => okOf(reads[c.id], pre[c.id], k.k)).length; return [k.name, yes, has.length - yes]; }).filter(r => r[1] + r[2] > 0);
  const srcs = Object.keys(SOURCE_LINES).map(k => [SOURCE_SAY[k], read.filter(c => (pre[c.id]?.src || reads[c.id].sources || "none") === k).length]);
  const n = read.length;
  return (
    <section className="apr-sum pr" aria-label="Claude's read of the class">
      <style>{REVIEW_CSS + PR_CSS}</style>
      <h2 className="apr-rt">Claude's read, {n} {n === 1 ? "team" : "teams"}</h2>
      <table className="apr-bars apr-vt">
        <thead><tr><th /><th scope="col">Yes</th><th scope="col">Could be better</th><th /></tr></thead>
        <tbody>
          {rows.map(([name, yes, no]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td className="apr-bar-n">{yes}</td><td className="apr-bar-n">{no}</td>
              <td className="apr-bar-cell"><span className="apr-stack">{yes ? <span className="apr-bar apr-meets" style={{ flexGrow: yes }} /> : null}{no ? <span className="apr-bar apr-partly" style={{ flexGrow: no }} /> : null}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
      <Bars label="Sources" rows={srcs.map(([say, k]) => [say, k, ""])} of={n} />
    </section>
  );
}
