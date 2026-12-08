// The inbox: /inbox. Everything students have written that waits on Andrew,
// every class in one list, laid out the way mail is.
//
// Andrew, 2026-11-13: "i need an inbox ... i want this to work for an idiot
// ... make it look like gmail or something." The rules are in owed.js: an
// item stays here until he replies, presses Done, or puts it off with Later.
// Opening a row does nothing to it. Oldest first, and a row waiting more
// than two days is red.
//
// A row opens in place: the conversation, the reply box with his canned
// answers, and the buttons. Notes that are only about turning work in late
// are on To Grade instead (LateNotes below, drawn by GradingPage.jsx), and
// any row can be moved between the two.

import { useEffect, useMemo, useRef, useState } from "react";
import { currentClasses } from "../config/registry.js";
import { useClassData } from "./store.js";
import { usePhotos, useWithPhotos } from "./photos.js";
import { assignmentsOf } from "./profileTask.js";
import { realStudents } from "./sections.js";
import { rosterOf, nameShown, findStudent } from "./roster.js";
import { owedOf, reportItems, isOverdue, donePatch, replyPatch, laterPatch, routePatch, plain } from "./owed.js";
import { Linked, mentionsOf } from "./linkText.jsx";
import { theirWork } from "./theirWork.js";
import { Reopen } from "./Reopen.jsx";
import { embedOf } from "./GradeView.jsx";
import { NAV_CLASS } from "./TopNav.jsx";
import { authHeaders } from "./session.js";
import { savedPin } from "../InstructorGate.jsx";
import { PORTAL_CSS } from "./portal/style.js";
import { Face } from "./portal/bits.jsx";
import { baseCSS } from "./themes.js";
import { ThemeStyle } from "./ThemeShell.jsx";
import TopNav, { NAV_TEACH } from "./TopNav.jsx";
import { lastClass } from "./InstructorNav.jsx";
import { useWithWorksheetSubmits } from "./worksheetSubmits.js";
import { recordOf } from "./StudentPage.jsx";
import StudentPeek from "./StudentPeek.jsx";
import CardWriter from "./CardWriter.jsx";
import * as TOKENS from "./tokens.js";

const F = TOKENS.FONT.body;
// His canned answers, the same three the class's Messages page offers (YouCard.jsx).
const CANNED = ["Hope you're feeling better!", "Thanks for letting me know.", "Okay, take care."];
const DAY = 86400000;
const REPORT_DAYS = 21;

const dateWords = (ts, now = Date.now()) => {
  const d = new Date(ts), n = new Date(now);
  const same = d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
  return same ? d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};
const fullWords = (ts) => new Date(ts).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
// Tomorrow morning, and a week from this morning.
const morning = (days) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(8, 0, 0, 0); return d.getTime(); };

/** One class, loaded once and reported up: its config, data, writer and what is owed. */
function ClassFeed({ config, onFeed, reports = false }) {
  const [stored, update] = useClassData(config.storageKey);
  const [photos] = usePhotos(config.storageKey);
  const data = useWithPhotos(stored, photos);
  // The problem reports students filed from a worksheet, the last three
  // weeks of them. Read on the inbox page only, not for the count in the bar.
  const [filed, setFiled] = useState(null);
  useEffect(() => {
    if (!reports) return undefined;
    let alive = true;
    (async () => {
      try {
        const r = await fetch("/api/worksheet-submits", { method: "POST", headers: { "Content-Type": "application/json", ...(await authHeaders()) },
          body: JSON.stringify({ pin: savedPin(), groupKey: config.id, reports: true, since: new Date(Date.now() - REPORT_DAYS * DAY).toISOString() }) });
        const out = await r.json().catch(() => null);
        if (alive && out && out.ok) setFiled(out.reports || []);
      } catch { /* the inbox without the reports */ }
    })();
    return () => { alive = false; };
  }, [config.id, reports]);
  const owed = useMemo(() => {
    if (!data) return null;
    const roster = realStudents(config, rosterOf(config, data));
    return owedOf(data, assignmentsOf(config, data), roster.map(s => s.name), Date.now(), reportItems(data, roster, filed));
  }, [config, data, filed]);
  useEffect(() => { if (owed) onFeed(config.id, { config, data, update, owed }); }, [config, data, update, owed, onFeed]);
  return null;
}

/** Every running class's feed, by class id, and whether all of them are in. */
export function useFeeds({ reports = false } = {}) {
  const classes = useMemo(() => currentClasses().filter(c => !c.demo), []);
  const [feeds, setFeeds] = useState({});
  const onFeed = useMemo(() => (id, feed) => setFeeds(prev => ({ ...prev, [id]: feed })), []);
  const nodes = classes.map(c => <ClassFeed key={c.id} config={c} onFeed={onFeed} reports={reports} />);
  return { classes, feeds, nodes, loaded: classes.every(c => feeds[c.id]) };
}

const rowsOf = (classes, feeds, slot) => classes.flatMap(c => (feeds[c.id]?.owed[slot] || []).map(item => ({ ...item, classId: c.id, id: c.id + "|" + item.key })))
  .sort((x, y) => x.since - y.since);

// What the row is about, where a subject line would be.
const subjectOf = (item) => item.kind === "challenge" ? item.title : item.kind === "request" ? (item.bug ? "Bug" : "Request") : item.kind === "report" ? "Problem report" : "";

// What a reply can point at: the class's challenges and its pages, each as
// the words and the full address, so the link works wherever it is read.
const linksOf = (config, data) => {
  const at = (typeof window !== "undefined" ? window.location.origin : "") + config.path;
  return {
    challenges: assignmentsOf(config, data).map(a => ({ words: a.title, href: at + "/challenges/" + encodeURIComponent(a.id) })),
    pages: NAV_CLASS.map(n => ({ words: n.label, href: at + (n.card ? "/" + n.card : "") })),
  };
};

// The conversation an open row shows: the thread, or the words on the challenge.
function talkOf(item) {
  if (item.kind === "thread") return item.thread.filter(m => m.text || m.kind === "meeting" || m.kind === "got_it")
    .map(m => ({ id: m.id, mine: m.from === "instructor", ts: m.ts, text: m.text || (m.kind === "got_it" ? "Thumbs up" : "Make a meeting") }));
  if (item.kind === "challenge") return item.log.filter(e => e.type === "comment" || e.type === "regrade" || (e.type === "submission" && (e.why || e.text)))
    .filter(e => !e.auto).map(e => ({ id: e.id, mine: e.type === "comment" && e.from !== "student", ts: e.ts, text: e.text || e.why || plain(e.html) }));
  return [{ id: item.key, mine: false, ts: item.ts, text: item.text }];
}

// The challenge a message is on, with that student's grade and when it went in.
function ChallengeLine({ item, feed }) {
  const data = useWithWorksheetSubmits(feed.data, feed.config);
  const asg = assignmentsOf(feed.config, data).find(a => a.id === item.aid);
  if (!asg) return null;
  const r = recordOf(feed.config, data, asg, item.name);
  const grade = r.st.letter || (r.pending ? r.pending.letter : "");
  return <p className="ib-about"><b>{asg.title}</b>{grade ? <span className="ib-grade">{grade}</span> : null}{r.status ? <span className={r.late ? "late" : ""}>{r.status}</span> : null}</p>;
}

export function Open({ item, feed, act, where, peek }) {
  const { config, data } = feed;
  const [draft, setDraft] = useState("");
  const talk = talkOf(item);
  // The newest words are at the bottom, the way texts are, so the talk opens there.
  const box = useRef(null);
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [item.id]);
  const send = () => { if (draft.trim()) act(item, d => replyPatch(d, item, draft)); };
  const add = (words) => setDraft(d => (d.trim() ? d.trim() + " " : "") + words);
  const links = item.name ? linksOf(config, data) : null;
  // A challenge named in the words is a highlighted link to it (linkText.jsx).
  const mentions = mentionsOf(config, assignmentsOf(config, data), true, Date.now(), item.name ? (a) => theirWork(config, data, a, item.name) : null);
  const asg = item.kind === "challenge" ? assignmentsOf(config, data).find(a => a.id === item.aid) : null;
  const student = item.name ? findStudent(rosterOf(config, data), item.name) : null;
  // A link in a bubble opens in the popup when its file can sit in a frame.
  const openLink = item.name ? (href) => { if (!embedOf(href)) return false; peek(item, { href, title: href.replace(/^https?:\/\/(www\.)?/, "").split(/[/?#]/)[0] }); return true; } : undefined;
  const href = item.kind === "challenge" ? "/grades/" + config.id + "/flow?a=" + encodeURIComponent(item.aid)
    : item.name ? config.path + "/messages/" + encodeURIComponent(item.name) : "";
  const canMove = item.kind !== "request" && item.kind !== "report";
  return (
    <div className="ib-open">
      {item.kind === "challenge" && item.name ? <ChallengeLine item={item} feed={feed} /> : null}
      <div className="ib-talk" ref={box}>
        {talk.map(m => (
          <div key={m.id} className={"ib-msg" + (m.mine ? " mine" : "")}>
            {!m.mine && item.name ? <button type="button" className="ib-face pt-focus" aria-label={nameShown(data, item.name)} onClick={() => peek(item)}><Face config={config} data={data} name={item.name} size={30} /></button> : null}
            <div className="ib-bub">
              <p className="ib-words"><Linked text={m.text} onOpen={openLink} mentions={mentions} /></p>
              <p className="ib-when">{fullWords(m.ts)}</p>
            </div>
          </div>
        ))}
      </div>
      {item.name ? (
        <>
          <textarea className="pt-field pt-focus ib-box" value={draft} onChange={e => setDraft(e.target.value)} aria-label={"Reply to " + nameShown(data, item.name)}
            onKeyDown={e => { if ((e.metaKey || e.ctrlKey) && e.key === "Enter") send(); }} />
          <div className="ib-canned">
            {CANNED.map(c => <button key={c} type="button" className="pt-chip pt-focus" onClick={() => add(c)}>{c}</button>)}
            <select className="pt-chip pt-focus ib-pick" value="" aria-label="Link to a challenge or a page" onChange={e => { if (e.target.value) add(e.target.value); }}>
              <option value="">Link</option>
              <optgroup label="Challenges">{links.challenges.map(l => <option key={l.href} value={l.words + ": " + l.href}>{l.words}</option>)}</optgroup>
              <optgroup label="Pages">{links.pages.map(l => <option key={l.href} value={l.words + ": " + l.href}>{l.words}</option>)}</optgroup>
            </select>
          </div>
        </>
      ) : null}
      <div className="ib-acts">
        {item.name ? <button type="button" className="pt-btn pt-focus" disabled={!draft.trim()} onClick={send}>Send</button> : null}
        <button type="button" className="pt-chip pt-focus" onClick={() => act(item, d => donePatch(d, item))}>Done</button>
        {where !== "later" ? (
          <select className="pt-chip pt-focus ib-pick" value="" aria-label="Later" onChange={e => { const days = Number(e.target.value); if (days) act(item, d => laterPatch(d, item, morning(days))); }}>
            <option value="">Later</option><option value="1">Tomorrow</option><option value="7">Next week</option>
          </select>
        ) : null}
        {where === "later" ? <button type="button" className="pt-chip pt-focus" onClick={() => act(item, d => laterPatch(d, item, 0))}>Back to inbox</button> : null}
        {asg && student ? <Reopen config={config} asg={asg} student={student} onDone={(till) => setDraft(d => d.trim() ? d : "I reopened it for you until " + till + ".")} /> : null}
        {/* The two things he reaches for least, under one menu, so the row stays short. */}
        {canMove || href ? (
          <select className="pt-chip pt-focus ib-pick" value="" aria-label="More" onChange={e => { if (e.target.value === "move") act(item, d => routePatch(d, item, item.route === "late" ? "msg" : "late")); else if (e.target.value === "go") window.location.assign(href); }}>
            <option value="">More</option>
            {canMove ? <option value="move">{item.route === "late" ? "Move to inbox" : "Move to To Grade"}</option> : null}
            {href ? <option value="go">{item.kind === "challenge" ? "Grade Flow" : "Thread"}</option> : null}
          </select>
        ) : null}
      </div>
    </div>
  );
}

/** The list, mail's way: a tick box, the face and name, the subject and first words, the date. */
export function MailList({ rows, feeds, where, keys = false, onCard }) {
  const [openId, setOpenId] = useState("");
  const [picked, setPicked] = useState({});
  const [peeked, setPeeked] = useState(null);   // the student whose popup is up
  const peek = (item, work = null) => setPeeked({ classId: item.classId, name: item.name, work });
  const now = Date.now();
  // Handling a row opens the one after it, so the list is cleared in one run.
  const act = (item, patch, onward = true) => {
    const i = rows.findIndex(r => r.id === item.id);
    const next = onward && i >= 0 ? rows[i + 1] || rows[i - 1] : null;
    feeds[item.classId].update(patch);
    setOpenId(next ? next.id : "");
    setPicked(p => { const { [item.id]: _, ...rest } = p; return rest; });
  };
  // Mail's keys, on the inbox page: j and k walk the rows, r is the reply
  // box, e is Done, p is the student, Escape closes. Never while typing.
  useEffect(() => {
    if (!keys) return undefined;
    const onKey = (e) => {
      if (peeked || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t && (t.tagName === "TEXTAREA" || t.tagName === "INPUT" || t.tagName === "SELECT" || t.isContentEditable)) { if (e.key === "Escape") t.blur(); return; }
      const i = rows.findIndex(r => r.id === openId);
      if (e.key === "j" || e.key === "k") {
        e.preventDefault();
        const n = i < 0 ? (e.key === "j" ? 0 : rows.length - 1) : Math.min(rows.length - 1, Math.max(0, i + (e.key === "j" ? 1 : -1)));
        if (rows[n]) setOpenId(rows[n].id);
      } else if (e.key === "Escape") setOpenId("");
      else if (i < 0) return;
      else if (e.key === "e") { e.preventDefault(); act(rows[i], d => donePatch(d, rows[i])); }
      else if (e.key === "r") { e.preventDefault(); const box = document.querySelector(".ib-item.open .ib-box"); if (box) box.focus(); }
      else if (e.key === "p" && rows[i].name) { e.preventDefault(); peek(rows[i]); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  useEffect(() => { const el = openId && typeof document !== "undefined" ? document.querySelector(".ib-item.open") : null; if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" }); }, [openId]);
  const chosen = rows.filter(r => picked[r.id]);
  const all = rows.length > 0 && chosen.length === rows.length;
  return (
    <div className="ib-list">
      {rows.length ? (
        <div className="ib-bar">
          <input type="checkbox" className="ib-tick" checked={all} aria-label="Select all" onChange={() => setPicked(all ? {} : Object.fromEntries(rows.map(r => [r.id, true])))} />
          {chosen.length ? <button type="button" className="pt-chip pt-focus" onClick={() => chosen.forEach(r => act(r, d => donePatch(d, r), false))}>{"Done with " + chosen.length}</button> : null}
          {onCard && chosen.some(r => r.name) ? <button type="button" className="pt-chip pt-focus" onClick={() => onCard(chosen)}>Write a card</button> : null}
        </div>
      ) : null}
      {rows.map(item => {
        const feed = feeds[item.classId];
        const open = openId === item.id;
        const red = where !== "later" && isOverdue(item, now);
        const subject = subjectOf(item);
        return (
          <div key={item.id} className={"ib-item" + (open ? " open" : "") + (red ? " red" : "")}>
            <div className="ib-row">
              <input type="checkbox" className="ib-tick" checked={!!picked[item.id]} aria-label={"Select " + (item.name || subject)} onChange={() => setPicked(p => ({ ...p, [item.id]: !p[item.id] }))} />
              {item.name ? <button type="button" className="ib-face ib-rowface pt-focus" aria-label={nameShown(feed.data, item.name)} onClick={() => peek(item)}><Face config={feed.config} data={feed.data} name={item.name} size={32} /></button> : <span className="ib-noface" />}
              <button type="button" className="ib-hit pt-focus" aria-expanded={open} onClick={() => setOpenId(open ? "" : item.id)}>
                <span className="ib-name">{item.name ? nameShown(feed.data, item.name) : subject}</span>
                <span className="ib-code" style={{ color: feed.config.accent }}>{feed.config.code}</span>
                <span className="ib-line">{subject && item.name ? <b>{subject}</b> : null}<span className="ib-snip">{item.text.replace(/\s+/g, " ")}</span></span>
                <span className="ib-date">{where === "later" ? "Back " + dateWords(item.until, now) : dateWords(item.since, now)}</span>
              </button>
            </div>
            {open ? <Open item={item} feed={feed} act={act} where={where} peek={peek} /> : null}
          </div>
        );
      })}
      {peeked && feeds[peeked.classId] ? <StudentPeek config={feeds[peeked.classId].config} data={feeds[peeked.classId].data} name={peeked.name} startWork={peeked.work} onClose={() => setPeeked(null)} /> : null}
    </div>
  );
}

/** The late notes, on To Grade: the same rows, from the "late" side of every class. */
export function LateNotes({ filter = "" }) {
  const { classes, feeds, nodes, loaded } = useFeeds();
  const rows = loaded ? rowsOf(classes, feeds, "late").filter(r => !filter || r.classId === filter) : [];
  return (
    <>
      <style>{INBOX_CSS}</style>
      {nodes}
      {rows.length ? (
        <section className="ib-late">
          <h2 className="pt-secName">Late notes</h2>
          <MailList rows={rows} feeds={feeds} where="late" />
        </section>
      ) : null}
    </>
  );
}

/** How many wait in the inbox, every class together, or null until known. */
export function InboxCount() {
  const { classes, feeds, nodes, loaded } = useFeeds({ reports: true });
  const n = loaded ? rowsOf(classes, feeds, "msg").length : 0;
  // Drawn in the top bar of every page, so its look is its own, not this page's sheet.
  return <>{nodes}{n ? <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: 20, height: 20, padding: "0 6px", marginLeft: 6, borderRadius: 999, background: TOKENS.TEXT.primary, color: "#fff", fontSize: 12, fontWeight: 700 }}>{n}</span> : null}</>;
}

export default function InboxPage() {
  const { classes, feeds, nodes, loaded } = useFeeds({ reports: true });
  const [tab, setTab] = useState("msg");
  const [filter, setFilter] = useState("");
  const [card, setCard] = useState(null);   // { [classId]: [names] } while a card is being written
  // The ticked rows' students, by class, as the card's first picks.
  const cardFor = (chosen) => { const start = {}; chosen.filter(r => r.name).forEach(r => { start[r.classId] = [...new Set([...(start[r.classId] || []), r.name])]; }); setCard(start); };
  useEffect(() => { document.title = "Inbox"; }, []);
  const of = (slot) => loaded ? rowsOf(classes, feeds, slot).filter(r => !filter || r.classId === filter) : [];
  const msg = of("msg"), later = of("later"), late = of("late");
  const rows = tab === "later" ? later : msg;
  return (
    <div data-theme="clean" data-mode="day" className="ca-root pt-root" style={{ minHeight: "100vh", background: "var(--surface-page)", color: "var(--text-primary)", fontFamily: F }}>
      <ThemeStyle theme="clean" />
      <style>{baseCSS() + PORTAL_CSS + INBOX_CSS}</style>
      <div style={{ position: "sticky", top: 0, zIndex: 10 }}><TopNav config={lastClass()} tabs={NAV_TEACH} active="inbox" /></div>
      {nodes}
      <div className="ib">
        <div className="ib-head">
          <h1 className="ib-h1">Inbox</h1>
          <nav className="ib-tabs" aria-label="Inbox">
            <button type="button" className={"ib-tab pt-focus" + (tab === "msg" ? " on" : "")} onClick={() => setTab("msg")}>Inbox{loaded ? <span className="ib-n">{msg.length}</span> : null}</button>
            <button type="button" className={"ib-tab pt-focus" + (tab === "later" ? " on" : "")} onClick={() => setTab("later")}>Later{loaded ? <span className="ib-n">{later.length}</span> : null}</button>
            <a className="ib-tab pt-focus" href="/grades">Late notes{loaded ? <span className="ib-n">{late.length}</span> : null}</a>
          </nav>
          {loaded ? <button type="button" className="pt-chip pt-focus" onClick={() => setCard({})}>Write a card</button> : null}
          <div className="pt-chips ib-classes">
            <button type="button" className={"pt-chip pt-focus" + (!filter ? " on" : "")} onClick={() => setFilter("")}>All</button>
            {classes.map(c => <button key={c.id} type="button" className={"pt-chip pt-focus" + (filter === c.id ? " on" : "")} onClick={() => setFilter(c.id)}>{c.code}</button>)}
          </div>
        </div>
        {loaded ? <MailList key={tab} rows={rows} feeds={feeds} where={tab} keys={!card} onCard={cardFor} /> : null}
        {card ? <CardWriter classes={filter ? classes.filter(c => c.id === filter) : classes} feeds={feeds} start={card} onClose={() => setCard(null)} /> : null}
      </div>
    </div>
  );
}

export const INBOX_CSS = `
.ib{max-width:1040px;margin:0 auto;padding:28px 16px 96px;display:flex;flex-direction:column;gap:18px}
.ib-head{display:flex;align-items:baseline;gap:14px 28px;flex-wrap:wrap}
.ib-h1{margin:0;font-family:var(--pt-serif);font-size:34px;font-weight:600;letter-spacing:-.01em;line-height:1.1}
.ib-tabs{display:flex;gap:22px;align-items:baseline}
.pt-root .ib-tab{font-family:inherit;font-size:18px;font-weight:600;color:var(--text-secondary);text-decoration:none;padding:4px 0 6px;border:0;border-bottom:2px solid transparent;background:none;cursor:pointer;display:inline-flex;gap:8px;align-items:baseline}
.pt-root .ib-tab.on{color:var(--text-primary);border-bottom-color:var(--text-primary)}
.ib-n{font-size:14px;font-weight:600;color:var(--text-secondary)}
.ib-classes{margin-left:auto}
.ib-list{background:var(--surface-card);border-radius:16px;box-shadow:0 0 0 1px var(--line-soft);overflow:hidden}
.ib-list:empty{display:none}
.ib-bar{display:flex;align-items:center;gap:14px;min-height:52px;padding:6px 16px;border-bottom:1px solid var(--line-soft)}
.ib-item{border-bottom:1px solid var(--line-soft)}
.ib-item:last-child{border-bottom:0}
.ib-item.open{background:var(--surface-page);box-shadow:inset 3px 0 0 var(--text-primary)}
.ib-row{display:flex;align-items:center;gap:0;padding-left:16px}
.ib-row:hover{background:var(--surface-page)}
.ib-tick{width:18px;height:18px;flex:none;margin:0;accent-color:var(--text-primary);cursor:pointer}
.ib-hit{flex:1 1 auto;min-width:0;display:grid;grid-template-columns:minmax(120px,190px) auto minmax(0,1fr) auto;align-items:center;gap:12px;min-height:56px;padding:8px 16px 8px 12px;border:0;background:none;font:inherit;color:inherit;text-align:left;cursor:pointer}
.ib-noface{width:32px;height:32px;flex:none;margin-left:14px}
.ib-face{flex:none;display:inline-flex;padding:0;border:0;border-radius:999px;background:none;cursor:pointer}
.ib-face:hover{box-shadow:0 0 0 2px var(--line-strong)}
.ib-rowface{margin-left:14px}
.ib-name{font-size:16px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ib-code{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}
.ib-line{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:15px;color:var(--text-secondary)}
.ib-snip{font-weight:400}
.ib-line b{color:var(--text-primary);font-weight:600;margin-right:8px}
.ib-date{font-size:14px;font-weight:600;color:var(--text-secondary);white-space:nowrap}
.ib-item.red .ib-date{color:var(--pt-late-ink)}
.ib-item.red .ib-row{box-shadow:inset 3px 0 0 var(--pt-late-ink)}
.ib-open{padding:6px 20px 20px 62px;display:flex;flex-direction:column;gap:12px}
.ib-about{margin:0;display:flex;gap:6px 12px;flex-wrap:wrap;align-items:baseline;font-size:14px;color:var(--text-secondary)}
.ib-about b{font-size:15px;font-weight:700;color:var(--text-primary)}
.ib-about .late{color:var(--pt-late-ink);font-weight:600}
.ib-grade{font-weight:700;color:var(--text-primary)}
.ib-talk{display:flex;flex-direction:column;gap:10px;max-height:460px;overflow:auto;max-width:760px;padding:4px 4px 4px 0}
.ib-msg{display:flex;align-items:flex-end;gap:8px;max-width:86%}
.ib-msg.mine{align-self:flex-end;justify-content:flex-end}
.ib-bub{min-width:0;padding:10px 14px 8px;border-radius:18px 18px 18px 6px;background:var(--surface-card);box-shadow:0 0 0 1px var(--line-soft)}
.ib-msg.mine .ib-bub{border-radius:18px 18px 6px 18px;background:var(--text-primary);color:var(--surface-card);box-shadow:none}
.ib-words{margin:0;font-size:16px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere}
.ib-when{margin:4px 0 0;font-size:12px;font-weight:500;opacity:.7}
.ib-box{min-height:96px;resize:vertical;font-family:inherit;max-width:760px}
.ib-canned,.ib-acts{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.ib-pick{font:inherit;font-size:15px;font-weight:500;max-width:120px;cursor:pointer}
.ib-acts .pt-btn{background:var(--text-primary)}
.ib-acts .pt-btn:disabled{opacity:.4}
.ib-late{display:flex;flex-direction:column;gap:10px}
@media (max-width:720px){
  .ib-classes{margin-left:0}
  .ib-hit{grid-template-columns:minmax(0,1fr) auto;row-gap:2px}
  .ib-code{display:none}
  .ib-line{grid-column:1 / 3}
  .ib-open{padding-left:20px}
}
`;
