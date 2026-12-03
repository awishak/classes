// The student's home, top to bottom: the pinned link as a notice bar, the
// next class as the filled card, what is new, My work with only the next
// challenge, Questions, Dr. Ishak.
//
// What is new is what has happened since the student last looked: a grade
// they have not opened, a message from Dr. Ishak they have not read. When
// nothing is new the section is not drawn, and the next class comes first.

import { useState, useEffect } from "react";
import { Avatar } from "../Face.jsx";
import { usePhotos } from "../photos.js";
import { loadCards } from "../exhibit/client.js";
import { nextClassFacts, nextMeeting, followingClassFacts } from "../HomeCards.jsx";
import { isAway, idFor } from "../attendance.js";
import { kindOf } from "../dayplan.js";
import { daySlug } from "../days.js";
import { unreadNotes } from "../YouCard.jsx";
import { unseenGrades } from "../grades.js";
import { Sec, Row, Io, Btn, DrFace, I, dueWords, whenWords } from "./bits.jsx";
import { nextOwedOf } from "./work.js";
import { WorkRow } from "./MyWork.jsx";
import { QuestionsSection } from "./Questions.jsx";
import { DrCard, DrSheet } from "./ClassPage.jsx";
import { localWorksheet, listedFor, openTo } from "../localWorksheets.js";
import { VISUAL_STORY_KEY } from "../visualstory/story.jsx";
import { AUDIO_STORY_KEY } from "../audiostory/story.jsx";
import { AUDIO_RESEARCH_KEY, AUDIO_RESEARCH_TITLE, researchHref } from "../audiostory/research.jsx";
import { AUDIO_PRE_KEY, AUDIO_PRE_TITLE, preHref } from "../audiostory/pre.jsx";
import { barUp } from "../visualstory/model.js";
import { AudioReviewBar, AudioReviewRow } from "../audiostory/listendoor.jsx";
import { StoriesRow, useStoriesStage, storiesHref, STORIES_CLASSES } from "../visualstory/door.jsx";
import { portalHref } from "../visualstory/portal.jsx";
import { PreRow, usePreStanding } from "../visualstory/prerow.jsx";
import { TEAM_TOPICS_KEY, topicsHref } from "../teamtopics/sheet.jsx";
import { TAKEOVER_KEY, TAKEOVER_TITLE } from "../takeover/engine.js";
import { assignmentsOf } from "../profileTask.js";
import { deadlineOf } from "../DueCard.jsx";
import { SITDOWN_CLASSES, SITDOWN, released, sessionOf, tableOf, sitdownAssignment, linkOf } from "../worktopia/sitdown.js";
import { SITDOWN2_CLASSES, SITDOWN2, SLOTS, slotFor, whenOf, countdown, sitdown2Href, guideHref } from "../sitdown2/facts.js";
import { CULTURE_GUIDE_KEY, CULTURE_GUIDE_TITLE } from "../sitdown2/guide.jsx";
import { FINAL_PROJECT_KEY, FINAL_PROJECT_TITLE } from "../finalproject/model.js";
import { FINAL_DUE } from "../exhibit/model.js";

// The door to Sit-Down 1, in the classes that hold one, from now until the
// last sit-down is over. Andrew, 2026-10-15: "how do students reach the
// sitdown page why is that not on the front page already?" The door says the
// student's day and time, whether their Scouting Report is in, and opens
// /<class>/sitdown. A student off the tables still gets the door.
const LAST_SITDOWN = new Date(2026, 9, 23, 23, 59, 59).getTime();
export function SitdownDoor({ config, data, name, now = Date.now() }) {
  if (!SITDOWN_CLASSES.includes(config.id) || now > LAST_SITDOWN) return null;
  const session = sessionOf(name);
  const me = session ? tableOf(session, data?.sitdownRoles || {}).find(p => p.roster === name || p.name === name) : null;
  const mine = me ? linkOf(data, me.roster, sitdownAssignment(data?.assignments || config.assignments)) : null;
  const when = session ? session.day + ", " + session.time + " AM, " + SITDOWN.room : "Your group and time are on the page.";
  const say = mine ? "Your Scouting Report is in." + (released(now) ? " Your group's reports are open." : "")
    : now > SITDOWN.prepDue ? "Your Scouting Report was due " + SITDOWN.prepDueText + "."
    : "Scouting Report due " + SITDOWN.prepDueText + ".";
  return (
    <a className="pt-door pt-focus" href={"/" + config.id + "/sitdown"}>
      <span className="pt-door-main">
        <span className="pt-door-name">{SITDOWN.title + ": " + when}</span>
        <span className="pt-door-say">{say}</span>
      </span>
      <span className="pt-door-go" aria-hidden="true">Open</span>
    </a>
  );
}

// The visual story's door on the home. Andrew, 2026-10-15: students should
// not have to go into the assignment to reach the builder, so a green box
// opens it straight away, from when the builder opens to the class until the
// story's due date, read from the assignment so a moved date follows.
//
// Andrew, 2026-10-23: "if they have to complete something, it should be
// pinned at the top." So a sheet not yet submitted is a bright green bar at
// the very top of the home (DueBar), and once the student's sheet is
// submitted the bar turns into a quiet green row that says so.
export function StoryDoor({ config, data, now = Date.now() }) {
  const sheet = localWorksheet(VISUAL_STORY_KEY);
  const standing = usePreStanding(config, VISUAL_STORY_KEY);
  if (!sheet || !listedFor(sheet, config.id) || !openTo(sheet, config.id, data, now)) return null;
  const asg = assignmentsOf(config, data).find(a => a.id === "visual");
  const end = asg ? deadlineOf(asg.due, asg.dueTime) : null;
  if (!end) return null;
  // Past the due date the door stays for a student whose story Andrew
  // reopened. Andrew, 2026-11-13: "reopen the visual story so that people
  // like sidi can easily turn it in."
  const until = reopenedUntil(standing, now);
  if (now > end && !until) return null;
  const till = now > end ? untilWords(until) : dueWords(asg.due, asg.dueTime);
  return <DueBar href={"/" + config.id + "/worksheets/" + VISUAL_STORY_KEY} name="Work on your visual story" say={(now > end ? "Open until " : "Due ") + till + ". Your work saves as you go."}
    done={submittedOf(standing)} doneName="Your visual story is in" doneSay={"Submitted. You can keep editing until " + till + "."} />;
}

// The audio story's door, the same way: bright green until the student's
// story is in, from when the builder is open to the class until the Audio
// story assignment's due date.
export function AudioStoryDoor({ config, data, now = Date.now() }) {
  const sheet = localWorksheet(AUDIO_STORY_KEY);
  const standing = usePreStanding(config, AUDIO_STORY_KEY);
  if (!sheet || !listedFor(sheet, config.id) || !openTo(sheet, config.id, data, now)) return null;
  const asg = assignmentsOf(config, data).find(a => a.id === "audio");
  const end = asg ? deadlineOf(asg.due, asg.dueTime) : null;
  if (!end || now > end) return null;
  return <DueBar href={"/" + config.id + "/worksheets/" + AUDIO_STORY_KEY} name="Work on your audio story" say={"Due " + dueWords(asg.due, asg.dueTime) + ". Your work saves as you go."}
    done={submittedOf(standing)} doneName="Your audio story is in" doneSay={"Submitted. You can keep editing until " + dueWords(asg.due, asg.dueTime) + "."} />;
}

// The audio exercise's door, the same way, until the Audio exercise
// assignment is due. Andrew, 2026-11-02: the top of the COMM 3 home "should
// be about the audio story exercise."
export function AudioExerciseDoor({ config, data, now = Date.now() }) {
  const sheet = localWorksheet(AUDIO_RESEARCH_KEY);
  const standing = usePreStanding(config, AUDIO_RESEARCH_KEY);
  if (!sheet || !listedFor(sheet, config.id) || !openTo(sheet, config.id, data, now)) return null;
  const asg = assignmentsOf(config, data).find(a => a.id === "ex5");
  const end = asg ? deadlineOf(asg.due, asg.dueTime) : null;
  if (!end || now > end) return null;
  return <DueBar href={researchHref(config.id)} name={"Work on the " + AUDIO_RESEARCH_TITLE.toLowerCase()} say={"Due " + dueWords(asg.due, asg.dueTime) + ". Your work saves as you go."}
    done={submittedOf(standing)} doneName={"Your " + AUDIO_RESEARCH_TITLE.toLowerCase() + " is in"} doneSay={"Submitted. You can keep editing until " + dueWords(asg.due, asg.dueTime) + "."} />;
}

// The pre-production's door, the same way, until the Audio story
// pre-production challenge (audio-pre) is due.
export function AudioPreDoor({ config, data, now = Date.now() }) {
  const sheet = localWorksheet(AUDIO_PRE_KEY);
  const standing = usePreStanding(config, AUDIO_PRE_KEY);
  if (!sheet || !listedFor(sheet, config.id) || !openTo(sheet, config.id, data, now)) return null;
  const asg = assignmentsOf(config, data).find(a => a.id === "audio-pre");
  const end = asg ? deadlineOf(asg.due, asg.dueTime) : null;
  if (!end) return null;
  const until = reopenedUntil(standing, now);   // reopened for this student, as on the visual story
  if (now > end && !until) return null;
  const till = now > end ? untilWords(until) : dueWords(asg.due, asg.dueTime);
  return <DueBar href={preHref(config.id)} name={"Work on your " + AUDIO_PRE_TITLE.toLowerCase()} say={(now > end ? "Open until " : "Due ") + till + ". Your work saves as you go."}
    done={submittedOf(standing)} doneName={"Your " + AUDIO_PRE_TITLE.toLowerCase() + " is in"} doneSay={"Submitted. You can keep editing until " + till + "."} />;
}

// A sheet's standing says submitted once it has a hand-in time (waiting), or
// a review on a hand-in (approved, needs). Nothing known yet reads as not.
// The end of a student's own unlock, while it is still ahead, or null.
const reopenedUntil = (standing, now) => (standing && standing.until && Date.parse(standing.until) > now ? standing.until : null);
// In dueWords' shape: "Friday Nov 20, 11:59 PM".
const untilWords = (t) => { const d = new Date(t); return d.toLocaleString("en-US", { weekday: "long" }) + " " + d.toLocaleString("en-US", { month: "short", day: "numeric" }) + ", " + d.toLocaleString("en-US", { hour: "numeric", minute: "2-digit" }); };
const submittedOf = (standing) => !!(standing && standing.kind !== "open");

// The bar for something to complete: bright green at the top until the
// student's sheet is in, then the quiet green row.
export function DueBar({ href, name, say, done, doneName, doneSay }) {
  if (done) {
    return (
      <a className="pt-door pt-focus" href={href}>
        <span className="pt-door-main">
          <span className="pt-door-name">{doneName}</span>
          <span className="pt-door-say">{doneSay}</span>
        </span>
        <span className="pt-door-go" aria-hidden="true">Open</span>
      </a>
    );
  }
  return (
    <a className="pt-gobar pt-focus" href={href}>
      <span className="pt-gobar-main">
        <span className="pt-gobar-name">{name}</span>
        <span className="pt-gobar-say">{say}</span>
      </span>
      <span className="pt-gobar-go" aria-hidden="true">Open</span>
    </a>
  );
}

// Monday's link, bright and green at the top of the home. Andrew,
// 2026-10-23: "The link needs to be very like prominent, kind of the way like
// we pin a link, but make it nice and bright and green in terms of, hey,
// here's where you go." Reading opens the stories; released opens the portal,
// where the comments on the student's own story are; closed says Tuesday.
// The released bar steps down at the end of its week (barUp).
export function StoryPhaseBar({ config }) {
  const stage = useStoriesStage(config);
  if (!barUp(stage, config.id)) return null;
  const w = stage === "reading" ? { name: "Read and comment on your classmates' stories", say: "We don't have class on Monday. View and comment on at least 8 other students' stories.", href: storiesHref(config) }
    : stage === "released" ? { name: "Your classmates' comments are in", say: "See what people think of your work, by reviewer or by question.", href: portalHref(config) + "#comments" }
    : stage === "closed" ? { name: "Comments are closed", say: "The comments on your story, with names attached, come out on Tuesday.", href: portalHref(config) }
    : null;
  if (!w) return null;
  return (
    <a className="pt-gobar pt-focus" href={w.href}>
      <span className="pt-gobar-main">
        <span className="pt-gobar-name">{w.name}</span>
        <span className="pt-gobar-say">{w.say}</span>
      </span>
      <span className="pt-gobar-go" aria-hidden="true">Open</span>
    </a>
  );
}

// The door to the Locker Room, COMM 118's Weekly Challenge 3, the same way
// as the stories: bright green until the student's game is in, from when
// the sheet is open to the class until the assignment's due date. The
// Concepts in Team Communication door stood here from October 23; Andrew,
// 2026-11-01: "remove concepts in team communication as a pinned thing and
// add Locker Room, due Tuesday." The concepts sheet stays reachable from the
// worksheet button below.
export function LockerRoomDoor({ config, data, now = Date.now() }) {
  const sheet = localWorksheet(TAKEOVER_KEY);
  const standing = usePreStanding(config, TAKEOVER_KEY);
  if (!sheet || !listedFor(sheet, config.id) || !openTo(sheet, config.id, data, now)) return null;
  const asg = assignmentsOf(config, data).find(a => a.id === "wc3");
  const end = asg ? deadlineOf(asg.due, asg.dueTime) : null;
  if (!end || now > end) return null;
  return <DueBar href={"/" + config.id + "/worksheets/" + TAKEOVER_KEY} name={TAKEOVER_TITLE} say={"Due " + dueWords(asg.due, asg.dueTime) + ". Your work saves as you go."}
    done={submittedOf(standing)} doneName={TAKEOVER_TITLE + ": submitted"} doneSay={"Submitted. Due " + dueWords(asg.due, asg.dueTime) + "."} />;
}

// The doors to Sit-Down 2, on the COMM 118 home from now until the last
// slot is over. Andrew, 2026-11-06: "so do they see this on their front
// page?" The first door is the time: pick one until they have, then their
// day and time with the room. The second is the Culture Guide, bright green
// until it is handed in, until its due date on the plan.
const LAST_SITDOWN2 = Math.max(...SLOTS.map(s => s.ms)) + SITDOWN2.minutes * 60000;
export function Sitdown2Door({ config, data, name, now = Date.now() }) {
  if (!SITDOWN2_CLASSES.includes(config.id) || now > LAST_SITDOWN2) return null;
  const mine = slotFor(data, name);
  const count = mine ? countdown(mine, now) : "";
  return (
    <a className="pt-door pt-focus" href={sitdown2Href(config)}>
      <span className="pt-door-main">
        <span className="pt-door-name">{SITDOWN2.title + ": " + (mine ? whenOf(mine) + ", " + SITDOWN2.room : "pick your time")}</span>
        <span className="pt-door-say">{mine ? (count ? count + ". " : "") + "Ten minutes, just you and me. You can move your time until " + SITDOWN2.lockText + "." : "Ten minutes, just you and me, Thursday, November 12, or Friday, November 13. Pick your time on the page."}</span>
      </span>
      <span className="pt-door-go" aria-hidden="true">Open</span>
    </a>
  );
}
export function CultureGuideDoor({ config, data, now = Date.now() }) {
  const sheet = localWorksheet(CULTURE_GUIDE_KEY);
  const standing = usePreStanding(config, CULTURE_GUIDE_KEY);
  if (!sheet || !listedFor(sheet, config.id) || !openTo(sheet, config.id, data, now)) return null;
  const asg = assignmentsOf(config, data).find(a => a.id === "s2-memo");
  const end = asg ? deadlineOf(asg.due, asg.dueTime) : null;
  if (!end || now > end) return null;
  return <DueBar href={guideHref(config)} name={CULTURE_GUIDE_TITLE} say={"Due " + dueWords(asg.due, asg.dueTime) + ", before your sit-down. Your work saves as you go."}
    done={submittedOf(standing)} doneName={CULTURE_GUIDE_TITLE + ": handed in"} doneSay={"Handed in. You can keep editing until " + dueWords(asg.due, asg.dueTime) + "."} />;
}

// The week the class is in: its number and its first and last class day.
export function weekWords(config, data) {
  const weeks = data?.schedule || config.scheduleWeeks || [];
  const next = nextMeeting(config, data);
  const i = next ? weeks.indexOf(next.week) : -1;
  const dates = next ? (next.week.dates || []) : [];
  const range = dates.length ? dates[0] + (dates.length > 1 ? " to " + dates[dates.length - 1] : "") : "";
  return { n: i >= 0 ? i + 1 : 0, range, topic: next?.week?.topic || "" };
}

// The door to the final project builder. Andrew, 2026-12-02: "you have to
// make it really easy for students to get in to the builder once they can.
// put a pinned link on the front page. and also always allow me to see their
// progress." A student sees the bright bar from when the sheet is open to the
// class until the lock. With review, his door to every project's progress,
// which stands whether the sheet is open or not.
export function FinalProjectDoor({ config, data, review, now = Date.now() }) {
  const sheet = localWorksheet(FINAL_PROJECT_KEY);
  if (!sheet || !listedFor(sheet, config.id)) return null;
  const base = "/" + config.id + "/worksheets/" + FINAL_PROJECT_KEY;
  if (review) return <ProgressDoor config={config} base={base} />;
  if (!openTo(sheet, config.id, data, now) || now > Date.parse(FINAL_DUE)) return null;
  return <DueBar href={base} name={FINAL_PROJECT_TITLE + ": open the builder"} say={"Locks " + untilWords(Date.parse(FINAL_DUE)) + ". Your work saves as you go."} />;
}

// His door to every project. Andrew, 2026-12-03, of a team pressing Submit
// pre-production: "it should alert me on teh site." While a team is
// submitted and not yet approved, the door turns amber, counts the teams in
// the review page's own words and shows their faces, oldest submit first. It
// reads again when the window comes back.
function ProgressDoor({ config, base }) {
  const [wait, setWait] = useState([]);
  const [photos] = usePhotos(config.storageKey);
  useEffect(() => {
    let on = true;
    const load = () => loadCards(config.id).then(g => { if (on) setWait((g.cards || []).filter(c => !c.staff && c.handed && !g.outlines?.[c.id]).sort((a, b) => a.handed - b.handed)); }).catch(() => {});
    load();
    window.addEventListener("focus", load);
    return () => { on = false; window.removeEventListener("focus", load); };
  }, [config.id]);
  const n = wait.length;
  return (
    <a className={"pt-door pt-focus" + (n ? " pt-door-wait" : "")} href={base + "?review"}>
      <span className="pt-door-main">
        <span className="pt-door-name">{n ? "Final pre-production: " + (n === 1 ? "1 team is" : n + " teams are") + " submitted and waiting on you" : "Final projects: every student's progress"}</span>
        {n ? <span className="pt-door-faces">{wait.map(c => <span className="pt-door-team" key={c.id} title={(c.names || []).join(" and ")}>{(c.names || []).map(nm => <Avatar key={nm} profile={{ avatar: (photos || {})[nm] }} name={nm} accent={config.accent} size={40} />)}</span>)}</span>
          : <span className="pt-door-say">Each project's checklist, pages, word count and last change, with a link to read the draft.</span>}
      </span>
      <span className="pt-door-go" aria-hidden="true">Open</span>
    </a>
  );
}

export function PinBar({ data, go }) {
  const pins = data?.pins || [];
  const pin = pins[pins.length - 1];
  if (!pin) return null;
  return (
    <div className="pt-notice">
      {I.pin()}
      <span className="txt"><b>Pinned</b> {pin.title || pin.url}</span>
      <Io kind="go" href={pin.url}>Open</Io>
    </div>
  );
}

// The next class, filled in the class colour.
export function Hero({ config, data, blockOf, section, me, mark, go, instructor, children }) {
  const facts = nextClassFacts(config, data, blockOf, section);
  if (!facts) {
    return (
      <div className="pt-hero" aria-label="Next class">
        <span className="pt-eyebrow">Next class</span>
        <div className="pt-heroWhat">No classes scheduled.</div>
      </div>
    );
  }
  const myId = me ? idFor(config, data, me) : "";
  const kind = kindOf((data?.dayPlans || {})[facts.date]);
  const meets = kind === "class";
  // A day the class does not meet says so, and says what the next class day
  // holds: its title and its readings. Andrew, 2026-10-23: "no class, please
  // read for Wednesday, and you can have the links to the readings."
  const off = kind === "off";
  const after = off ? followingClassFacts(config, data, blockOf, section, facts.date) : null;
  const afterReadings = after ? (after.readings.length > 3 ? "Readings" : after.readings.length === 1 ? "1 reading" : after.readings.length ? after.readings.length + " readings" : "") : "";
  const readings = facts.readings.length > 3 ? "Readings" : facts.readings.length === 1 ? "1 reading" : facts.readings.length ? facts.readings.length + " readings" : "";
  return (
    <div className="pt-hero" aria-label={off ? "No class" : "Next class"}>
      <div className="pt-head">
        <span className="pt-eyebrow">{off ? "No class" : "Next class"} {section ? <span className="pt-heroPill">{section}</span> : null}</span>
        <span className="pt-heroPill">{config.name}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <div className="pt-heroDate">{facts.weekday}, {facts.longDate}</div>
        {facts.title ? <div className="pt-heroWhat">{facts.title}</div> : null}
      </div>
      {!instructor && facts.note ? <div className="pt-heroNote">{facts.note}</div> : null}
      {off && after ? (
        <div className="pt-heroThen">
          <span className="pt-eyebrow">Next class</span>
          {/* The readings are a button below, not a list here. Andrew,
              2026-10-23, on a card with eight titles in it: "this is bad for
              comm 118. have a link that takes them to the list of readings." */}
          <div className="pt-heroWhat">{after.weekday}, {after.longDate}{after.title ? ": " + after.title : ""}</div>
        </div>
      ) : null}
      {children}
      {!instructor && meets && myId && mark ? (
        <Coming checked={!isAway(data, facts.date, myId)} onChange={(coming) => mark(facts.date, myId, !coming)} />
      ) : null}
      {instructor ? (
        <div style={{ display: "flex", gap: 8 }}>
          <Btn kind="light" href={config.path + "/dashboard"}>Open dashboard</Btn>
          <Btn kind="glass" href={config.path + "/today"}>Room screen</Btn>
        </div>
      ) : off ? (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {STORIES_CLASSES.includes(config.id) ? <Btn kind="light" href={storiesHref(config)}>Read your classmates' stories</Btn> : null}
          {localWorksheet(TEAM_TOPICS_KEY) && listedFor(localWorksheet(TEAM_TOPICS_KEY), config.id) && openTo(localWorksheet(TEAM_TOPICS_KEY), config.id, data) ? <Btn kind="light" href={topicsHref(config.id)}>Concepts worksheet</Btn> : null}
          {after && afterReadings ? <Btn kind="glass" onClick={() => go("schedule/" + daySlug(after.date))}>{afterReadings + " for " + after.weekday}</Btn> : null}
          <Btn kind="glass" onClick={() => go("schedule")}>Schedule</Btn>
        </div>
      ) : (
        <div style={{ display: "flex", gap: 8 }}>
          {readings ? <Btn kind="light" onClick={() => go("schedule/" + daySlug(facts.date))}>{readings}</Btn> : null}
          <Btn kind={readings ? "glass" : "light"} onClick={() => go("schedule")}>Schedule</Btn>
        </div>
      )}
    </div>
  );
}

// I'll be there, in white on the hero. The same promise ComingBox makes on
// the schedule: the box answers at once and settles when the mark lands.
function Coming({ checked, onChange }) {
  const [want, setWant] = useState(null);
  const shown = want === null ? checked : want;
  const press = async (v) => { setWant(v); try { await onChange(v); } finally { setWant(null); } };
  return (
    <label style={{ display: "inline-flex", alignItems: "center", gap: 10, minHeight: 44, fontSize: 16, fontWeight: 600, color: "#fff", cursor: "pointer" }}>
      <input type="checkbox" checked={shown} onChange={e => press(e.target.checked)} style={{ width: 20, height: 20, accentColor: "#fff", cursor: "pointer" }} />
      I'll be there
    </label>
  );
}

export function StudentHome({ config, data, update, blockOf, section, name, mark, go, notice }) {
  const [more, setMore] = useState(false);
  const owed = nextOwedOf(config, data, name);
  const unseen = unseenGrades(config, data, name);
  const unread = unreadNotes(data, name);
  const fresh = [];
  unseen.forEach(u => fresh.push(
    <div key={"g-" + u.aid} className="pt-row done right">
      <div className="pt-dcol"><DrFace config={config} /></div>
      <div className="pt-side"><Io kind="go" onClick={() => go("assignments/" + u.aid)}>Open</Io></div>
      <div className="pt-main">
        <p className="pt-title say">Your <b>{u.title}</b> submission has been graded</p>
        <p className="pt-when done"><span>{u.letter}</span></p>
        <p className="pt-meta"><span>{whenWords(u.gradedAt)}</span></p>
      </div>
    </div>
  ));
  if (unread) fresh.push(
    <div key="m" className="pt-row dr right">
      <div className="pt-dcol"><DrFace config={config} /></div>
      <div className="pt-side"><Io kind="go" onClick={() => go("messages")}>Open</Io></div>
      <div className="pt-main">
        <p className="pt-title say">{unread === 1 ? "A message from " : unread + " messages from "}<b>{config.instructor?.name || "your instructor"}</b></p>
      </div>
    </div>
  );
  if (notice) fresh.push(
    <div key="n" className="pt-row dr right">
      <div className="pt-dcol"><DrFace config={config} /></div>
      <div className="pt-main">
        <p className="pt-title say">Note to the class</p>
        <p className="pt-text">{notice}</p>
      </div>
    </div>
  );
  return (
    <div className="pt-body">
      <style>{DOOR_CSS}</style>
      {/* Things to complete first, bright green; then the pin and the quieter doors. */}
      <FinalProjectDoor config={config} data={data} />
      <StoryPhaseBar config={config} />
      <AudioReviewBar config={config} />
      <StoryDoor config={config} data={data} />
      <AudioExerciseDoor config={config} data={data} />
      <AudioPreDoor config={config} data={data} />
      <AudioStoryDoor config={config} data={data} />
      <LockerRoomDoor config={config} data={data} />
      <Sitdown2Door config={config} data={data} name={name} />
      <CultureGuideDoor config={config} data={data} />
      <PinBar data={data} go={go} />
      <SitdownDoor config={config} data={data} name={name} />
      <Hero config={config} data={data} blockOf={blockOf} section={section} me={name} mark={mark} go={go} />
      {fresh.length ? <div className="pt-day"><Sec name="New" sub="Today" /><div className="pt-stack">{fresh}</div></div> : null}
      <div className="pt-day">
        <Sec name={<button type="button" className="pt-focus" onClick={() => go("assignments")} style={{ background: "none", border: 0, padding: 0, font: "inherit", cursor: "pointer" }}>My work</button>}
          sub={owed ? "Next up" : ""} />
        <div className="pt-stack">
          <PreRow config={config} />
          <StoriesRow config={config} />
          <AudioReviewRow config={config} />
          {owed ? <WorkRow asg={owed.asg} st={owed.st} ring config={config} onOpen={() => go("assignments/" + owed.asg.id)} />
            : <p className="pt-quiet">Nothing is waiting on you.</p>}
          {/* Andrew, 2026-10-19: "make it easy for them to get to their assignments." The heading was the only way in, and it did not look like one. */}
          {/* Andrew, 2026-11-09: the recap of their performance has to be easy to find, and in his words. */}
          <div className="pt-acts"><Btn onClick={() => go("mygrades")}>My grades</Btn><Btn kind="plain" onClick={() => go("assignments")}>All my work</Btn></div>
        </div>
      </div>
      <QuestionsSection config={config} name={name} profiles={data?.profiles} go={go} />
      <div className="pt-day">
        <Sec name={config.instructor?.name ? "Dr. " + String(config.instructor.name).trim().split(/\s+/).pop() : "Your instructor"} />
        <div className="pt-stack"><DrCard config={config} go={go} onMore={() => setMore(true)} /></div>
      </div>
      {more ? <DrSheet config={config} go={go} onClose={() => setMore(false)} /> : null}
      <p className="pt-quiet" style={{ textAlign: "center" }}>{config.code} · {config.name}</p>
    </div>
  );
}

export const DOOR_CSS = `
.pt-door{display:flex;align-items:center;gap:14px;padding:16px 18px;border-radius:16px;background:var(--pt-done);color:var(--pt-done-ink);text-decoration:none;box-shadow:0 0 0 1.5px var(--pt-done-ink)}
.pt-door:hover{filter:brightness(.97)}
.pt-door-wait{background:var(--pt-due);color:var(--pt-due-ink);box-shadow:0 0 0 1.5px var(--pt-due-ink)}
.pt-door-wait .pt-door-go{background:var(--pt-due-ink);color:var(--pt-due)}
.pt-door-faces{display:flex;flex-wrap:wrap;gap:10px;margin-top:6px}
.pt-door-team{display:inline-flex}
.pt-door-team>*+*{margin-left:-10px}
.pt-door-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.pt-door-name{font-size:19px;font-weight:700;line-height:1.25}
.pt-door-say{font-size:14.5px;line-height:1.4;opacity:.9}
.pt-door-go{flex:none;font-size:14px;font-weight:700;padding:8px 16px;border-radius:999px;background:var(--pt-done-ink);color:var(--pt-done)}
.pt-gobar{display:flex;align-items:center;gap:14px;padding:18px 20px;border-radius:16px;background:#15803d;color:#fff;text-decoration:none;box-shadow:0 14px 36px -18px rgba(21,128,61,.8)}
.pt-gobar:hover{filter:brightness(1.05)}
.pt-gobar-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.pt-gobar-name{font-size:20px;font-weight:700;line-height:1.25}
.pt-gobar-say{font-size:15px;line-height:1.4;opacity:.95}
.pt-gobar-go{flex:none;font-size:15px;font-weight:700;padding:10px 18px;border-radius:999px;background:#fff;color:#15803d}
.pt-heroThen{border-top:1px solid rgba(255,255,255,.28);padding-top:12px;display:flex;flex-direction:column;gap:6px}
`;

export { Row, dueWords };
