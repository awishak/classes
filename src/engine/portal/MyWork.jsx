// My work: one page, two views, and the page for one challenge.
//
// Flow is the conversation between the student and Dr. Ishak, newest first,
// with the challenge they still owe pinned on top. List is every challenge in
// due order. My grades is a page of its own (MyGradesPage, below): every
// graded challenge with its grade and his comment. A challenge's own page is its
// state card at the top (the instructions in full before the work goes in,
// folded after), the box to write, and everything said about that one piece,
// newest first, Dr. Ishak on the right.
//
// The questions and comments on the canvas were made up; nothing here is.
// Every word comes from the store or is a label the app owns.

import { useState, useEffect } from "react";
import { genId } from "../../utils.jsx";
import { feedOf } from "../AssignmentCards.jsx";
import { deletePatch } from "../AssignmentsCard.jsx";
import { markSeen, regradeOf, alive, toHtml } from "../grades.js";
import { isProfileTask } from "../profileTask.js";
import { isCheckin } from "../checkins.js";
import { CheckinForm } from "../CheckinCard.jsx";
import { schedulingLinkOf } from "../../instructors.js";
import { useMarkThreadSeen } from "../YouCard.jsx";
import { Sec, Row, Io, Btn, Chip, Lnk, Check, Gm, Face, DrFace, I, dcolOf, dueWords, whenWords, dayWords, firstLink, hostOf, drShort } from "./bits.jsx";
import { visibleAssignments, workOf, unseenOf, nextOwedOf, counts, flowOf, FLOW_FILTERS, opensWords } from "./work.js";
import { worksheetOf } from "../worksheetSubmits.js";
import { MySheet } from "../WorksheetPage.jsx";
import { useSession } from "../session.js";
import { RichComment } from "../RichComment.jsx";
import { rosterOf } from "../roster.js";
import { isLurker } from "../sections.js";
import { usePhotos } from "../photos.js";
import { useStudentTheme, useDayNight } from "../ThemeShell.jsx";
import { hasNight } from "../themes.js";
import { VISUAL_PRE_KEY, VISUAL_PRE_2_KEY } from "../visualstory/pre.jsx";
import { PreRow, PreStanding, usePreStanding, preShort, preHref } from "../visualstory/prerow.jsx";
import { StoriesRow, StoriesLink } from "../visualstory/door.jsx";
import { AudioReviewRow } from "../audiostory/listendoor.jsx";

// A challenge that is a worksheet on this site keeps a plain way back to the
// sheet after it is turned in. Andrew, 2026-10-16: "students need to be
// allowed to reopen their preproduction pages after they submit ... make the
// button clear." The sheet itself stays editable until its due date; what hid
// it was the card folding the link under Instructions once it was turned in.
const sheetWords = (key) => key === VISUAL_PRE_KEY ? "pre-production page" : "worksheet";

// A link to the visual story's instructions page or its builder.
const STORY_LINK = /^(?:https?:\/\/[^/]+)?\/(comm\w+)\/(?:worksheets\/)?visual-story\/?(?:[?#].*)?$/;

// ─── a challenge as a row ───
const tintOf = (st) => st.state === "graded" || st.state === "turnedIn" ? "done"
  : st.state === "closed-until" || st.state === "none" ? "off" : st.state === "missed" ? "late" : st.state === "open" ? "due" : "";
const lineOf = (asg, st) => st.state === "graded" ? "Graded " + st.letter
  : st.state === "turnedIn" ? "Turned in " + whenWords(st.last?.ts)
  : st.state === "closed-until" ? st.opens
  : st.state === "none" ? "No submission needed · " + dueWords(asg.due, asg.dueTime)
  : st.state === "missed" ? "Missed, was due " + dueWords(asg.due, asg.dueTime)
  : st.state === "ongoing" ? "Ongoing, all quarter"
  : "Due " + dueWords(asg.due, asg.dueTime);

// Where a challenge's work is done on this site: the worksheet it links to,
// or the visual story's builder. Andrew, 2026-10-16: "if the assignment is
// essentially Worktopia or the assignment is a visual story creator let him
// click the button and go straight to the visual creator. They don't need to
// read the instructions ... I also want that ability to go straight to the
// page from the work." The row itself still opens the challenge's page.
export function directHref(asg) {
  const story = String(asg?.instructionsUrl || "").trim().match(STORY_LINK);
  if (story) return "/" + story[1] + "/worksheets/visual-story";
  const sheet = worksheetOf(asg);
  return sheet ? "/" + sheet.classId + "/worksheets/" + sheet.key : "";
}

export function WorkRow({ asg, st, ring, onOpen, config }) {
  const tint = tintOf(st);
  const direct = directHref(asg);
  // The pre-production row carries the review once there is one.
  const pre = usePreStanding(worksheetOf(asg)?.key === VISUAL_PRE_KEY ? config : null);
  const reviewed = st.state === "turnedIn" || st.state === "graded" ? preShort(pre) : "";
  const side = st.state === "open" ? (direct ? <Io kind="go" href={direct}>Open</Io> : <Io kind="go" onClick={onOpen}>Submit</Io>)
    : st.state === "turnedIn" && direct ? <Io kind="go" href={direct}>Reopen</Io>
    : st.state === "graded" || st.state === "turnedIn" ? <Check />
    : st.state === "closed-until" ? null
    : <Io kind="go" onClick={onOpen}>Open</Io>;
  return (
    <Row tint={tint} d={dcolOf(asg.due)} ring={ring} onOpen={onOpen} side={side}>
      <p className="pt-title">{asg.title}</p>
      <p className={"pt-when " + tint}><span>{lineOf(asg, st)}{reviewed ? " · " + reviewed : ""}</span>{asg.weight ? <Gm>{asg.weight}%</Gm> : null}</p>
      {st.state === "graded" && st.last ? <p className="pt-meta">Turned in {whenWords(st.last.ts)}</p> : null}
    </Row>
  );
}

// ─── a flow entry as a row ───
const Say = ({ say }) => {
  const [before, name, after] = say;
  return <p className="pt-title say">{before}{name ? <b>{name}</b> : null}{after}</p>;
};
export function FlowRow({ config, data, name, e, onOpen }) {
  const face = e.who === "me" ? <Face config={config} data={data} name={name} /> : <DrFace config={config} />;
  const side = e.btn && e.aid ? <Io kind="go" onClick={() => onOpen(e.aid)}>{e.btn}</Io>
    : e.grade && e.aid ? <Io kind="go" onClick={() => onOpen(e.aid)}>Open</Io> : null;
  return (
    <div className={"pt-row " + e.tint + (e.who !== "me" ? " right" : "")}>
      <div className="pt-dcol">{face}</div>
      {e.who !== "me" && side ? <div className="pt-side">{side}</div> : null}
      <div className="pt-main">
        <Say say={e.say} />
        {e.grade ? <p className="pt-when done"><span>{e.grade}</span>{e.weight ? <Gm>{e.weight}%</Gm> : null}</p> : null}
        {e.means ? <p className="pt-text">{e.means}</p> : null}
        {e.text ? <p className="pt-text">{e.text}</p> : null}
        {e.link ? <div><Lnk href={e.link}>{hostOf(e.link)}</Lnk></div> : null}
        <p className="pt-meta"><span>{whenWords(e.at)}</span></p>
      </div>
      {e.who === "me" && side ? <div className="pt-side">{side}</div> : null}
    </div>
  );
}

// Rows under day headings, newest first.
export function Days({ rows, render }) {
  const groups = [];
  rows.forEach(e => {
    const d = dayWords(e.at);
    const last = groups[groups.length - 1];
    if (last && last.key === d.key) last.rows.push(e); else groups.push({ ...d, rows: [e] });
  });
  return groups.map(g => (
    <div key={g.key} className="pt-day">
      <h2 className="pt-sec"><span className="pt-secName">{g.name}</span><span className="pt-secSub">{g.date}</span></h2>
      <div className="pt-stack">{g.rows.map(render)}</div>
    </div>
  ));
}

// ─── writing to Dr. Ishak ───
export function sendMessage(update, name, text) {
  const words = String(text || "").trim();
  if (!words || !update) return;
  update(prev => {
    const threads = { ...(prev.threads || {}) };
    threads[name] = [...(threads[name] || []), { id: genId(), ts: Date.now(), from: "student", kind: "reply", text: words }];
    return { ...prev, threads };
  });
}
export function Composer({ config, update, name, placeholder, meeting = true }) {
  const [draft, setDraft] = useState("");
  const send = () => { sendMessage(update, name, draft); setDraft(""); };
  const thumb = () => update && update(prev => {
    const threads = { ...(prev.threads || {}) };
    threads[name] = [...(threads[name] || []), { id: genId(), ts: Date.now(), from: "student", kind: "got_it", text: "" }];
    return { ...prev, threads };
  });
  const link = schedulingLinkOf(config);
  return (
    <div className="pt-compose">
      <div style={{ display: "flex", gap: 8 }}>
        <input className="pt-field pt-focus" style={{ flex: 1 }} value={draft} onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); send(); } }}
          placeholder={placeholder || "Write to " + drShort(config)} aria-label={"Write to " + drShort(config)} />
        <Btn onClick={send} disabled={!draft.trim()}>Send</Btn>
      </div>
      {meeting ? (
        <div style={{ display: "flex", gap: 8 }}>
          <Chip onClick={thumb} label="Thumbs up">{I.thumb()}</Chip>
          {link ? <Chip href={link}>Make a meeting</Chip> : null}
        </div>
      ) : null}
    </div>
  );
}

// ─── the page ───
export function MyWorkPage({ config, data, update, name, go, view, setView, onGrades, initialFilter }) {
  const [filter, setFilter] = useState(initialFilter || "all");
  const [q, setQ] = useState("");
  const [chip, setChip] = useState("all");
  useMarkThreadSeen(update, data, name);
  const open = (aid) => go("assignments/" + aid);
  const unseen = unseenOf(config, data, name);
  const owed = nextOwedOf(config, data, name);
  const sw = (
    <div className="pt-head">
      <div className="pt-seg" role="tablist">
        <button type="button" role="tab" aria-selected={view === "flow"} className={view === "flow" ? "on" : ""} onClick={() => setView("flow")}>Flow</button>
        <button type="button" role="tab" aria-selected={view === "list"} className={view === "list" ? "on" : ""} onClick={() => setView("list")}>List</button>
      </div>
      <Btn onClick={onGrades}>My grades</Btn>
    </div>
  );

  if (view === "list") {
    const all = visibleAssignments(config, data).map(asg => ({ asg, st: workOf(config, data, asg, name, unseen) }));
    const rows = all.filter(r => chip === "todo" ? (r.st.state === "open" || r.st.state === "closed-until" || r.st.state === "missed")
      : chip === "done" ? (r.st.state === "graded" || r.st.state === "turnedIn") : true);
    const ongoing = rows.filter(r => r.st.state === "ongoing"), dated = rows.filter(r => r.st.state !== "ongoing");
    const months = {};
    dated.forEach(r => { const d = new Date(r.asg.due + ", 2026"); const k = isNaN(d) ? "Later" : d.toLocaleDateString("en-US", { month: "long" }); (months[k] = months[k] || []).push(r); });
    return (
      <div className="pt-body" style={{ gap: 16 }}>
        {sw}
        <PreRow config={config} />
        <StoriesRow config={config} />
        <AudioReviewRow config={config} />
        <div className="pt-chips">
          {[["all", "All", ""], ["todo", "To do", "due"], ["done", "Done", "done"]].map(([id, say, kind]) => (
            <Chip key={id} on={chip === id} kind={kind} onClick={() => setChip(id)}>{say}</Chip>
          ))}
        </div>
        {Object.entries(months).map(([m, rs]) => (
          <div key={m} className="pt-day"><Sec name={m} /><div className="pt-stack">
            {rs.map(r => <WorkRow key={r.asg.id} asg={r.asg} st={r.st} ring={owed && owed.asg.id === r.asg.id} config={config} onOpen={() => open(r.asg.id)} />)}
          </div></div>
        ))}
        {ongoing.length ? <div className="pt-day"><Sec name="All quarter" /><div className="pt-stack">
          {ongoing.map(r => <WorkRow key={r.asg.id} asg={r.asg} st={r.st} config={config} onOpen={() => open(r.asg.id)} />)}
        </div></div> : null}
        {!rows.length ? <p className="pt-quiet" style={{ textAlign: "center", padding: "16px 0" }}>Nothing here yet.</p> : null}
      </div>
    );
  }

  const needle = q.trim().toLowerCase();
  const rows = flowOf(config, data, name).filter(e => filter === "all" || e.tags.includes(filter))
    .filter(e => !needle || [e.title, e.text, ...e.say].filter(Boolean).join(" ").toLowerCase().includes(needle));
  const empty = filter === "messages" && !rows.length && !needle;
  return (
    <>
      <div className="pt-body" style={{ gap: 16 }}>
        {sw}
        <label className="pt-notice" style={{ padding: "0 14px", minHeight: 44, background: "var(--surface-card)", boxShadow: "0 0 0 1px var(--line-strong)" }}>
          {I.search()}
          <input type="search" className="pt-focus" value={q} onChange={e => setQ(e.target.value)} placeholder="Search" aria-label="Search my work"
            style={{ flex: 1, border: 0, background: "transparent", outline: 0, fontSize: 16, minWidth: 0 }} />
        </label>
        <div className="pt-chips">
          {FLOW_FILTERS.map(f => <Chip key={f.id} on={filter === f.id} kind={f.kind} onClick={() => setFilter(f.id)}>{f.label}</Chip>)}
        </div>
        {filter === "all" || filter === "work" ? <><PreRow config={config} /><StoriesRow config={config} /><AudioReviewRow config={config} /></> : null}
        {owed && (filter === "all" || filter === "work") ? (
          <div className="pt-notice" style={{ boxShadow: "inset 0 0 0 2px var(--ca-accent)", background: "var(--surface-card)" }}>
            {I.pin()}
            <span className="txt">Your <b>{owed.asg.title}</b> is due {dueWords(owed.asg.due, owed.asg.dueTime)}</span>
            {directHref(owed.asg) ? <Io kind="go" href={directHref(owed.asg)}>Open</Io> : <Io kind="go" onClick={() => open(owed.asg.id)}>Submit</Io>}
          </div>
        ) : null}
        {empty ? (
          <div className="pt-empty">
            <DrFace config={config} size={72} />
            <span className="pt-secName" style={{ fontSize: 26 }}>{drShort(config)}</span>
            {config.instructor?.officeHours ? <p className="pt-quiet" style={{ fontSize: 15 }}><b>Office hours</b> {config.instructor.officeHours}</p> : null}
            {schedulingLinkOf(config) ? <Btn kind="plain" href={schedulingLinkOf(config)}>Make a meeting</Btn> : null}
          </div>
        ) : rows.length ? (
          <Days rows={rows} render={e => <FlowRow key={e.id} config={config} data={data} name={name} e={e} onOpen={open} />} />
        ) : <p className="pt-quiet" style={{ textAlign: "center", padding: "16px 0" }}>{needle ? "Nothing matches." : "Nothing here yet."}</p>}
      </div>
      <Composer config={config} update={update} name={name} />
    </>
  );
}

// ─── My grades, a page ───
//
// Andrew, 2026-12-01: students "are asking about their grades", and the recap
// was a sheet behind a second button on My work. "My grades should be good
// for now ... both classes. doesn't need to be printed but should look nicely
// organized." So it is a page with its own address (/<class>/mygrades) and
// its own tab. No grade so far and no counts: he wants to think about
// projections first. The page is his definitions and one table; a row opens
// that challenge under My grades, where the work and his comment are.
// The whole quarter in one table, each row a way into that challenge.
// Andrew, 2026-12-01: "i'm good with teh table, but present it as somehting
// where they cna click on tehir shit ... color code them for students."
// The colour follows the grade: a for the top of either scale, down to f for
// a zero. Work with no grade yet has no colour.
const TONE = { exceptional: "a", a: "a", complete: "a", b: "b", revisions: "b", "revisions-c": "b", "late-c": "b",
  c: "c", d: "d", notquite: "d", f: "f", incomplete: "f", "incomplete-c": "f", nosub: "f", notsubmitted: "f" };
const cellOf = (st) => st.state === "graded" ? { word: st.letter, tone: TONE[st.grade?.bucket] || "" }
  : st.state === "missed" ? { word: "Missed", tone: "f" }
  : st.state === "turnedIn" ? { word: "Turned in", tone: "" }
  : st.state === "checking" ? { word: "Checking", tone: "" }
  : { word: "", tone: "" };
function GradeTable({ rows, onOpen }) {
  return (
    <div className="pt-gt">
      {rows.map(({ asg, st }) => { const c = cellOf(st); return (
        <button type="button" key={asg.id} className="pt-gtRow pt-focus" onClick={() => onOpen(asg.id)}>
          <span className="t">{asg.title}</span>
          <span className="d">{asg.due ? dueWords(asg.due, asg.dueTime) : ""}</span>
          <span className={"g" + (c.tone ? " tone-" + c.tone : "")}>{c.word}</span>
          <span className="pt-chev" aria-hidden="true">›</span>
        </button>
      ); })}
    </div>
  );
}

// Andrew's words, 2026-12-01, in his order.
const GRADE_DEFS = [
  ["F", "Failing work that does not meet any requirements."],
  ["D", "Work that meets some requirements but not all."],
  ["C", "Work that meets requirements."],
  ["B", "Work that exceeds requirements."],
  ["A", "Work that is exemplary."],
];

// The scale and the note on holistic grading, as one card. With `ask` it also
// carries his question to a student reading a grade. Andrew, 2026-12-01, of
// the audio story grades: "i want there to be a card on there. it should cover
// the F-A thing that we have done. ask them: did you submit your assignment on
// time and did you follow all directions and meet all requirements? if not
// that will have negative effects on your grade. and then also the note about
// holistic grading."
const ASK_CARD = new Set(["audio"]);
function ScaleCard({ ask = false }) {
  return (
    <div className="pt-scale">
      <p>In this course and most others, this is how grades are defined.</p>
      <dl>{GRADE_DEFS.map(([g, w]) => <div key={g}><dt>{g}</dt><dd>{w}</dd></div>)}</dl>
      {ask ? <p className="after" style={{ paddingBottom: 12 }}>Did you submit your assignment on time, and did you follow all directions and meet all requirements? If not, that will have negative effects on your grade.</p> : null}
      <p className="after">In this class, I use holistic grading. That means that your final grade is not set until all your work is completed, which gives you the opportunity to show growth throughout the quarter.</p>
    </div>
  );
}

export function MyGradesPage({ config, data, name, go }) {
  const unseen = unseenOf(config, data, name);
  const rows = visibleAssignments(config, data).map(asg => ({ asg, st: workOf(config, data, asg, name, unseen) }));
  const open = (aid) => go("mygrades/" + aid);
  return (
    <div className="pt-body" style={{ gap: 24 }}>
      <ScaleCard />
      <GradeTable rows={rows} onOpen={open} />
    </div>
  );
}

// ─── one challenge ───
export function ChallengePage({ config, data, update, name, id, go }) {
  const asg = visibleAssignments(config, data).find(a => a.id === id);
  // The student's own worksheet, read back on this page. Andrew, 2026-11-03:
  // "They need to be able to access all their answers after they complete
  // it by simply going to the page for that assignment."
  const { email } = useSession();
  const [photos] = usePhotos(config.storageKey);
  const [theme] = useStudentTheme(config);
  const [mode] = useDayNight(config);
  const sheetTheme = !hasNight(theme) ? "light" : mode === "night" ? "dark" : mode === "day" ? "light" : undefined;
  const [draft, setDraft] = useState("");
  const [fold, setFold] = useState(false);
  // Turning it in late, and asking for a regrade: each a link and a reason.
  const [lateLink, setLateLink] = useState("");
  const [lateWhy, setLateWhy] = useState("");
  const [asking, setAsking] = useState(false);
  const [regradeWhy, setRegradeWhy] = useState("");
  const [regradeLink, setRegradeLink] = useState("");
  const unseen = unseenOf(config, data, name);
  const st = asg ? workOf(config, data, asg, name, unseen) : null;
  // Opening the page is reading the grade.
  useEffect(() => { if (st?.isNew && update) update(prev => markSeen(prev, id, name)); }, [id, st?.isNew]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { try { window.scrollTo({ top: 0 }); } catch { /* server */ } }, [id]);
  if (!asg) return <p className="pt-quiet">No challenge here.</p>;

  const canSend = st.state !== "closed-until";
  // A message with a web address in it is work turned in; anything else is a
  // note. Either way the student wrote one thing in one box.
  const send = () => {
    const text = draft.trim();
    if (!text || !update || !canSend) return;
    const link = firstLink(text);
    update(prev => {
      const al = { ...(prev.assignmentLog || {}) };
      const byStudent = { ...(al[asg.id] || {}) };
      const event = link
        ? { id: genId(), ts: Date.now(), type: "submission", link, text: text.replace(link, "").trim() }
        : { id: genId(), ts: Date.now(), type: "comment", from: "student", text };
      byStudent[name] = [...(byStudent[name] || []), event];
      al[asg.id] = byStudent;
      return { ...prev, assignmentLog: al };
    });
    setDraft("");
  };
  const addEvent = (event) => update && update(prev => {
    const al = { ...(prev.assignmentLog || {}) };
    const byStudent = { ...(al[asg.id] || {}) };
    byStudent[name] = [...(byStudent[name] || []), { id: genId(), ts: Date.now(), ...event }];
    al[asg.id] = byStudent;
    return { ...prev, assignmentLog: al };
  });
  // Andrew, 2026-10-06: "I also need the ability for students to turn in work
  // late", and "it says turn in late, and they can explain why." Past the due
  // date with nothing in, the challenge takes a link and a reason.
  const turnInLate = () => {
    const link = lateLink.trim();
    if (!link) return;
    // The reason is theirs to give or not. Andrew, 2026-10-06: "you're
    // welcome to give context as to why this is being submitted late."
    addEvent({ type: "submission", link, text: "", why: lateWhy.trim(), late: true });
    setLateLink(""); setLateWhy("");
  };
  // One regrade per challenge, once a grade is out.
  const asked = regradeOf(alive(data?.assignmentLog?.[asg.id]?.[name]));
  const requestRegrade = () => {
    if (!regradeWhy.trim() || asked) return;
    addEvent({ type: "regrade", text: regradeWhy.trim(), link: firstLink(regradeLink.trim()) || regradeLink.trim() });
    setRegradeWhy(""); setRegradeLink(""); setAsking(false);
  };
  const lateBox = st.state === "missed" && update && !isProfileTask(asg) && !isCheckin(asg) ? (
    <div className="pt-stack">
      <Sec name="Turn in late" />
      <input className="pt-field pt-focus" value={lateLink} onChange={e => setLateLink(e.target.value)} aria-label="A link" placeholder="A link" />
      <textarea className="pt-field pt-focus" value={lateWhy} onChange={e => setLateWhy(e.target.value)} aria-label="You're welcome to give context as to why this is being submitted late." placeholder="You're welcome to give context as to why this is being submitted late." />
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <Btn onClick={turnInLate} disabled={!lateLink.trim()}>Turn in late</Btn>
        <span className="pt-quiet" style={{ padding: 0, fontSize: 15 }}>{config.instructor?.email || "Your instructor"} needs access to your link.</span>
      </div>
    </div>
  ) : null;
  const regradeBox = st.state === "graded" && update && !isProfileTask(asg) && !isCheckin(asg) && !asked ? (
    asking ? (
      <div className="pt-stack">
        <textarea className="pt-field pt-focus" value={regradeWhy} onChange={e => setRegradeWhy(e.target.value)} aria-label="Why should this be regraded?" placeholder="Why should this be regraded?" autoFocus />
        <input className="pt-field pt-focus" value={regradeLink} onChange={e => setRegradeLink(e.target.value)} aria-label="A new link (optional)" placeholder="A new link (optional)" />
        <div className="pt-acts">
          <Btn onClick={requestRegrade} disabled={!regradeWhy.trim()}>Send request</Btn>
          <Io onClick={() => setAsking(false)}>Cancel</Io>
        </div>
      </div>
    ) : <div><Io onClick={() => setAsking(true)}>Request a regrade</Io></div>
  ) : null;

  const tint = tintOf(st) || "";
  const words = String(asg.description || "").trim();
  // The visual story's link opens the builder, which links to the full
  // instructions itself. Andrew, 2026-10-14: "change 'more instructions' to
  // Go to story builder".
  const story = String(asg.instructionsUrl || "").trim().match(STORY_LINK);
  const sheet = story ? null : worksheetOf(asg);
  // Once the section is reading, the same page links to the classmates'
  // stories, above the fold, since the story is turned in by then.
  const storiesLink = story ? <StoriesLink config={config} /> : null;
  const more = story ? <div><Lnk href={"/" + story[1] + "/worksheets/visual-story"}>Go to story builder</Lnk></div>
    : asg.instructionsUrl && !sheet ? <div><Lnk href={asg.instructionsUrl}>More instructions</Lnk></div> : null;
  // The sheet's button sits above the fold, so it is there turned in or not.
  const isPre = !!sheet && sheet.key === VISUAL_PRE_KEY;
  const preBox = isPre ? <PreStanding config={config} /> : null;
  // A second topic, on its own page: start one, or get back to the one started.
  const second = usePreStanding(isPre ? config : null, VISUAL_PRE_2_KEY);
  const viewer = email ? { id: String(email).trim().toLowerCase(), name } : null;
  // The preferences sheet is a wide page and does not fit this card (Andrew, 2026-11-30: "it's all squished"); its button opens the whole page, read only once closed.
  const mine = sheet && viewer && sheet.classId === config.id && sheet.key !== "final-prefs"
    ? <MySheet config={config} worksheetKey={sheet.key} viewer={viewer} photos={photos} classmates={rosterOf(config, data).map(s => s.name).filter(n => n && n !== name && !isLurker(n))} theme={sheetTheme} />
    : null;
  // Pre-production for the final, graded and not a Not quite: the rest of the builder is open to them.
  const goOn = !!sheet && (sheet.key === "final-project" || sheet.key === "final-pre") && asg.id === "final-pre" && st.state === "graded" && st.letter !== "Not quite";
  const sheetBtn = sheet ? (
    <div className="pt-acts">
      {/* Andrew, 2026-12-03, of an approved final pre-production: "lets say: reopen worksheet and another button should be start work on final project." */}
      {goOn ? <><Btn href={"/" + sheet.classId + "/worksheets/final-project?step=build"}>Start work on final project</Btn><Btn kind="light" href={"/" + sheet.classId + "/worksheets/final-project?step=pre"}>Reopen worksheet</Btn></>
        : <Btn href={"/" + sheet.classId + "/worksheets/" + sheet.key}>{st.state === "open" || st.state === "missed" ? "Open your " + sheetWords(sheet.key) : "Reopen your " + sheetWords(sheet.key)}</Btn>}
      {isPre ? <Btn kind="light" href={preHref(config, VISUAL_PRE_2_KEY)}>{second ? "Reopen your second topic" : "Plan a second topic"}</Btn> : null}
      {st.state === "turnedIn" || st.state === "graded" ? <span className="pt-quiet" style={{ padding: 0 }}>You can keep editing until the due date. Press Submit again when you change something.</span> : null}
    </div>
  ) : null;
  const instructions = (words || asg.instructionsUrl) ? (
    st.state === "open" || st.state === "missed"
      ? <div className="pt-stack">{words ? <p className="pt-text" style={{ fontSize: 17 }}>{words}</p> : null}{storiesLink}{preBox}{sheetBtn}{mine}{more}</div>
      : <div className="pt-stack">
          {storiesLink}
          {preBox}
          {sheetBtn}
          {mine}
          <div className="pt-acts"><Io onClick={() => setFold(v => !v)}>Instructions</Io>{st.state === "turnedIn" && canSend ? <span className="pt-quiet" style={{ padding: 0 }}>Send another link below.</span> : null}</div>
          {fold ? <>{words ? <p className="pt-text" style={{ fontSize: 17 }}>{words}</p> : null}{more}</> : null}
        </div>
  ) : null;

  const box = canSend && !isProfileTask(asg) ? (
    <div className="pt-stack">
      <textarea className="pt-field pt-focus" value={draft} onChange={e => setDraft(e.target.value)} aria-label="Send a message or a link"
        placeholder={st.state === "graded" ? "Write to " + drShort(config) + " about this" : st.state === "open" ? "A message, a link, or both" : "Ask about this challenge"} style={{ minHeight: 72 }} />
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <Btn onClick={send} disabled={!draft.trim()}>{st.state === "open" ? "Submit link" : "Send"}</Btn>
        {st.state === "open" ? <span className="pt-quiet" style={{ padding: 0, fontSize: 15 }}>{config.instructor?.email || "Your instructor"} needs access to your link.</span> : null}
      </div>
    </div>
  ) : isProfileTask(asg) ? <div><Btn onClick={() => go("you")}>Your card</Btn></div> : null;

  const top = (
    <div className={"pt-row " + tint} style={{ flexDirection: "column", alignItems: "stretch", gap: 12, padding: 20 }}>
      <p className="pt-title">{asg.title}</p>
      {st.state === "graded" ? (
        <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
          {/* A word as long as Completed with Revisions comes down a size and
              wraps, so it fits a phone. */}
          <span className="pt-tileN" style={{ fontSize: String(st.letter || "").length > 12 ? 28 : 40, lineHeight: 1.1, color: "var(--pt-done-ink)" }}>{st.letter}</span>
          <span className="pt-meta" style={{ color: "var(--text-primary)" }}><span>Graded {whenWords(st.grade?.ts)}</span>{asg.weight ? <Gm>{asg.weight}%</Gm> : null}</span>
        </div>
      ) : (
        <p className={"pt-when " + tint}><span>{lineOf(asg, st)}</span>{asg.weight ? <Gm>{asg.weight}%</Gm> : null}</p>
      )}
      {st.state === "graded" && st.grade?.bucket ? null : null}
      {st.state === "graded" && st.comments?.length === 0 ? null : null}
      {st.state === "graded" ? <p className="pt-meta">{st.last ? "Turned in " + whenWords(st.last.ts) + " · " : ""}Due {dueWords(asg.due, asg.dueTime)}</p>
        : st.state === "turnedIn" ? <p className="pt-meta">Due {dueWords(asg.due, asg.dueTime)}</p>
        : st.state === "closed-until" ? <div className="pt-acts"><span className="pt-io off">{opensWords(asg)}</span></div> : null}
      {instructions}
      {regradeBox}
      {st.state === "open" ? box : lateBox}
    </div>
  );

  // A check-in is its form, editable until Sunday night, and nothing else.
  if (isCheckin(asg)) {
    return (
      <div className="pt-body">
        <div className={"pt-row " + tint} style={{ flexDirection: "column", alignItems: "stretch", gap: 12, padding: 20 }}>
          <p className="pt-title">{asg.title}</p>
          <p className={"pt-when " + tint}><span>{lineOf(asg, st)}</span></p>
          <CheckinForm config={config} data={data} update={update} name={name} asg={asg} />
        </div>
      </div>
    );
  }

  const feed = feedOf(config, data, asg, name).filter(m => m.kind !== "due" || m.at);
  return (
    <div className="pt-body">
      {top}
      {st.state === "graded" && ASK_CARD.has(asg.id) ? <ScaleCard ask /> : null}
      {st.state === "graded" ? <Sec name="About this work" /> : null}
      {st.state !== "open" ? box : null}
      <div className="pt-stack">
        {feed.map(m => {
          const mine = m.from === "student";
          const face = mine ? <Face config={config} data={data} name={name} /> : <DrFace config={config} />;
          const say = m.kind === "grade" ? ["Your ", asg.title, " submission has been graded"]
            : m.kind === "regrade" ? ["You asked for a regrade on " + dayWords(m.at).date + "."]
            : m.kind === "sent" ? ["You turned in ", asg.title]
            : m.kind === "due" ? ["Your ", asg.title, " is due " + m.text.replace(/^Due /, "")]
            : mine ? ["You wrote"] : [drShort(config) + " wrote"];
          const link = m.kind === "sent" ? firstLink(m.text) : m.kind === "regrade" ? m.link : "";
          const text = m.kind === "sent" ? m.text.replace(link, "").trim() : m.kind === "due" ? "" : m.text;
          const tintM = m.kind === "grade" ? "done" : m.kind === "due" ? "due" : mine ? "me" : "dr";
          return (
            <div key={m.id} className={"pt-row " + tintM + (mine ? "" : " right")}>
              <div className="pt-dcol">{face}</div>
              <div className="pt-main">
                <Say say={say} />
                {m.kind === "grade" ? <p className="pt-when done"><span>{m.letter}</span></p> : null}
                {/* The card above defines the letters for this challenge, so the older line for the letter is left off. */}
                {m.kind === "grade" && m.means && !ASK_CARD.has(asg.id) ? <p className="pt-text">{m.means}</p> : null}
                {m.why ? <p className="pt-text"><strong>Late: </strong>{m.why}</p> : null}
                {text ? <p className="pt-text">{text}</p> : null}
                {link ? <div><Lnk href={link}>{hostOf(link)}</Lnk></div> : null}
                <p className="pt-meta">
                  <span>{m.at ? whenWords(m.at) : ""}</span>
                  {mine && m.kind !== "grade" && m.kind !== "regrade" && update ? (
                    <button type="button" className="pt-focus" onClick={() => update(prev => deletePatch(prev, asg.id, name, m.id, name))}
                      style={{ background: "none", border: 0, padding: 0, minHeight: 28, fontSize: 13, fontWeight: 600, color: "var(--state-late)", cursor: "pointer" }}>Delete</button>
                  ) : null}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

