// The daily check: /today. Every running class on one page, so he does not
// have to ask where things stand.
//
// Andrew, 2026-12-08: "i want a way that I get a daily check on my classes on
// a particular page ... all messages, all assignments, all bugs, all things
// coming up." And of the look: "pretty and simple and use the standard
// template and stylesheets of the site. i like less info on the front page,
// and to be able to click on stuff to reveal more info. don't like a ton of
// lines of text ... buttons for links. avatars. compact."
//
// The first version broke his rules and he said so: four boxes with a number
// in each, labels Claude wrote, colored and gray text, no back or admin
// button. So:
//   - The front is one table, his four names down the side and a class a
//     column. "any time you want to give me numbers as a summary of class,
//     give me bar charts or a table. not the individual boxes with a number."
//   - A number is a button. A press lists what it counts under the table, and
//     a press on a line opens the rest. One thing open at a time.
//   - Every word on the page is his (the four names), the site's own (To
//     grade, Not released, Grade Flow, Progress, the inbox's reply box), or
//     data: a name, a date, a count, a title. No heading, no sentences.
//   - Small facts are dark text in a pill. No gray, no colored ink.
//
// Nothing here has rules of its own (today.js). The last column is the last
// day on record before today, kept by api/today.js and its cron.

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useFeeds, INBOX_CSS } from "./InboxPage.jsx";
import { isOverdue, replyPatch, donePatch, talkOf } from "./owed.js";
import { Linked, mentionsOf } from "./linkText.jsx";
import { assignmentsOf } from "./profileTask.js";
import { theirWork } from "./theirWork.js";
import { nameShown } from "./roster.js";
import { useWorksheetSheets, withWorksheetSubmits } from "./worksheetSubmits.js";
import { dayOf, countsOf, isBug, dayKey } from "./today.js";
import { authHeaders } from "./session.js";
import { savedPin } from "../InstructorGate.jsx";
import { PORTAL_CSS } from "./portal/style.js";
import { Face, Btn, Chip, Dcol, dueWords } from "./portal/bits.jsx";
import { baseCSS } from "./themes.js";
import { ThemeStyle } from "./ThemeShell.jsx";
import TopNav, { NAV_TEACH } from "./TopNav.jsx";
import { lastClass } from "./InstructorNav.jsx";
import StudentPeek from "./StudentPeek.jsx";
import * as TOKENS from "./tokens.js";

const F = TOKENS.FONT.body;
const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dateWords = (ts) => new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric" });
// The inbox's own words for what a line is about.
const kindWords = (item) => item.kind === "challenge" ? item.title : item.kind === "request" ? (item.bug ? "Bug" : "Request") : item.kind === "report" ? "Problem report" : "";
// What waits in one item, a message at a time: a thread can hold several
// unanswered messages sent on different days.
const partsOf = (item) => {
  const whole = [{ id: item.id, ts: item.ts, text: item.text }];
  if (item.kind !== "thread") return whole;
  const t = (item.thread || []).filter(m => !m.deleted);
  let i = t.length;
  while (i > 0 && t[i - 1].from === "student") i--;
  const theirs = t.slice(i).filter(m => m.text);
  return theirs.length ? theirs : whole;
};
// His four names, in his order.
const ROWS = [["messages", "Messages"], ["grade", "Assignments"], ["bugs", "Bugs"], ["coming", "Things coming up"]];

// One class, laid over with its worksheet hand-ins, reported up. A component
// a class, so the page can hold any number of them (the hook is per class).
function ClassDay({ feed, now, onDay }) {
  const { config, data } = feed;
  const sheets = useWorksheetSheets(config, data);
  const day = useMemo(() => dayOf(config, withWorksheetSubmits(data, config, sheets), now), [config, data, sheets, now]);
  useEffect(() => { onDay(config.id, day); }, [config.id, day, onDay]);
  return null;
}

const Pill = ({ kind = "", children }) => <span className={"pt-gpill " + kind}>{children}</span>;

/** A few faces, overlapped, beside a row of the table. A press on one opens the student. */
function Stack({ people, feeds, peek }) {
  const seen = new Set();
  const few = people.filter(p => p.name && feeds[p.classId] && !seen.has(p.classId + p.name) && seen.add(p.classId + p.name)).slice(0, 6);
  return <span className="td-stack">{few.map(p => (
    <button key={p.classId + p.name} type="button" className="ib-face pt-focus" aria-label={nameShown(feeds[p.classId].data, p.name)} onClick={() => peek(p.classId, p.name)}>
      <Face config={feeds[p.classId].config} data={feeds[p.classId].data} name={p.name} size={30} />
    </button>
  ))}</span>;
}

/** Students as buttons, a face and a first name each. A press opens the student. */
function People({ names, feed, peek }) {
  return (
    <div className="td-people">
      {names.map(n => (
        <button key={n} type="button" className="pt-chip pt-focus td-who" onClick={() => peek(feed.config.id, n)}>
          <Face config={feed.config} data={feed.data} name={n} size={24} />{nameShown(feed.data, n).split(" ")[0]}
        </button>
      ))}
    </div>
  );
}

// An open message. Andrew, 2026-12-08, of the inbox's own panel here, which
// opens on the whole conversation scrolled to its end: "when i open it up
// it's all the way at the bottom? doesn't work make it easy to use." So this
// is only what waits: what the student wrote since his last word, from its
// first line, the box to answer in, and Send and Done right under it. The
// rest of the conversation and the other presses are a button away, in the Inbox.
//
// Later the same day: "also allow me to see whole chat history." Thread (the
// inbox's word for it) swaps the waiting words for the whole conversation,
// the messages and what was said on each challenge, opened at its newest end
// with the box still under it. And a challenge named in the words is a
// highlighted link to that student's own work on it (theirWork.js), in a tab
// of its own; Grade Flow on that challenge when they have nothing on file.
function Waiting({ item, feed, act }) {
  const { config, data } = feed;
  const [draft, setDraft] = useState("");
  const [whole, setWhole] = useState(false);
  const box = useRef(null), talk = useRef(null);
  useEffect(() => {
    const el = box.current && box.current.closest(".ib-item");
    if (el && el.scrollIntoView) el.scrollIntoView({ block: el.offsetHeight > window.innerHeight * 0.7 ? "start" : "nearest", behavior: "smooth" });
  }, [item.id, whole]);
  useEffect(() => { if (whole && talk.current) talk.current.scrollTop = talk.current.scrollHeight; }, [whole]);
  const assignments = assignmentsOf(config, data);
  const mentions = mentionsOf(config, assignments, true, Date.now(), item.name ? (asg) => theirWork(config, data, asg, item.name) : null);
  // What waits, a message at a time. A thread can hold several he has not
  // answered, sent on different days; run together they read as one message
  // repeating itself, which is what he asked about on 2026-12-08. Each is its
  // own bubble with its date.
  const parts = partsOf(item);
  const send = () => { if (draft.trim()) act(item, d => replyPatch(d, item, draft)); };
  return (
    <div className="ib-open td-open" ref={box}>
      {whole ? (
        <div className="ib-talk td-talk" ref={talk}>
          {talkOf(data, assignments, item.name, { grades: true }).map(m => (
            <div key={m.id} className={"ib-msg" + (m.from === "instructor" ? " mine" : "")}>
              <div className="ib-bub">
                {m.on ? <p className="td-on"><Pill>{m.on}</Pill></p> : null}
                <p className="ib-words"><Linked text={m.text || (m.kind === "got_it" ? "Thumbs up" : "")} mentions={mentions} /></p>
                <p className="ib-when">{new Date(m.ts).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="td-words">
          {parts.map(m => (
            <div key={m.id} className="ib-bub">
              {parts.length > 1 ? <p className="td-on"><Pill>{dateWords(m.ts)}</Pill></p> : null}
              <p className="ib-words"><Linked text={m.text} mentions={mentions} /></p>
            </div>
          ))}
        </div>
      )}
      {item.name ? <textarea className="pt-field pt-focus ib-box td-box" value={draft} onChange={e => setDraft(e.target.value)} aria-label={"Reply to " + nameShown(data, item.name)}
        onKeyDown={e => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") send(); }} /> : null}
      <div className="ib-acts">
        {item.name ? <button type="button" className="pt-btn pt-focus" disabled={!draft.trim()} onClick={send}>Send</button> : null}
        <button type="button" className="pt-chip pt-focus" onClick={() => act(item, d => donePatch(d, item))}>Done</button>
        {item.name ? <Chip on={whole} onClick={() => setWhole(w => !w)}>Thread</Chip> : null}
        <Chip href="/inbox">Inbox</Chip>
      </div>
    </div>
  );
}

/** One line of a list: who or when, the name, the pills. A press opens the rest under it. */
function Line({ lead, name, snip, feed, pills, open, onToggle, children }) {
  return (
    <div className={"ib-item" + (open ? " open" : "")}>
      <div className="ib-row">
        <span className="td-lead">{lead}</span>
        <button type="button" className={"ib-hit td-hit pt-focus" + (snip ? " snip" : "")} aria-expanded={open} onClick={onToggle}>
          <span className="ib-name">{name}</span>
          {snip ? <span className="td-snip">{snip}</span> : null}
          <span className="td-pills"><Pill>{feed.config.code}</Pill>{pills}</span>
        </button>
      </div>
      {open ? children : null}
    </div>
  );
}

export default function TodayPage() {
  const { classes, feeds, nodes, loaded } = useFeeds({ reports: true });
  const now = useMemo(() => Date.now(), []);
  const [days, setDays] = useState({});
  const onDay = useMemo(() => (id, day) => setDays(prev => ({ ...prev, [id]: day })), []);
  const [pick, setPick] = useState(null);       // { row, classId } of the number that is open; classId "" is every class
  const [openId, setOpenId] = useState("");
  const [peeked, setPeeked] = useState(null);
  const [log, setLog] = useState(null);         // the days on record, from api/today.js
  useEffect(() => { document.title = "Today"; }, []);
  useEffect(() => {
    let on = true;
    (async () => {
      try {
        const r = await fetch("/api/today", { method: "POST", headers: { "Content-Type": "application/json", ...(await authHeaders()) }, body: JSON.stringify({ action: "log", pin: savedPin() }) });
        const out = await r.json().catch(() => null);
        if (on && out && out.ok) setLog(out.days || {});
      } catch { /* the page without the last column */ }
    })();
    return () => { on = false; };
  }, []);
  const ready = loaded && classes.every(c => days[c.id]);

  const listOf = (row, classId) => {
    const mine = classes.filter(c => !classId || c.id === classId);
    if (row === "grade") return mine.flatMap(c => days[c.id].grade);
    if (row === "coming") return mine.flatMap(c => days[c.id].coming).sort((x, y) => x.at - y.at);
    return mine.flatMap(c => feeds[c.id].owed.msg.map(item => ({ ...item, classId: c.id, id: c.id + "|" + item.key })))
      .filter(i => (row === "bugs") === isBug(i)).sort((x, y) => x.since - y.since);
  };
  const counts = ready ? Object.fromEntries(classes.map(c => [c.id, countsOf(feeds[c.id].owed, days[c.id])])) : {};
  const sum = (row) => classes.reduce((n, c) => n + (counts[c.id]?.[row] || 0), 0);
  // The last day on record before today, every class together.
  const today = dayKey(now);
  const lastDay = log ? Object.keys(log).filter(k => k < today).sort().pop() : "";
  const was = (row) => Object.values(log?.[lastDay]?.classes || {}).reduce((n, c) => n + (c[row] || 0), 0);
  const facesOf = (row) => row === "coming" ? [] : row === "grade" ? listOf(row, "").flatMap(r => r.names.map(name => ({ classId: r.classId, name }))) : listOf(row, "");

  const choose = (row, classId) => { setPick(p => (p && p.row === row && p.classId === classId ? null : { row, classId })); setOpenId(""); };
  const toggle = (id) => setOpenId(o => (o === id ? "" : id));
  const peek = (classId, name, work = null) => setPeeked({ classId, name, work });
  const act = (item, patch) => { feeds[item.classId].update(patch); setOpenId(""); };
  // What a number's color says: a message or a bug past two days is late, work to grade is due.
  const toneOf = (row, classId) => row === "grade" ? "due" : row === "coming" ? "" : listOf(row, classId).some(i => isOverdue(i, now)) ? "late" : "due";
  const num = (row, classId, n) => {
    if (!n) return <span className="td-zero">0</span>;
    const on = !!pick && pick.row === row && pick.classId === classId;
    return <button type="button" className={"pt-chip pt-focus td-num " + (on ? "on" : toneOf(row, classId))} aria-pressed={on} onClick={() => choose(row, classId)}>{n}</button>;
  };
  const home = lastClass();
  const list = ready && pick ? listOf(pick.row, pick.classId) : [];

  return (
    <div data-theme="clean" data-mode="day" className="ca-root pt-root" style={{ minHeight: "100vh", background: "var(--surface-page)", color: "var(--text-primary)", fontFamily: F }}>
      <ThemeStyle theme="clean" />
      <style>{baseCSS() + PORTAL_CSS + INBOX_CSS + TODAY_CSS}</style>
      <div style={{ position: "sticky", top: 0, zIndex: 10 }}><TopNav config={home} tabs={NAV_TEACH} active="daily" /></div>
      {nodes}
      {loaded ? classes.map(c => <ClassDay key={c.id} feed={feeds[c.id]} now={now} onDay={onDay} />) : null}
      <div className="ib td">
        <div className="td-bar">
          <button type="button" className="pt-backBtn pt-focus" onClick={() => window.history.back()}>‹ Back</button>
          {home ? <Chip href={home.path + "/more"}>Admin</Chip> : null}
        </div>
        {ready ? (
          <div className="ib-list">
            <table className="td-table">
              <thead><tr><th scope="col" /><th scope="col" />{classes.map(c => <th key={c.id} scope="col"><span className="td-code" style={{ background: c.accent }}>{c.code}</span></th>)}<th scope="col">All</th>{lastDay ? <th scope="col">{dateWords(lastDay + "T12:00:00")}</th> : null}</tr></thead>
              <tbody>
                {ROWS.map(([row, say]) => (
                  <Fragment key={row}>
                    <tr className={pick && pick.row === row ? "on" : ""}>
                      <th scope="row">{say}</th>
                      <td className="td-faces">{row === "coming"
                        ? <span className="td-days">{[...new Map(listOf(row, "").map(i => [new Date(i.at).toDateString(), i.at])).values()].slice(0, 6).map(at => <Pill key={at}>{WEEKDAY[new Date(at).getDay()] + " " + new Date(at).getDate()}</Pill>)}</span>
                        : <Stack people={facesOf(row)} feeds={feeds} peek={peek} />}</td>
                      {classes.map(c => <td key={c.id}>{num(row, c.id, counts[c.id][row])}</td>)}
                      <td>{num(row, "", sum(row))}</td>
                      {lastDay ? <td className="td-was">{was(row)}</td> : null}
                    </tr>
                    {pick && pick.row === row && list.length ? (
                      <tr className="td-sub"><td colSpan={3 + classes.length + (lastDay ? 1 : 0)}>
                  {pick.row === "messages" || pick.row === "bugs" ? list.map(item => {
                    const feed = feeds[item.classId], open = openId === item.id;
                    return (
                      <Line key={item.id} feed={feed} open={open} onToggle={() => toggle(item.id)}
                        lead={item.name ? <button type="button" className="ib-face pt-focus" aria-label={nameShown(feed.data, item.name)} onClick={() => peek(item.classId, item.name)}><Face config={feed.config} data={feed.data} name={item.name} size={32} /></button> : null}
                        name={item.name ? nameShown(feed.data, item.name) : kindWords(item)}
                  snip={open ? "" : String(partsOf(item).pop().text || "").replace(/\s+/g, " ").trim()}
                        pills={<>{item.name && kindWords(item) ? <Pill>{kindWords(item)}</Pill> : null}<Pill kind={isOverdue(item, now) ? "late" : ""}>{dateWords(item.since)}</Pill></>}>
                        <Waiting item={item} feed={feed} act={act} />
                      </Line>
                    );
                  }) : null}
                  {pick.row === "grade" ? list.map(r => {
                    const feed = feeds[r.classId], open = openId === r.id;
                    return (
                      <Line key={r.id} feed={feed} open={open} onToggle={() => toggle(r.id)} name={r.title}
                        lead={r.due ? <Dcol d={[WEEKDAY[new Date(r.at).getDay()], String(new Date(r.at).getDate())]} /> : null}
                        pills={<>{r.names.length ? <Pill kind="due">{r.names.length + " to grade"}</Pill> : null}{r.unreleased ? <Pill kind="late">Not released</Pill> : null}</>}>
                        <div className="ib-open td-open">
                          {r.names.length ? <People names={r.names} feed={feed} peek={peek} /> : null}
                          <div className="ib-acts"><Btn href={r.href}>Grade</Btn></div>
                        </div>
                      </Line>
                    );
                  }) : null}
                  {pick.row === "coming" ? list.map(i => {
                    const feed = feeds[i.classId], open = openId === i.id, d = new Date(i.at);
                    return (
                      <Line key={i.id} feed={feed} open={open} onToggle={() => toggle(i.id)} name={i.title || feed.config.code}
                        lead={<Dcol d={[WEEKDAY[d.getDay()], String(d.getDate())]} />}
                        pills={i.kind === "due" ? <Pill kind="due">{dueWords(i.due, i.dueTime)}</Pill> : null}>
                        <div className="ib-open td-open">
                          {i.kind === "due" && !i.final ? <div className="pt-inbar td-inbar"><div className="pt-inbar-track"><i style={{ width: (i.of ? Math.round(i.in / i.of * 100) : 0) + "%" }} /></div><span className="pt-inbar-n">{i.in} of {i.of}</span></div> : null}
                          <div className="ib-acts">
                            <Btn href={i.href}>{i.kind === "class" ? "Dashboard" : "Open"}</Btn>
                            {i.final ? <Chip href={i.final}>Progress</Chip> : null}
                            {i.kind === "due" ? <Chip href={i.grade}>Grade Flow</Chip> : null}
                          </div>
                        </div>
                      </Line>
                    );
                  }) : null}
                      </td></tr>
                    ) : null}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
      {peeked && feeds[peeked.classId] ? <StudentPeek config={feeds[peeked.classId].config} data={feeds[peeked.classId].data} name={peeked.name} startWork={peeked.work} onClose={() => setPeeked(null)} /> : null}
    </div>
  );
}

// The inbox's sheet draws the lists. These are the four counts on top and
// the few things a line here has that a line of mail does not.
const TODAY_CSS = `
.td-bar{display:flex;gap:8px;align-items:center}
.pt-root .td-bar .pt-backBtn{background:var(--text-primary)}
.td-table{width:100%;border-collapse:collapse}
.td-table th,.td-table td{padding:10px 16px;border-bottom:1px solid var(--line-soft);text-align:center;vertical-align:middle}
.td-table tbody tr:last-child th,.td-table tbody tr:last-child td{border-bottom:0}
.td-table thead th{font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--text-primary);white-space:nowrap}
.td-table th[scope=row]{text-align:left;font-size:17px;font-weight:600;white-space:nowrap;width:1%}
.td-table td.td-faces{text-align:left;width:auto}
.td-table td{width:1%}
.pt-root .td-num{min-width:56px;justify-content:center;font-size:17px;font-weight:700;cursor:pointer;color:var(--text-primary)}
.pt-root .td-num.due{background:var(--pt-due);box-shadow:none}
.pt-root .td-num.late{background:var(--pt-late);box-shadow:none}
.pt-root .td-num.on{color:var(--surface-page)}
.td-zero{font-size:17px;font-weight:600;color:var(--text-primary)}
.td-code{display:inline-flex;align-items:center;min-height:24px;padding:0 10px;border-radius:999px;color:#fff;font-size:12px;font-weight:700;letter-spacing:.06em}
.td-days{display:inline-flex;gap:6px;flex-wrap:wrap}
.td-table tr.on > th,.td-table tr.on > td{border-bottom-color:transparent}
.td-table tr.td-sub > td{padding:0;text-align:left;background:var(--surface-page);box-shadow:inset 3px 0 0 var(--text-primary)}
.td-sub .ib-item{background:none}
.td-was{font-size:17px;font-weight:600;color:var(--text-primary)}
.td-stack{display:inline-flex;vertical-align:middle}
.td-stack > button + button{margin-left:-8px}
.td-stack > button{box-shadow:0 0 0 2px var(--surface-card)}
.td-stack > button:hover{box-shadow:0 0 0 2px var(--text-primary);position:relative;z-index:1}
.td .pt-gpill{min-height:26px;white-space:nowrap;background:var(--surface-sunk);color:var(--text-primary)}
.td .pt-gpill.due{background:var(--pt-due)}
.td .pt-gpill.late{background:var(--pt-late)}
.td-lead{width:40px;flex:none;display:flex;align-items:center;justify-content:center}
.td .pt-dw{color:var(--text-primary)}
.td .td-hit{grid-template-columns:minmax(0,1fr) auto;min-height:52px}
.td .td-hit.snip{grid-template-columns:minmax(120px,190px) minmax(0,1fr) auto}
.td-snip{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:15px;font-weight:400;color:var(--text-primary)}
.td-pills{display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:flex-end}
.td .td-open{padding-top:10px}
.td .ib-item{scroll-margin-top:76px}
.td-words{max-width:760px;max-height:240px;overflow:auto;display:flex;flex-direction:column;gap:8px;padding:1px}
.td .td-box{min-height:72px}
.td .td-talk{max-height:300px}
.td .ib-when{opacity:1}
.td-on{margin:0 0 6px}
.td .ib-msg.mine .pt-gpill{background:rgba(255,255,255,.18);color:inherit}
.td-inbar{max-width:420px}
.td-people{display:flex;gap:6px;flex-wrap:wrap}
.pt-root .td-who{min-height:34px;padding:0 12px 0 5px;font-size:14px;cursor:pointer}
@media (max-width:720px){
  .td-table th,.td-table td{padding:10px 8px}
  .td-table td.td-faces,.td-table thead th:nth-child(2){display:none}
  .td .td-hit.snip{grid-template-columns:minmax(0,1fr) auto}
  .td .td-hit.snip .td-snip{grid-column:1 / 3;grid-row:2}
  .td .td-hit .td-pills{justify-content:flex-start}
}
`;
