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
// So the front is four counts. A press on one opens its list, and a press on
// a row of the list opens the rest. Nothing here has rules of its own:
//
//   Messages     owed.js, the inbox's rule; an open row is the inbox's own
//                reply box (Open in InboxPage.jsx)
//   Assignments  queueOf, the To Grade page's rows
//   Bugs         the inbox's requests, bugs and worksheet problem reports
//   Coming up    the next seven days of each class: class days off the
//                schedule, challenges by their deadline
//
// The page keeps one line of counts a day on the plan row (`todayLog`), the
// first time it is opened that day, and shows the change since the last day
// on record. The classes come from the registry, so a new term's classes are
// here the day they are current.

import { useEffect, useMemo, useState } from "react";
import { useFeeds, Open, INBOX_CSS } from "./InboxPage.jsx";
import { isOverdue } from "./owed.js";
import { assignmentsOf } from "./profileTask.js";
import { realStudents } from "./sections.js";
import { rosterOf, nameShown } from "./roster.js";
import { queueOf } from "./GradingPage.jsx";
import { needsGrade, lookedAt } from "./AssignmentsCard.jsx";
import { useWorksheetSheets, withWorksheetSubmits } from "./worksheetSubmits.js";
import { alive } from "./grades.js";
import { allDays, dayTitles, parseDay, daySlug } from "./days.js";
import { getSession } from "./session.js";
import { isInstructorEmail } from "../instructors.js";
import { loadCards } from "./exhibit/client.js";
import { CLASSES as EXHIBIT_CLASSES } from "./exhibit/model.js";
import { PORTAL_CSS } from "./portal/style.js";
import { Face, Btn, Chip, Dcol } from "./portal/bits.jsx";
import { baseCSS } from "./themes.js";
import { ThemeStyle } from "./ThemeShell.jsx";
import TopNav, { NAV_TEACH } from "./TopNav.jsx";
import { lastClass } from "./InstructorNav.jsx";
import StudentPeek from "./StudentPeek.jsx";
import * as TOKENS from "./tokens.js";

const F = TOKENS.FONT.body;
const DAY = 86400000;
const AHEAD = 7;        // days of Coming up
const KEEP = 14;        // days of counts kept on the plan row
const FACES = 30;       // faces a list shows before "Show all"

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayKey = (ts) => new Date(ts).toLocaleDateString("en-CA");
const dateWords = (ts) => new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const timeWords = (ts) => new Date(ts).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
// Days by the calendar, so a note from last night is a day old this morning.
const waited = (since, now) => { const a = new Date(since), b = new Date(now); a.setHours(0, 0, 0, 0); b.setHours(0, 0, 0, 0); const d = Math.round((b - a) / DAY); return d < 1 ? "Today" : d === 1 ? "1 day" : d + " days"; };
const isBug = (item) => item.kind === "report" || item.kind === "request";
const kindWords = (item) => item.kind === "challenge" ? item.title : item.kind === "request" ? (item.bug ? "Bug" : "Request") : item.kind === "report" ? "Problem report" : "";
const isFinal = (config, asg) => !!EXHIBIT_CLASSES[config.id] && asg.id !== "final-pre" && /\/worksheets\/final-project/.test(asg.instructionsUrl || "");

/** One class's assignments to grade and its next seven days, from the class as the To Grade page reads it. */
function dayOf(config, data, now) {
  const roster = realStudents(config, rosterOf(config, data));
  const assignments = assignmentsOf(config, data);
  const queue = queueOf(config, data);
  const end = now + AHEAD * DAY;

  const grade = queue.map(r => {
    const by = data.assignmentLog?.[r.id] || {};
    const names = roster.map(s => s.name).filter(n => { const log = alive(by[n]); return needsGrade(log) && !lookedAt(data, r.id, n, log); });
    const unreleased = !r.released && r.at <= now && (r.sorted > 0 || names.length > 0);
    return names.length || unreleased ? { ...r, id: r.key, names, unreleased } : null;
  }).filter(Boolean);

  const coming = [];
  queue.filter(r => r.at > now && r.at <= end).forEach(r => {
    const asg = assignments.find(a => a.id === r.id) || {};
    const by = data.assignmentLog?.[r.id] || {};
    coming.push({
      id: "due:" + r.key, kind: "due", classId: config.id, at: r.at, title: r.title, in: r.in, of: r.of,
      names: roster.map(s => s.name).filter(n => !alive(by[n]).some(e => e.type === "submission")),
      href: config.path + "/challenges/" + encodeURIComponent(r.id), grade: r.href,
      final: isFinal(config, asg) ? (asg.instructionsUrl || "").split("?")[0] + "?progress" : "",
    });
  });
  assignments.forEach(a => {
    const at = Date.parse(a.opensAt || "");
    if (at > now && at <= end) coming.push({ id: "opens:" + config.id + ":" + a.id, kind: "opens", classId: config.id, at, title: a.title, href: config.path + "/challenges/" + encodeURIComponent(a.id) });
  });
  const weeks = data.schedule || config.scheduleWeeks || [];
  const titles = dayTitles(weeks, data.dayPlans);
  const midnight = new Date(now); midnight.setHours(0, 0, 0, 0);
  allDays(weeks).forEach(d => {
    const at = parseDay(d.date)?.getTime();
    if (at == null || at < midnight.getTime() || at > end) return;
    coming.push({ id: "class:" + config.id + ":" + d.date, kind: "class", classId: config.id, at, title: titles[d.date]?.title || "", href: config.path + "/dashboard/" + daySlug(d.date) });
  });
  return { grade, coming };
}

// One class, laid over with its worksheet hand-ins, reported up. A component
// a class, so the page can hold any number of them (the hook is per class).
function ClassDay({ feed, now, onDay }) {
  const { config, data } = feed;
  const sheets = useWorksheetSheets(config, data);
  const day = useMemo(() => dayOf(config, withWorksheetSubmits(data, config, sheets), now), [config, data, sheets, now]);
  useEffect(() => { onDay(config.id, day); }, [config.id, day, onDay]);
  return null;
}

const Pill = ({ kind = "ink", children }) => <span className={"pt-gpill " + kind}>{children}</span>;

/** A few faces, overlapped, for a count on the front. */
function Stack({ people, feeds }) {
  const seen = new Set();
  const few = people.filter(p => p.name && feeds[p.classId] && !seen.has(p.classId + p.name) && seen.add(p.classId + p.name)).slice(0, 5);
  return <span className="td-stack">{few.map(p => <Face key={p.classId + p.name} config={feeds[p.classId].config} data={feeds[p.classId].data} name={p.name} size={26} />)}</span>;
}

/** Students as buttons, a face and a first name each. A press opens the student. */
function People({ names, feed, peek }) {
  const [all, setAll] = useState(false);
  const shown = all ? names : names.slice(0, FACES);
  return (
    <div className="td-people">
      {shown.map(n => (
        <button key={n} type="button" className="pt-chip pt-focus td-who" onClick={() => peek(feed.config.id, n)}>
          <Face config={feed.config} data={feed.data} name={n} size={24} />{nameShown(feed.data, n).split(" ")[0]}
        </button>
      ))}
      {names.length > shown.length ? <Chip onClick={() => setAll(true)}>{"Show all " + names.length}</Chip> : null}
    </div>
  );
}

/** The final project as the builder's checklist counts it, read when the row is opened. */
function FinalCounts({ classId }) {
  const [cards, setCards] = useState(null);
  useEffect(() => {
    let on = true;
    loadCards(classId).then(got => { if (on) setCards((got.cards || []).filter(c => !c.staff && (c.makers || []).length)); }).catch(() => { if (on) setCards([]); });
    return () => { on = false; };
  }, [classId]);
  if (!cards || !cards.length) return null;
  const met = cards.filter(c => (c.list || []).length && c.list.every(l => l.ok)).length;
  const bare = cards.filter(c => c.way === "exhibit" && !(c.tally?.blocks > 0)).length;
  const unsourced = cards.filter(c => !(c.tally?.sources > 0)).length;
  return (
    <div className="td-pills">
      <Pill kind={met ? "done" : "ink"}>{met + " of " + cards.length + " meet the checklist"}</Pill>
      {bare ? <Pill kind="late">{bare + " with nothing built"}</Pill> : null}
      {unsourced ? <Pill kind="late">{unsourced + " with no sources"}</Pill> : null}
    </div>
  );
}

/** One line of a list: who or when, the name, the class, the pills. A press opens the rest under it. */
function Line({ lead, name, feed, pills, open, onToggle, red, children }) {
  return (
    <div className={"ib-item" + (open ? " open" : "") + (red ? " red" : "")}>
      <div className="ib-row">
        <span className="td-lead">{lead}</span>
        <button type="button" className="ib-hit td-hit pt-focus" aria-expanded={open} onClick={onToggle}>
          <span className="ib-name">{name}</span>
          <span className="ib-code" style={{ color: feed.config.accent }}>{feed.config.code}</span>
          <span className="td-pills">{pills}</span>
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
  const [tab, setTab] = useState("");
  const [filter, setFilter] = useState("");
  const [openId, setOpenId] = useState("");
  const [peeked, setPeeked] = useState(null);
  useEffect(() => { document.title = "Today"; }, []);
  const ready = loaded && classes.every(c => days[c.id]);
  const mine = classes.filter(c => !filter || c.id === filter);

  const owed = loaded ? mine.flatMap(c => feeds[c.id].owed.msg.map(item => ({ ...item, classId: c.id, id: c.id + "|" + item.key }))).sort((x, y) => x.since - y.since) : [];
  const lists = {
    messages: owed.filter(i => !isBug(i)),
    grade: ready ? mine.flatMap(c => days[c.id].grade) : [],
    bugs: owed.filter(isBug),
    coming: ready ? mine.flatMap(c => days[c.id].coming).sort((x, y) => x.at - y.at) : [],
  };
  const countsOf = (id) => {
    const o = feeds[id].owed.msg;
    return { messages: o.filter(i => !isBug(i)).length, bugs: o.filter(isBug).length, grade: days[id].grade.reduce((n, r) => n + r.names.length, 0) };
  };
  const count = { messages: lists.messages.length, grade: lists.grade.reduce((n, r) => n + r.names.length, 0), bugs: lists.bugs.length, coming: lists.coming.filter(i => i.kind !== "class").length };

  // One line of counts a class a day, kept the first time the page is opened that day.
  // Only from a signed-in instructor session: the database refuses a plan row
  // from a PIN alone, and a refused save would sit on the page as unsaved.
  const today = dayKey(now);
  useEffect(() => {
    if (!ready || !isInstructorEmail(getSession()?.user?.email)) return;
    classes.forEach(c => {
      if (feeds[c.id].data.todayLog?.[today]) return;
      const n = countsOf(c.id);
      feeds[c.id].update(d => (d.todayLog?.[today] ? d : { ...d, todayLog: { ...Object.fromEntries(Object.entries(d.todayLog || {}).sort().slice(1 - KEEP)), [today]: n } }));
    });
  }, [ready]);   // eslint-disable-line react-hooks/exhaustive-deps
  // The change since the last day on record before today, the picked classes together.
  const since = (() => {
    if (!ready) return null;
    const out = { messages: 0, grade: 0, bugs: 0, day: "" };
    let any = false;
    mine.forEach(c => {
      const day = Object.keys(feeds[c.id].data.todayLog || {}).filter(k => k < today).sort().pop();
      if (!day) return;
      any = true;
      const was = feeds[c.id].data.todayLog[day], is = countsOf(c.id);
      ["messages", "grade", "bugs"].forEach(k => { out[k] += (is[k] || 0) - (was[k] || 0); });
      if (day > out.day) out.day = day;
    });
    return any ? out : null;
  })();
  const sinceWords = (k) => { if (!since || !since[k]) return ""; const d = new Date(since.day + "T12:00:00"); return (since[k] > 0 ? "+" : "") + since[k] + " since " + WEEKDAY[d.getDay()]; };

  const TILES = [["messages", "Messages"], ["grade", "Assignments"], ["bugs", "Bugs"], ["coming", "Coming up"]];
  const facesOf = { messages: lists.messages, bugs: lists.bugs, grade: lists.grade.flatMap(r => r.names.map(name => ({ classId: r.classId, name }))), coming: [] };
  const shown = tab || (TILES.find(([k]) => lists[k].length) || [""])[0];
  const pick = (k) => { setTab(k); setOpenId(""); };
  const toggle = (id) => setOpenId(o => (o === id ? "" : id));
  const peek = (classId, name, work = null) => setPeeked({ classId, name, work });
  const act = (item, patch) => { feeds[item.classId].update(patch); setOpenId(""); };

  return (
    <div data-theme="clean" data-mode="day" className="ca-root pt-root" style={{ minHeight: "100vh", background: "var(--surface-page)", color: "var(--text-primary)", fontFamily: F }}>
      <ThemeStyle theme="clean" />
      <style>{baseCSS() + PORTAL_CSS + INBOX_CSS + TODAY_CSS}</style>
      <div style={{ position: "sticky", top: 0, zIndex: 10 }}><TopNav config={lastClass()} tabs={NAV_TEACH} active="daily" /></div>
      {nodes}
      {loaded ? classes.map(c => <ClassDay key={c.id} feed={feeds[c.id]} now={now} onDay={onDay} />) : null}
      <div className="ib td">
        <div className="ib-head">
          <h1 className="ib-h1">Today</h1>
          <Pill>{new Date(now).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</Pill>
          <div className="pt-chips ib-classes">
            <Chip on={!filter} onClick={() => setFilter("")}>All</Chip>
            {classes.map(c => <Chip key={c.id} on={filter === c.id} onClick={() => setFilter(c.id)}>{c.code}</Chip>)}
          </div>
        </div>
        {ready ? (
          <div className="td-tiles">
            {TILES.map(([k, say]) => (
              <button key={k} type="button" className={"pt-tile pt-focus td-tile" + (shown === k ? " on" : "")} aria-pressed={shown === k} onClick={() => pick(k)}>
                <span className="td-say">{say}</span>
                <span className="pt-tileN">{count[k]}</span>
                <span className="td-foot"><Stack people={facesOf[k]} feeds={feeds} />{sinceWords(k) ? <Pill kind={since[k] > 0 ? "due" : "done"}>{sinceWords(k)}</Pill> : null}</span>
              </button>
            ))}
          </div>
        ) : null}

        {ready && (shown === "messages" || shown === "bugs") ? (
          <div className="ib-list">
            {lists[shown].map(item => {
              const feed = feeds[item.classId], open = openId === item.id, red = isOverdue(item, now);
              return (
                <Line key={item.id} feed={feed} open={open} red={red} onToggle={() => toggle(item.id)}
                  lead={item.name ? <button type="button" className="ib-face pt-focus" aria-label={nameShown(feed.data, item.name)} onClick={() => peek(item.classId, item.name)}><Face config={feed.config} data={feed.data} name={item.name} size={32} /></button> : null}
                  name={item.name ? nameShown(feed.data, item.name) : kindWords(item)}
                  pills={<>{item.name && kindWords(item) ? <Pill>{kindWords(item)}</Pill> : null}<Pill kind={red ? "late" : "ink"}>{waited(item.since, now)}</Pill></>}>
                  <Open item={item} feed={feed} act={act} where="msg" peek={(it, work) => peek(it.classId, it.name, work)} />
                </Line>
              );
            })}
          </div>
        ) : null}

        {ready && shown === "grade" ? (
          <div className="ib-list">
            {lists.grade.map(r => {
              const feed = feeds[r.classId], open = openId === r.id;
              return (
                <Line key={r.id} feed={feed} open={open} onToggle={() => toggle(r.id)} name={r.title}
                  lead={r.due ? <Dcol d={[WEEKDAY[new Date(r.at).getDay()], String(new Date(r.at).getDate())]} /> : null}
                  pills={<>{r.names.length ? <Pill kind="due">{r.names.length + (r.released ? " in after a grade" : " to grade")}</Pill> : null}{r.unreleased ? <Pill kind="late">Not released</Pill> : null}</>}>
                  <div className="ib-open td-open">
                    {r.names.length ? <People names={r.names} feed={feed} peek={peek} /> : null}
                    <div className="ib-acts"><Btn href={r.href}>Grade</Btn></div>
                  </div>
                </Line>
              );
            })}
          </div>
        ) : null}

        {ready && shown === "coming" ? (
          <div className="ib-list">
            {lists.coming.map(i => {
              const feed = feeds[i.classId], open = openId === i.id, d = new Date(i.at);
              return (
                <Line key={i.id} feed={feed} open={open} onToggle={() => toggle(i.id)} name={i.title || (i.kind === "class" ? "Class" : "")}
                  lead={<Dcol d={[WEEKDAY[d.getDay()], String(d.getDate())]} />}
                  pills={i.kind === "class" ? <Pill>Class</Pill> : i.kind === "opens" ? <Pill kind="done">{"Opens " + timeWords(i.at)}</Pill>
                    : <><Pill kind="due">{"Due " + timeWords(i.at)}</Pill>{i.final ? null : <Pill kind={i.in === i.of ? "done" : "ink"}>{i.in + " of " + i.of + " in"}</Pill>}</>}>
                  <div className="ib-open td-open">
                    {i.final ? <FinalCounts classId={i.classId} /> : null}
                    {i.kind === "due" && !i.final && i.names.length ? <People names={i.names} feed={feed} peek={peek} /> : null}
                    <div className="ib-acts">
                      <Btn href={i.href}>{i.kind === "class" ? "Day plan" : "Open"}</Btn>
                      {i.final ? <Chip href={i.final}>Progress</Chip> : null}
                      {i.kind === "due" ? <Chip href={i.grade}>Grade Flow</Chip> : null}
                    </div>
                  </div>
                </Line>
              );
            })}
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
.td-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.pt-root .td-tile{border:0;font:inherit;color:inherit;text-align:left;cursor:pointer;gap:8px;padding:14px 16px;min-height:116px}
.pt-root .td-tile.on{box-shadow:inset 0 0 0 2px var(--text-primary)}
.td-say{font-size:15px;font-weight:600}
.td-tile .pt-tileN{font-size:40px}
.td-foot{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-height:26px;margin-top:auto}
.td-stack{display:inline-flex}
.td-stack > span + span{margin-left:-8px}
.td-stack > span{border-radius:999px;box-shadow:0 0 0 2px var(--surface-card)}
.td .pt-gpill{min-height:26px;white-space:nowrap}
.td .pt-gpill.ink{background:var(--surface-sunk);color:var(--text-primary)}
.td-lead{width:40px;flex:none;display:flex;align-items:center;justify-content:center}
.td .pt-dw{color:var(--text-primary)}
.td .td-hit{grid-template-columns:minmax(0,1fr) auto auto;min-height:52px}
.td-pills{display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:flex-end}
.td-open .td-pills{justify-content:flex-start}
.td .td-open{padding-top:10px}
.td-people{display:flex;gap:6px;flex-wrap:wrap}
.pt-root .td-who{min-height:34px;padding:0 12px 0 5px;font-size:14px;cursor:pointer}
@media (max-width:720px){
  .td-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}
  .td .td-hit{grid-template-columns:minmax(0,1fr) auto}
  .td .td-hit .td-pills{grid-column:1 / 3;justify-content:flex-start}
}
`;
