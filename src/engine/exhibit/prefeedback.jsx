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
import { checksOf, PRE_GROUPS, SOURCE_LINES, SOURCE_SAY, PRE_GRADES, MORAL_REMINDER, feedbackOf, okOf, workOf } from "./premodel.js";
import { savePre, runTa } from "./client.js";
import { StudentLink } from "../StudentPage.jsx";
import { Part, Fact, Pill, Clock, Standing, Said, lateLevel, shortName } from "../ReviewFrame.jsx";
import { lateText } from "../lateness.js";

const PF_CSS = `
.pf{container-type:inline-size;margin:0 0 22px;text-align:left;color:var(--text-primary,#1c1917);font-family:var(--font-body,'Outfit',-apple-system,BlinkMacSystemFont,sans-serif)}
.pf-state{margin:0 -24px;padding:12px 24px;font-size:17px;font-weight:600}
.pf-state.yes{background:var(--pt-done);color:var(--pt-done-ink)}
.pf-state.wait{background:var(--pt-due);color:var(--pt-due-ink)}
.pf-list{margin:0;padding-left:20px;font-size:16px;line-height:1.5}
.pf-remind{background:var(--pt-dr);color:var(--pt-dr-ink)}
.pf-remind .apr-pl{color:var(--pt-dr-ink)}
.pf .afb-tiles:last-of-type{padding-bottom:18px}
/* The card sits in the builder's side column, far narrower than the window,
   so the card stacks by its own width and not the window's. Andrew,
   2026-12-04: "it's all squished. everything should be full width in that
   frame". */
@container (max-width:900px){ .pf .afb-three,.pf .afb-four{grid-template-columns:1fr} }
@container (max-width:700px){ .pf-state{margin:0 -16px;padding:12px 16px} .pf .afb-h2{font-size:20px} .pf .afb-top{padding:4px 16px} .pf .afb-rows{padding:0 16px 12px} .pf .afb-from{grid-template-columns:1fr;margin:0 -16px;padding:16px} .pf .afb-rows .apr-row{grid-template-columns:1fr} }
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
.pr.rf-doc{display:flex;flex-direction:column;gap:20px}
.pr .rf-sec .apr-read{padding-top:0}
.pr-perf{display:flex;flex-direction:column;gap:8px}
.pr-table{width:100%;border-collapse:collapse;font-size:16px;line-height:1.4;table-layout:fixed}
.pr-table thead th{text-align:left;font-size:16px;font-weight:700;padding:0 14px 8px 0;border-bottom:1px solid var(--line-strong)}
.pr-table thead th:nth-child(1){width:17%}
.pr-table thead th:nth-child(2){width:33%}
.pr-table thead th:nth-child(3){width:24%}
.pr-table tbody th,.pr-table tbody td{vertical-align:top;text-align:left;padding:10px 14px 10px 0;border-bottom:1px solid var(--line-soft)}
.pr-table tbody th{font-weight:700}
.pr-table tbody tr>:last-child{padding-right:0}
.pr-ck{display:block;margin-bottom:6px}
.pr-cell{display:block;margin:0;overflow-wrap:anywhere}
.pr-see{text-decoration:underline;text-underline-offset:3px}
.afb-list li>.pr-pt{grid-column:2}
.pr-pt>span{display:block}
.pr .afb-from .rf-src:hover{background:var(--surface-card);box-shadow:0 0 0 6px var(--surface-card)}
.aic .apr-lede .rf-src{display:inline;width:auto}
.pr-cell+.pr-cell{margin-top:6px}
.pr-q{font-family:var(--pt-serif);font-size:17px}
.pr-call{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}
.aic .pr-table .apr-note.pr-one::placeholder{color:var(--text-primary);opacity:1}
.pr-call .pt-chip{min-height:34px;padding:0 12px;font-size:15px}
.aic .pr-table .apr-note.pr-one{min-height:38px;padding:6px 12px;font-size:16px}
@media (max-width:900px){.pr-table,.pr-table tbody,.pr-table tr,.pr-table th,.pr-table td{display:block;width:auto}.pr-table thead{display:none}.pr-table tbody th,.pr-table tbody td{border:0;padding:4px 0}.pr-table tbody tr{padding:10px 0;border-bottom:1px solid var(--line-soft)}}
.pr-line{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.pr .rf-sec>.apr-quote{border-left-color:var(--line-strong)}
`;
// What the team wrote, as the question and their answer, so every line of TA
// feedback can open the words under it. Andrew, 2026-12-03: "everything you
// say in TA feedback or in the table should be sourced from their work. when
// i click on it, it should pop up for me with what they said."
function fieldsOf(c, read) {
  const out = [{ k: "headline", label: "Headline", text: c.headline }, { k: "summary", label: "Summary", text: c.summary }, { k: "topic", label: "Topic", text: c.topic?.text }, { k: "topic", label: "Modification to the topic", text: c.topic?.change }, { k: "part", label: PART_SAY, text: c.part }];
  for (const [k, say] of asksOf(c.cls)) out.push({ k: "q_" + k, label: say, text: c.asks?.["q_" + k] });
  // A film's transcript and its audio file, as the TA heard it (read.heard.text, a transcript made off the file).
  out.push({ k: "film", label: "Transcript or description of the film", text: c.film?.text }, { k: "film", label: "Audio file, transcribed", text: read?.heard?.text });
  (c.pages || []).forEach((p, i) => out.push({ k: "pages", label: "Page " + (i + 1) + ", " + (p.name || "no name"), text: p.plan || "No plan written." }));
  return out.filter(f => String(f.text || "").trim());
}
const plain = (t) => String(t || "").replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, " ").trim().toLowerCase();
// Where a check looks when it quotes nothing.
const CHECK_FROM = { pages: ["pages"], justice: ["q_learn", "summary"], problem: ["q_problem"], cause: ["q_cause"], moral: ["q_problem", "q_cause", "summary"], remedy: ["q_next"], interview: ["q_who"], part: ["part"], concepts: ["q_concepts"], three: ["q_concepts"], define: ["q_define"], unique: ["q_unique"] };
// Where a thing to work on looks, by its title.
const workKeys = (title) => (/source/i.test(title) ? null : /interview/i.test(title) ? ["q_who"] : /part|contribution|unique/i.test(title) ? ["part", "q_unique", "q_new"] : /social justice/i.test(title) ? ["q_learn", "summary"] : /page/i.test(title) ? ["pages"] : ["headline", "summary", "topic"]);
/** The blocks behind one line: the answer that holds the quote, or the answers the line is about; all of it when neither is known. */
function saidFor(c, quote, keys, read) {
  // A line can rest on more than one thing they said; every answer that holds one of the quotes shows.
  const all = fieldsOf(c, read), qs = [].concat(quote || []).map(plain).filter(Boolean);
  const hit = all.filter(f => qs.some(q => plain(f.text).includes(q)));
  if (hit.length) return hit;
  const by = keys ? all.filter(f => keys.includes(f.k)) : [];
  return by.length ? by : all;
}
// The things to work on as points: [{ title, text }]. A line with no number is a point with no title.
const pointsOf = (note) => String(note || "").split(/\n\s*\n/).map(x => x.trim()).filter(Boolean).map(b => { const m = b.match(/^\d+\.\s+([\s\S]*)$/), body = m ? m[1] : b, t = body.match(/^([A-Z][A-Za-z, ]{2,40}):\s+([\s\S]*)$/); return { title: t ? t[1] : "", text: t ? t[2] : body, num: !!m }; });

/**
 * The grade the review proposes and one line of why. Andrew, 2026-12-03, on
 * who proposes: Claude, "with one line of reason"; he changes it in the menu.
 * A read that carries its own proposal (read.propose) wins; otherwise the
 * rule is his: thin is Not quite, a late first submit is Late but complete.
 */
export function proposalOf(c, read, lateMs) {
  if (read?.propose?.grade && PRE_GRADES.some(([b]) => b === read.propose.grade)) return { grade: read.propose.grade, why: read.propose.why || "" };
  // Andrew, 2026-12-03: "be generous on this assignment for completed." A
  // submitted pre-production is Complete even with a part still empty; the
  // gap goes in the things to work on, not the grade.
  if (lateMs > 0) return { grade: "late-c", why: (c.outline ? "Every required part is filled in." : "Submitted, with a part still empty.") + " The first submit was " + lateText(lateMs) + "." };
  if (!c.outline) return { grade: "complete", why: "Submitted on time. A part is still empty, and this one is graded generously." };
  return { grade: "complete", why: "Every required part is filled in and it came in on time." };
}
// A team's words with the picked phrases marked. A phrase that is no longer in the words marks nothing.
function marked(text, picks) {
  const s = String(text || "").trim();
  const spans = (picks || []).map(q => [s.indexOf(q), q.length]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0]);
  const out = []; let at = 0;
  for (const [i, n] of spans) { if (i < at) continue; if (i > at) out.push(s.slice(at, i)); out.push(<mark className="apr-hl apr-meets" key={i}>{s.slice(i, i + n)}</mark>); at = i + n; }
  if (at < s.length) out.push(s.slice(at));
  return out;
}
const stamp =(t) => (t ? new Date(t).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "");
const FIELD_SAY = { headline: "Headline", summary: "Summary", topic: "Topic", way: "Kind of project", part: PART_SAY, pages: "Pages" };

// What the team has changed since the read was made, by field: [label, before, now].
function changedSince(c, read) {
  const snap = read?.snap;
  if (!snap) return [];
  const now = { headline: c.headline || "", summary: c.summary || "", topic: [c.topic?.text, c.topic?.change].filter(Boolean).join(" | "), way: c.way || "", part: c.part || "",
    pages: (c.pages || []).filter(p => p.name || p.plan).map(p => String(p.name || "").trim() + ": " + String(p.plan || "").trim()).join("\n") };
  for (const [k] of asksOf(c.cls)) now["q_" + k] = c.asks?.["q_" + k] || "";
  const say = (k) => FIELD_SAY[k] || (asksOf(c.cls).find(([a]) => "q_" + a === k) || [])[1] || k;
  return Object.keys(snap).filter(k => String(snap[k] || "").trim() !== String(now[k] ?? "").trim()).map(k => [say(k), snap[k], now[k] ?? ""]);
}

/** One team inside the review frame: Overview with the grade, their summary, the TA feedback, his notes, their work. */
export function PreRead({ config, c, read, pre: saved, photos = {}, approved, onDone, standing = () => null, children }) {
  const [pre, setPre] = useState(saved || {});
  const [said, setSaid] = useState(""), [busy, setBusy] = useState(false), [show, setShow] = useState(false), [edit, setEdit] = useState(false);
  const firstIn = c.handedFirst || c.handed || 0, lateMs = firstIn ? Math.max(0, firstIn - Date.parse(OUTLINE_DUE)) : 0;
  const prop = proposalOf(c, read, lateMs);
  const [grade, setGrade] = useState(saved?.grade || prop.grade);
  const timer = useRef(null), waiting = useRef({});
  useEffect(() => () => clearTimeout(timer.current), []);
  const send = async (change, after) => {
    setBusy(true); setSaid("Saving");
    try { const out = await savePre(config.id, { id: c.id, ...change });
      // What he is typing stays his. A save that lands mid-sentence used to put the
      // server's older text back in the box, which threw the cursor to the end
      // (Andrew, 2026-12-03: "the cursor keeps moving").
      setPre(p => ({ ...out.pre, ...(typeof p?.work === "string" ? { work: p.work } : {}), ...(typeof p?.note === "string" ? { note: p.note } : {}), ...(p?.his ? { his: p.his } : {}) })); setSaid(out.said || after || "Saved"); if (change.approve || change.send || change.unsend) onDone && onDone(out); }
    catch (e) { setSaid(e.message); }
    setBusy(false);
  };
  // Typing saves a moment after the last key; a press saves at once.
  const later = (change) => { waiting.current = { ...waiting.current, ...change, ...(change.his ? { his: { ...(waiting.current.his || {}), ...change.his } } : {}) }; setSaid("Saving"); clearTimeout(timer.current); timer.current = setTimeout(() => { const w = waiting.current; waiting.current = {}; send(w); }, 800); };
  const flush = () => { clearTimeout(timer.current); const w = waiting.current; waiting.current = {}; return w; };
  const call = (k, ok) => { const cur = pre.his?.[k] || {}; const his = { ...cur }; if (cur.ok === ok) delete his.ok; else his.ok = ok; setPre(p => ({ ...p, his: { ...(p.his || {}), [k]: his } })); send({ ...flush(), his: { [k]: his } }); };
  const sayOf = (k, text) => { const his = { ...(pre.his?.[k] || {}), say: text }; setPre(p => ({ ...p, his: { ...(p.his || {}), [k]: his } })); later({ his: { [k]: his } }); };
  // The TA feedback for this one team, written again now. His own edit of the
  // things to work on is in another file and still leads; the line says so.
  const [taSay, setTaSay] = useState("");
  const again = async () => {
    setBusy(true); setTaSay("Writing the TA feedback. About a minute. Keep this page open.");
    try { await runTa(config.id, c.id); setTaSay("TA feedback written. Nothing was sent to them." + (typeof pre.work === "string" ? " Your own edit of the things to work on is kept." : "")); onDone && onDone(); }
    catch (e) { setTaSay(e.message); }
    setBusy(false);
  };
  const names = c.names || [];
  const changed = changedSince(c, read);
  const src = pre.src || read?.sources || "none";
  const fb = feedbackOf(c.cls, read, pre, { approved, pages: c.way === "exhibit" ? (c.pages || []).filter(p => p.name).length : null });
  const first = names.map(n => n.split(" ")[0]).join(" and ");
  const checks = read ? checksOf(c.cls).filter(k => read.checks?.[k.k]) : [];
  const yes = checks.filter(k => okOf(read, pre, k.k)).length;
  const state = approved ? "Approved, builder open" + (pre.grade ? ", graded " + ((PRE_GRADES.find(([b]) => b === pre.grade) || [])[1] || pre.grade) : "") : pre.sent && pre.sent >= (c.handed || 0) ? (pre.grade === "notquite" ? "Not quite sent " : "Feedback sent ") + stamp(pre.sent) + ", not approved" : c.handed ? "Waiting on you" : "Started, not submitted";
  const tone = approved ? (pre.grade === "notquite" ? "low" : "ok") : c.handed ? "mid" : "";
  // The words under a line of feedback, up over the page: { title, blocks, quote }.
  const [words, setWords] = useState(null);
  const points = pointsOf(workOf(read, pre));
  return (
    <div className="pr rf-doc">
      <style>{REVIEW_CSS + FEEDBACK_CSS + PR_CSS}</style>
      <Part id="rf-overview" name="Overview" className="rf-over">
        <div className="rf-id">
          {/* Andrew, 2026-12-03: "when i click on a student, it should go to their profile." */}
          <span className="rf-faces">{names.map(n => <StudentLink key={n} config={config} student={n} plain><Avatar profile={{ avatar: photos[n] }} name={n} accent={config.accent} size={132} /></StudentLink>)}</span>
          <h3 className="rf-name">{names.map((n, i) => <span key={n}>{i ? " and " : ""}<StudentLink config={config} student={n}>{n}</StudentLink></span>)}</h3>
          <div className="rf-facts">
            <Fact label="Submitted">
              {firstIn ? <Pill>{stamp(firstIn)}</Pill> : <Pill>Not submitted</Pill>}
              {lateMs ? <Pill tone={lateLevel(lateMs) === 2 ? "low" : "mid"}><Clock level={lateLevel(lateMs)} />{lateText(lateMs)}</Pill> : null}
              {c.handed && c.handed !== firstIn ? <Pill>Submitted again {stamp(c.handed)}</Pill> : null}
            </Fact>
            <Fact label="Status"><Pill tone={tone}>{state}</Pill></Fact>
            {/* Andrew, 2026-12-03: "make it clear to me at overview if they are doing exhibit, film, html." */}
            <Fact label="Making"><Pill>{c.way === "film" ? "Film" : c.way === "html" ? "Their own HTML" : "Exhibit"}</Pill>{c.film?.audio ? <Pill>Audio file submitted</Pill> : null}</Fact>
            {/* Andrew, 2026-12-03: "call it a health check," and of two students,
                "keep it where it is. but put them in one row." */}
            <Fact label="Health check">{names.map(n => <span className="pr-line" key={n}>{names.length > 1 ? <span className="pr-who"><StudentLink config={config} student={n}>{shortName(n)}</StudentLink></span> : null}<Standing config={config} name={n} report={standing(n)} /></span>)}</Fact>
          </div>
        </div>
        {/* Andrew, 2026-12-03: "Grade should be part of overview. Use that right side space." */}
        <div className="rf-grade">
          <Fact label={approved && pre.grade ? "Grade" : "Proposed"}>
            <select aria-label="Grade" className="rf-sel pt-focus" value={grade} onChange={e => setGrade(e.target.value)}>{PRE_GRADES.map(([b, say]) => <option key={b} value={b}>{say}</option>)}</select>
          </Fact>
          {/* The reason is for the proposed grade; a grade he picks himself shows none. */}
          {prop.why && grade === prop.grade ? <p className="rf-why">{prop.why}</p> : null}
          <div className="rf-acts">
            {grade === "notquite" && !approved
              ? <Btn disabled={busy} onClick={() => send({ ...flush(), send: true, grade: "notquite" }, "Not quite sent with the feedback. They stay on pre-production.")}>Send Not quite</Btn>
              : <Btn disabled={busy} onClick={() => send({ ...flush(), approve: true, grade }, "Approved. Their builder is open and the grade is released.")}>{approved ? "Approve again" : "Approve"}</Btn>}
            <Btn kind="plain" disabled={busy} onClick={() => send({ ...flush(), send: true }, "Feedback sent. They stay on pre-production.")}>{pre.sent ? "Send again" : "Send feedback, not approved"}</Btn>
          </div>
          <span className="rf-said" role="status">{said}</span>
        </div>
      </Part>
      {/* Andrew, 2026-12-03: "i also want to see their summary of their idea at
          the top, make it clear, and you highlight the interesting parts of it,"
          then "but i want to see their words." The marked phrases are read.hl,
          each one word for word from the summary. */}
      <Part id="rf-summary" name="Student summary">
        <h3 className="apr-rt">{c.headline || "No headline yet"}</h3>
        {c.summary ? <blockquote className="apr-quote">{"“"}{marked(c.summary, read?.hl)}{"”"}</blockquote> : <p className="apr-say"><b>No summary yet.</b></p>}
      </Part>
      {/* Andrew, 2026-12-03: "Never say Claude's read ... it is the TA work.
          So TA feedback and Claude's read should maybe be together." The
          things to work on, drawn as the team reads them, then every check. */}
      <Part id="rf-ta" name="TA feedback">
        <div className="afb-card">
          <div className="afb-from">
            <h3 className="apr-pl">{typeof pre.work === "string" ? "Things to work on" : "Things to work on, a draft"}</h3>
            {points.length ? <div className="afb-body">
              {points.filter(pt => !pt.num).map((pt, i) => <p className="afb-p" key={"t" + i}><button type="button" className="rf-src pt-focus" onClick={() => setWords({ title: "What is working", quote: read?.topFrom || "", blocks: saidFor(c, read?.topFrom, null, read) })}>{pt.text}</button></p>)}
              <ol className="afb-list">{points.filter(pt => pt.num).map((pt, i) => <li key={i}><button type="button" className="rf-src pt-focus pr-pt" onClick={() => setWords({ title: pt.title || "Things to work on", quote: read?.workFrom?.[i] || "", blocks: saidFor(c, read?.workFrom?.[i], workKeys(pt.title), read) })}>{pt.title ? <b className="afb-t">{pt.title}</b> : null}<span>{pt.text}</span></button></li>)}</ol>
            </div> : <NoteBody note="Nothing drafted yet." />}
          </div>
        </div>
        {words ? <Said title={words.title + ", in their words"} blocks={words.blocks} quote={words.quote} onClose={() => setWords(null)} /> : null}
        <div className="pt-chips"><Chip on={edit} onClick={() => setEdit(x => !x)}>{edit ? "Done editing" : "Edit the things to work on"}</Chip><Chip on={show} onClick={() => setShow(x => !x)}>See their card</Chip>{c.handed ? <Chip onClick={busy ? undefined : again}>{read ? "Write the TA feedback again" : "Write the TA feedback"}</Chip> : null}<span className="rf-said" role="status">{taSay}</span></div>
        {edit ? <textarea aria-label="Things to work on" className="apr-note pt-focus" rows={8} value={workOf(read, pre)} onChange={e => { const v = e.target.value; setPre(p => ({ ...p, work: v })); later({ work: v }); }} /> : null}
        {show ? <PreCard fb={fb} headline={c.headline} fixed /> : null}
        {read ? (
          <div className="apr-read">
            <p className="apr-lede"><b>{yes} of {checks.length} yes.</b> {read.mine?.good ? <button type="button" className="rf-src pt-focus" onClick={() => setWords({ title: "Their pre-production", quote: read.mine.from || "", blocks: saidFor(c, read.mine.from, null, read) })}>{read.mine.good}</button> : null}</p>
            {(read.mine?.flags || []).length ? <p className="apr-lede"><b>For your eyes only.</b> {read.mine.flags.join(" ")}</p> : null}
            {changed.length ? <p className="apr-lede"><b>Changed since the TA feedback was written.</b> {changed.map(([say, was, now]) => say + ": was “" + (was || "blank") + "”, now “" + (now || "blank") + "”").join(". ")}</p> : null}
            {/* Andrew, 2026-12-03: "why so much white space, why not things in
                table format? compact it to a table." One row a check. */}
            <table className="pr-table">
              <thead><tr><th scope="col">Check</th><th scope="col">Their words</th><th scope="col">Why</th><th scope="col">Your call</th></tr></thead>
              <tbody>
                {checks.map(k => { const r = read.checks[k.k], ok = okOf(read, pre, k.k), his = pre.his?.[k.k] || {};
                  const open = () => setWords({ title: k.name, quote: r.quote || "", blocks: saidFor(c, r.quote, CHECK_FROM[k.k], read) });
                  return (
                    <tr id={"rf-ck-" + k.k} className={ok ? "apr-meets" : "apr-partly"} key={k.k}>
                      <th scope="row"><span className="pr-ck">{k.name}</span><Rate ok={ok} /></th>
                      <td>
                        <button type="button" className="rf-src pt-focus" aria-label={k.name + ", what they said"} onClick={open}>
                          {r.list ? <span className="pr-cell">{r.list.join(" · ")}</span> : null}
                          {r.quote ? <span className="pr-cell pr-q">{"“"}<mark className="apr-hl">{r.quote}</mark>{"”"}</span> : null}
                          {!r.list && !r.quote ? <span className="pr-cell pr-see">See what they said</span> : null}
                        </button>
                      </td>
                      <td>
                        {r.why ? <button type="button" className="rf-src pt-focus" onClick={open}><span className="pr-cell">{r.why}</span></button> : null}
                        {k.k === "moral" && !ok ? <p className="pr-cell">They get the reminder: {MORAL_REMINDER}</p> : null}
                      </td>
                      <td>
                        <div className="pr-call"><Chip on={his.ok === true} onClick={() => call(k.k, true)}>Works</Chip><Chip on={his.ok === false} onClick={() => call(k.k, false)}>Doesn't work</Chip></div>
                        <input aria-label={"One sentence from you on " + k.name + ", shown on their card"} placeholder="One sentence, shown on their card" className="apr-note pr-one pt-focus" type="text" value={his.say || ""} onChange={e => sayOf(k.k, e.target.value)} />
                      </td>
                    </tr>
                  ); })}
                <tr id="rf-ck-sources">
                  <th scope="row"><span className="pr-ck">Sources</span></th>
                  <td><p className="pr-cell">They read: {SOURCE_LINES[src]}</p></td>
                  <td>{read.sourcesWhy ? <button type="button" className="rf-src pt-focus" onClick={() => setWords({ title: "Sources", quote: read.sourcesFrom || "", blocks: saidFor(c, read.sourcesFrom, null, read) })}><span className="pr-cell">{read.sourcesWhy}</span></button> : null}</td>
                  <td><div className="pr-call">{Object.keys(SOURCE_LINES).map(k => <Chip key={k} on={src === k} onClick={() => { setPre(p => ({ ...p, src: k })); send({ ...flush(), src: k }); }}>{SOURCE_SAY[k]}</Chip>)}</div></td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : <p className="apr-lede"><b>The TA has not read this one yet.</b></p>}
      </Part>
      <Part id="rf-notes" name={"Your notes for " + first}>
        <textarea aria-label={"Your notes for " + first} className="apr-note pt-focus" rows={4} value={pre.note || ""} onChange={e => { const v = e.target.value; setPre(p => ({ ...p, note: v })); later({ note: v }); }} />
      </Part>
      <Part id="rf-work" name="Their work">
        <div className="pr-work">{children}</div>
      </Part>
    </div>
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
    <section className="apr-sum pr" aria-label="TA feedback across the class">
      <style>{REVIEW_CSS + PR_CSS}</style>
      <h2 className="apr-rt">TA feedback, {n} {n === 1 ? "team" : "teams"}</h2>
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
