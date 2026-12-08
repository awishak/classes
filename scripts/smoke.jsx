// Render every surface once, on the server, and fail if any of them throws.
//
// check-refs catches a JSX component used with no definition. It cannot catch a
// plain variable, because it works on `<Foo` and nothing else. That gap has now
// cost two crashes: the room screen's idle board on 23 August, and Class Flow
// today, both from a name that was legal JavaScript right up until it ran.
//
// Actually rendering the thing catches both, and every other reference error
// that only exists at runtime. No new dependency: react-dom is already here.
//
// Run with `npm run smoke`. The build runs it too.

import "./smoke-globals.js";
import { readFileSync } from "node:fs";
import { renderToString } from "react-dom/server";
import Dashboard, {
  FlowPanel, TodoPanel, NowPanel, ScratchPanel, AttendancePanel, QuestionsPanel,
  BoardsPanel, StockedPanel, AssignmentsPanel, CommandBar, Readings, IdeasPanel,
  ColorsSheet, NoteSheet, ShortcutSheet,
} from "../src/engine/Dashboard.jsx";
import ClassroomView, { Content as CastContent } from "../src/engine/ClassroomView.jsx";
import { Castable, MoveSectionMenu } from "../src/engine/Dashboard.jsx";
import { mediaSteps, liveStep, mediaKind, viewUrl } from "../src/engine/media.js";
import { pathFor } from "../api/upload.js";
import { baseCSS } from "../src/engine/themes.js";
import RosterSheet from "../src/engine/RosterSheet.jsx";
import LoginPage from "../src/LoginPage.jsx";
import { whereTo, studentFor } from "../src/engine/session.js";
import { parseRoster, mergeRoster } from "../src/engine/roster.js";
import { withWorksheetSubmits } from "../src/engine/worksheetSubmits.js";
import * as sp from "../src/engine/submissionPages.js";
import { SubmissionSheet, PageEditor } from "../src/engine/SubmissionPage.jsx";
import { memoryStore } from "../src/engine/worktopia/store.js";
import { createSaver } from "../src/engine/visualstory/saver.js";
import * as vsm from "../src/engine/visualstory/model.js";
import * as vsp from "../src/engine/visualstory/photos.js";
import { StoryView, HtmlFrame } from "../src/engine/visualstory/story.jsx";
import * as vsr from "../src/engine/visualstory/storyreview.jsx";
import { PreSheet, missingOf, standing, FIELDS } from "../src/engine/visualstory/pre.jsx";
import { TopicsSheet, missingOf as topicsMissing, FIELDS as TOPIC_FIELDS, SLOTS as TOPIC_SLOTS } from "../src/engine/teamtopics/sheet.jsx";
import { topicsOf, byTopic } from "../src/engine/teamtopics/review.jsx";
import { IdeasSheet, FIELDS as IDEA_FIELDS, REQUIRED as IDEA_REQUIRED, missingOf as ideasMissing, marksOf, statusFor, MARKS as IDEA_MARKS } from "../src/engine/audiostory/ideas.jsx";
import { ideasOf } from "../src/engine/audiostory/board.jsx";
import { ResearchSheet, FIELDS as RESEARCH_FIELDS, missingOf as researchMissing } from "../src/engine/audiostory/research.jsx";
import { audioOf, refuse as refuseAudio, formatOf as audioFormat } from "../src/engine/audiostory/audio.js";
import { audioStoryOf, problemsOf as audioProblems, progressOf as audioProgress, clock as audioClock, wordsIn as audioWords, MAX_STORY_SECONDS } from "../src/engine/audiostory/storymodel.js";
import { AudioStorySheet, AudioStoryView, STEPS as AUDIO_STEPS } from "../src/engine/audiostory/story.jsx";
import { suggest as suggestPairs, join as joinPairs, split as splitPairs, storyFor, parseWant, wantKey } from "../src/engine/audiostory/pairs.js";
import VisualStoryPortal, { PortalBar, partOf, PARTS as PORTAL_PARTS } from "../src/engine/visualstory/portal.jsx";
import { tally as reviewTally } from "../src/engine/visualstory/reviews.jsx";
import { stageAt as storyStageAt, RELEASES_AT } from "../src/engine/visualstory/model.js";
import { windowStage as audioWindowStage, assignAll as audioAssignAll, assignOne as audioAssignOne, chaptersOf as audioChapters, chapterOf, chapterWord, chapterSpan, rangesOf as audioRanges, joinRanges as audioJoin, heardSeconds, tally as audioTally, NEED_ASSIGNED as AUDIO_NEED } from "../src/engine/audiostory/reviewmodel.js";
import { doorWords as audioDoorWords } from "../src/engine/audiostory/listendoor.jsx";
import { JOBS, CATEGORIES, HORRIBLE, findJob, horribleFor } from "../src/engine/worktopia/jobs.js";
import { F as WF } from "../src/engine/worktopia/terminal.js";
import { Group as AnswersGroup } from "../src/engine/WorktopiaAnswersPage.jsx";
import { makeCode, looksLikeEmail } from "../api/logins.js";
import ClassApp, { OnScreenNow } from "../src/engine/ClassApp.jsx";
import BoardPage from "../src/engine/BoardPage.jsx";
import GamePage, { RunGamePage } from "../src/engine/GamePage.jsx";
import { GameAdmin, StudentAnswerView, TriviaPlayer, TriviaPresenter, Accolades, ReboundPanel } from "../src/engine/GameSystem.jsx";
import { DayPlanSummary, DayPlanDetail, rowsOf, countRows } from "../src/engine/DayPlanCard.jsx";
import { FREEFORM } from "../src/engine/dayplan.js";
import { weekdayOf } from "../src/engine/schedule.js";
import { sittingsOf, minutesLeft, sittingLength } from "../src/engine/meets.js";
import { THEMES, THEME, THEME_LABELS, themeCSS, varsOf, fontHref, hasNight, CARD_CSS } from "../src/engine/themes.js";
import { ThemePicker, DayNightPicker } from "../src/engine/ThemeShell.jsx";
import { Tubey, TubeySays, ThemeTopper, ThemeSponsor, ThemeLegal, ThemeBadge, TubeyPeek, ThemeStickers,
  StoryBar, ThemeIdentity, ThemeCamera, ClassLeader, Avatar, StatusMark, cardStyle, CHROME_CSS,
  MARQUEE_SECONDS_PER_ITEM, marqueeSeconds } from "../src/engine/ThemeChrome.jsx";
import { ALL_FACTS, factsFor, shuffledFacts } from "../src/engine/crashing-facts.js";
import { saveWeek, openWeek, answerWeek, scoreWeek, scoresFor, perfectRuns, pointsOf, mergeAnswers } from "../src/engine/game.js";
import { idOf, slugOf, withIds, lastNameOf, shownName, nameShown } from "../src/engine/roster.js";
import comm999 from "../src/config/comm999.js";
import RepoPage, { Row as RepoRow, Detail as RepoDetail, Place as RepoPlace,
  TypeSheet as RepoType, Views as RepoViews, Bulk as RepoBulk, Health as RepoHealth,
  Steps as RepoSteps, Sticker as RepoSticker, Term as RepoTerm, DayAdd as RepoDayAdd,
  Toggle as RepoToggle } from "../src/engine/RepoPage.jsx";
import { FLAGS, healthCounts, carries, allClear } from "../src/engine/health.js";
import { remember, undoPatches, pushEntry, sayEntry, LIMIT } from "../src/engine/undo.js";
import { Seeds as RepoSeeds, Room as RepoRoom, BlockTypes as RepoTypes } from "../src/engine/RepoMore.jsx";
import { termOf, termCounts, nearestDay } from "../src/engine/term.js";
import QuestionPicker from "../src/engine/QuestionPicker.jsx";
import PickMark, { PICK_LABEL } from "../src/engine/Pick.jsx";
import { bankOf, questionOf, parseOptions, parseAnswer, searchBank, isReady, asChoice, asFree }
  from "../src/engine/qbank.js";
import { readTypes, readAdded, addType, renameType, resetName, dropType, idForLabel, orphanTypes }
  from "../src/engine/types.js";
import { registerTypes, typeOf, allTypes } from "../src/engine/blocks.js";
import { colorOfType, writeTypeColor } from "../src/engine/colors.js";
import { readFilters, filterQuery, isStep, viewWords, readViews, saveView, dropView, viewFor, BLANK }
  from "../src/engine/views.js";
import { tagPatches, typePatches, sharePatches, wouldShare, tagsAcross } from "../src/engine/bulk.js";
import { parseSeeds, seedPatch, newSeeds } from "../src/engine/seeds.js";
import { roomItems, roomCounts, blockFromRoom, stampOf } from "../src/engine/room.js";
import { SEEDS } from "../src/config/seed-library.js";
import RepoIdeas, { Idea } from "../src/engine/RepoIdeas.jsx";
import { Duplicates, LooseEnds, Tags, Links } from "../src/engine/RepoTidy.jsx";
import { tagIndex, lookalikes, retagPatches, normTag } from "../src/engine/tags.js";
import { linkables, verdict, linkPatches } from "../src/engine/links.js";
import { findDuplicates, findLooseEnds, applyMerge } from "../src/engine/tidy.js";
import PlanPage from "../src/PlanPage.jsx";
import RetreatPage from "../src/RetreatPage.jsx";
import InstructorLinks from "../src/InstructorLinks.jsx";
import { ENGINE_LIST } from "../src/config/registry.js";
import { warmClassData, saveMerged, mergeClass, mergeList, pushUpdate, takeServer, inFlight, loadClass, saveAgainstServer, classKeys, mergedView, asPlanWriter, PLAN_KEYS } from "../src/engine/store.js";
import { withPhotos, saveProfile, PHOTO_MARK } from "../src/engine/photos.js";
import { profileComplete } from "../src/engine/profileTask.js";
import { setAway, mergeAway, isAway, awayBySitting } from "../src/engine/attendance.js";
import GradeView from "../src/engine/GradeView.jsx";
import GradeDeck from "../src/engine/GradeDeck.jsx";
import DueDeck, { dueSoon, dismissDue, deadlineOf } from "../src/engine/DueCard.jsx";
import { NextClassHero, nextClassFacts, timeText, PinnedLinks, RequestForm, InstructorProfile } from "../src/engine/HomeCards.jsx";
import { instructorOf } from "../src/instructors.js";
import TopNav, { NAV_CLASS, activeFor } from "../src/engine/TopNav.jsx";
import HornApp from "../src/engine/HornApp.jsx";
import HornBoard from "../src/engine/HornBoard.jsx";
import WelcomeDeck, { needsWelcome, markWelcomed } from "../src/engine/WelcomeDeck.jsx";
import { assignmentsOf } from "../src/engine/profileTask.js";
import { QuestionsSummary, QuestionsDetail, onThePage, archivedOf, askedBy, sortQuestions, isAnswered, QuestionEntry } from "../src/engine/QuestionsCard.jsx";
import { sectionsOf as sittingLabels, hasSections, studentsIn, sectionFor, realStudents, isTestStudent, sectionNow } from "../src/engine/sections.js";
import { classmatesOf, RosterDetail } from "../src/engine/RosterCard.jsx";
import { pageOf } from "../src/engine/ClassMenu.jsx";
import NoticeCard, { NoticeWriter } from "../src/engine/NoticeCard.jsx";
import { noticeFor, noticeLive, setNotice, markNoticeRead } from "../src/engine/notice.js";
import { rosterOf } from "../src/engine/roster.js";
import { comingUp, turnedIn } from "../src/engine/AssignmentsCard.jsx";
import { YouDetail, MessagesDetail, MessagesSummary } from "../src/engine/YouCard.jsx";
import comm118Cfg from "../src/config/comm118.js";
import { AssignmentCards, AssignmentPage, statusOf, inDueOrder, feedOf } from "../src/engine/AssignmentCards.jsx";
import { appsFor } from "../src/engine/apps.js";
import InstructorBar from "../src/engine/InstructorBar.jsx";
import comm3Cfg from "../src/config/comm3.js";
import { bucketsFor, placeCard, writeCard, releasePatch, hidePatch, changedSinceRelease, releaseCounts, unseenGrades, markSeen, letterOf, BUCKETS, toHtml, htmlToText } from "../src/engine/grades.js";
import GradeParade from "../src/engine/GradeParade.jsx";
import { computeGrade, dueText, AssignmentsSummary, waitingOn, waitingCount, appreciatePatch, deletePatch } from "../src/engine/AssignmentsCard.jsx";
import { sectionsOf, takeGroup, placeGroup, parseRange, sumRanges, rangeLabel, placeSection, splitSection, templateOf, applyTemplate, slotOrder, orderSlots } from "../src/engine/dayplan.js";
import { dayTitles, daySlug, dayFromSlug } from "../src/engine/days.js";
import { normSlot as normSlotT } from "../src/engine/dayplan.js";
import Drawer, { SHELVES, shelfOf } from "../src/engine/Drawer.jsx";
import Slide, { slideOf } from "../src/engine/Slide.jsx";
import RoomSlide from "../src/engine/RoomSlide.jsx";
import { castFor } from "../src/engine/gameCast.js";
import GamesPage from "../src/engine/GamesPage.jsx";
import DayDoc, { docMarkdown } from "../src/engine/DayDoc.jsx";
import { ScheduleDetail, studentItems, dateInWeek, dayAnchor } from "../src/engine/ScheduleCard.jsx";
import TermOutline from "../src/engine/TermOutline.jsx";
import { SHARED_KEY, stampScheduled, onClassDay } from "../src/engine/blocks.js";
import { classIcon, iconWord, iconUrl } from "../src/engine/favicon.js";
import { DEFAULT_REPO_FONTS } from "../src/engine/fonts.js";

// Warm every class's store BEFORE anything renders, so <Dashboard/> gets past
// its loading gate and the body actually runs. Until now it did not: the whole
// component above the panels — layout, rails, counts, every derived value —
// was untested, and that is exactly where the crashes have come from.
//
// Two shapes per class, because an empty day and a full one take different
// paths through almost every one of those derived values.
const stocked = { day: [], week: [], any: [] };
// The ported classes keep their weeks in the store rather than in config, so
// a config-only warm gives them no schedule and the dashboard correctly shows
// "no sessions" — correct, and useless as a test. Every class gets a schedule
// here, its own where it has one.
const weeksOf = (cfg) => (cfg.scheduleWeeks?.length ? cfg.scheduleWeeks
  : [{ id: "w1", topic: "A week", dates: ["Sep 1", "Sep 3"], text: "", plan: "", slides: "", items: [] }]);
const dayOf = (cfg) => weeksOf(cfg)[0].dates[0];
// Every student in a fixture has already been welcomed. The deck comes before
// the site on a first visit by design, so without this every class-page check
// would be reading the welcome cards. One test below goes the other way and
// asks for a student who has not seen them.
const welcomed = (cfg) => Object.fromEntries((cfg.students || []).map(st => [st.name, 1]));

const warmShapes = (cfg, full) => ({
  welcomeSeen: welcomed(cfg),
  courseTitle: cfg.desc || "",
  schedule: weeksOf(cfg),
  library: cfg.library || [],
  assignments: cfg.assignments || [],
  students: cfg.students || [],
  stocked,
  blocks: full ? { wb1: { id: "wb1", type: "link", title: "A block", body: "b", url: "https://example.com",
    headline: "A headline.", children: [], tags: ["t"], concept: "c", source: "", refId: "",
    created: "2026-08-01", scheduled: [dayOf(cfg)] } } : {},
  dayPlans: full ? { [dayOf(cfg)]: {
    sequenceId: "motivated", notes: "a day note", slides: "https://docs.google.com/x", slidesClaim: "The deck.",
    done: [], boards: {},
    slots: { opener: { title: "Open", items: [
      { id: "i1", text: "A note", claim: "A claim.", links: [{ id: "l1", label: "Read", url: "https://example.com" }] },
      { id: "i2", blockId: "wb1" },
    ] } },
    blocks: [{ id: "b1", title: "A block", body: "body", links: [] }],
  } } : {},
  scratch: full ? { [dayOf(cfg)]: "scratch" } : {},
});

const cases = [];
for (const cfg of ENGINE_LIST) {
  warmClassData(SHARED_KEY, { blocks: {} });
  warmClassData(cfg.storageKey, warmShapes(cfg, false));
  cases.push([cfg.code + " dashboard, empty day", <Dashboard config={cfg} />, "dash-stage"]);
  cases.push([cfg.code + " room screen", <ClassroomView config={cfg} />]);
  cases.push([cfg.code + " class site", <ClassApp config={cfg} />]);
  cases.push([cfg.code + " class site, on a phone", atWidth(PHONE, () => <ClassApp config={cfg} />)]);
  cases.push([cfg.code + " questions, student", <QuestionsDetail config={cfg} role="student" asStudent="Ada Lovelace" />]);
  cases.push([cfg.code + " questions, mine", <QuestionsDetail config={cfg} role="instructor" />]);
  cases.push([cfg.code + " questions tile", <QuestionsSummary config={cfg} role="instructor" />]);
}
// and again with a day that has things on it
for (const cfg of ENGINE_LIST) {
  warmClassData(cfg.storageKey, warmShapes(cfg, true));
  cases.push([cfg.code + " dashboard, full day", <Dashboard config={cfg} />, "dash-stage"]);
}
// Rendering <Dashboard/> alone only reaches its loading screen, because the
// store load happens in an effect and effects do not run here. The panels are
// where the work is, so they get rendered with props directly — an empty day
// and a populated one, since today's crash only appeared on one of those.
const noop = () => {};
let failedEarly = 0;

// Render at a given viewport width.
//
// The globals set innerWidth to 1440 and never moved it, so every test in this
// file has only ever rendered the desktop layout. The class site has two: a
// desktop grid and a phone column, with their own headers and their own bottom
// bar. The phone one is what students actually use, and nothing rendered it
// until now. That is how the phone header kept four theme buttons, a badge and
// a role toggle for a day after the desktop header was tidied.
// A worksheet's submits count on the assignment that links to it, without
// touching what the class saved, and a hand entry stays as it is.
{
  const cfg = { id: "comm118", students: [] };
  const data = {
    students: [{ name: "Ann A", email: "ann@x.edu" }, { name: "Ben B", email: "ben@x.edu" }, { name: "Cy C", email: "cy@x.edu" }],
    assignments: [{ id: "wc1", instructionsUrl: "https://classes.andrewishak.com/comm118/worksheets/stakeholder-map" }, { id: "wc2" }],
    assignmentLog: { wc1: { "Ben B": [{ id: "h1", ts: 5, type: "submission", link: "x" }], "Cy C": [{ id: "h2", ts: 6, type: "submission", link: "https://classes.andrewishak.com/comm118/worksheets/stakeholder-map" }] } },
  };
  const before = JSON.stringify(data);
  const out = withWorksheetSubmits(data, cfg, { "stakeholder-map": [
    { viewer_id: "ann@x.edu", submitted_at: "2026-09-28T00:00:00Z" }, { viewer_id: "ben@x.edu", submitted_at: "2026-09-28T00:00:00Z" }, { viewer_id: "cy@x.edu", submitted_at: "2026-09-28T00:00:00Z" },
    { viewer_id: "nobody@x.edu", submitted_at: "2026-09-28T00:00:00Z" }] });
  const ws = (n) => (out.assignmentLog.wc1[n] || []).filter(e => e.type === "submission");
  if (ws("Ann A").length !== 1 || ws("Ann A")[0].worksheet !== "stakeholder-map") { console.error("  FAIL  worksheet submits: Ann's submit is not on Weekly Challenge 1"); failedEarly++; }
  if (ws("Ben B").length !== 1 || ws("Ben B")[0].id !== "h1") { console.error("  FAIL  worksheet submits: a hand entry was doubled or replaced"); failedEarly++; }
  if (out.assignmentLog.wc2) { console.error("  FAIL  worksheet submits: a submit landed where there was none"); failedEarly++; }
  if (!/stakeholder-map\?s=ann-a$/.test(ws("Ann A")[0]?.link || "")) { console.error("  FAIL  worksheet submits: Ann's submit does not open her own sheet"); failedEarly++; }
  if (ws("Cy C").length !== 1 || ws("Cy C")[0].id !== "h2" || !/\?s=cy-c$/.test(ws("Cy C")[0].link)) { console.error("  FAIL  worksheet submits: a hand entry on the worksheet does not open that student's sheet"); failedEarly++; }
  if (JSON.stringify(data) !== before) { console.error("  FAIL  worksheet submits: the stored class was changed"); failedEarly++; }
  // Unread sheets mark the class and change nothing else, so a worksheet
  // challenge is not called missed before its hand-ins are read.
  { const u = withWorksheetSubmits(data, cfg, null); if (!u.worksheetsUnread || u.assignmentLog !== data.assignmentLog || data.worksheetsUnread) { console.error("  FAIL  worksheet submits: no sheets should mark the class unread and change nothing else"); failedEarly++; } }
}

// Submission pages: which assignments get one, their keys, and a submitted
// page counting on the assignment. Andrew, 2026-10-25: "just build it for
// assignments from after next week."
{
  const cfg = { id: "comm999", path: "/comm999", quarter: "Fall 2026", students: [{ name: "Ann A", email: "ann@x.edu" }], assignments: [] };
  const late = { id: "wc4", title: "Weekly Challenge 4", due: "Nov 20", dueTime: "11:59 PM" };
  const early = { id: "wc3", title: "Weekly Challenge 3", due: "Nov 1", dueTime: "11:59 PM" };
  const ws = { id: "wc2", title: "Worktopia", due: "Dec 1", instructionsUrl: "/comm999/worksheets/worktopia" };
  if (!sp.hasPage(late, cfg)) { console.error("  FAIL  submission pages: a challenge due after the cutover has no page"); failedEarly++; }
  if (sp.hasPage(early, cfg)) { console.error("  FAIL  submission pages: a challenge due before the cutover got a page"); failedEarly++; }
  if (sp.hasPage(ws, cfg)) { console.error("  FAIL  submission pages: a challenge with its own worksheet got a page"); failedEarly++; }
  if (!sp.hasPage({ ...early, page: { intro: "" } }, cfg) || sp.hasPage({ ...late, page: false }, cfg)) { console.error("  FAIL  submission pages: an explicit page is not honoured"); failedEarly++; }
  if (sp.sheetKeyOf(cfg, late) !== "asg-fall26-wc4") { console.error("  FAIL  submission pages: the key is " + sp.sheetKeyOf(cfg, late)); failedEarly++; }
  const page = sp.pageOf(late);
  if (page.questions.length !== 4 || page.questions[0].field !== "link") { console.error("  FAIL  submission pages: the defaults are not the usual four"); failedEarly++; }
  const named = sp.withFields([{ ask: "What surprised you?", kind: "text" }, { ask: "Surprised again?", kind: "text" }, { ask: "Your headline", kind: "line" }]);
  if (!named.every(q => /^[a-z]+$/.test(q.field)) || new Set(named.map(q => q.field)).size !== 3) { console.error("  FAIL  submission pages: fields are not unique letters: " + named.map(q => q.field).join(",")); failedEarly++; }
  if (sp.missingOf(page, { headline: "x" }).length !== 1 || sp.missingOf(page, { link: "https://a.b" }).length) { console.error("  FAIL  submission pages: only the link is required"); failedEarly++; }
  const data = { assignments: [late, early], assignmentLog: {} };
  const out = withWorksheetSubmits(data, cfg, { "asg-fall26-wc4": [{ viewer_id: "ann@x.edu", submitted_at: "2026-11-19T00:00:00Z" }] });
  const sub = (out.assignmentLog.wc4?.["Ann A"] || []).filter(e => e.type === "submission");
  if (sub.length !== 1 || sub[0].link !== "/comm999/worksheets/asg-fall26-wc4?s=ann-a") { console.error("  FAIL  submission pages: a submitted page does not count on the challenge: " + JSON.stringify(sub)); failedEarly++; }
  const html = renderToString(<SubmissionSheet asg={late} page={page} store={memoryStore()} viewer={{ id: "ann@x.edu", name: "Ann A" }} />);
  if (!html.includes("Loading")) { console.error("  FAIL  submission pages: the sheet does not say Loading before the store answers"); failedEarly++; }
  cases.push(["submission page editor", <PageEditor config={{ ...cfg, accent: "#9f1239" }} asg={late} value={undefined} onChange={() => {}} />, "A link to your work"]);
}

// The final project's pre-production and the final both link to the builder.
// A submitted pre-production is filed under "final-pre" and turns in that
// challenge alone. Andrew, 2026-12-03: "once completed, remove from their
// task list."
{
  const pre = { id: "final-pre", title: "Final pre-production document", due: "Dec 3", dueTime: "11:59 PM", instructionsUrl: "/comm999/worksheets/final-project" };
  const fin = { id: "final", title: "Final project", due: "Dec 10", dueTime: "12:00 PM", instructionsUrl: "/comm999/worksheets/final-project" };
  const cfg = { id: "comm999", term: "Fall 26", students: [{ name: "Ann A", email: "ann@x.edu" }, { name: "Bo B", email: "bo@x.edu" }], assignments: [pre, fin] };
  const out = withWorksheetSubmits({ assignments: [pre, fin], assignmentLog: {} }, cfg, { "final-pre": [{ viewer_id: "ann@x.edu", submitted_at: "2026-12-03T18:00:00Z" }], "final-project": [] });
  const subs = (id, n) => (out.assignmentLog?.[id]?.[n] || []).filter(e => e.type === "submission");
  if (subs("final-pre", "Ann A").length !== 1 || subs("final-pre", "Ann A")[0].link !== "/comm999/worksheets/final-project?s=ann-a") { console.error("  FAIL  final pre-production: a submit does not turn in the challenge: " + JSON.stringify(subs("final-pre", "Ann A"))); failedEarly++; }
  if (subs("final", "Ann A").length || subs("final-pre", "Bo B").length) { console.error("  FAIL  final pre-production: a submit turned in the final, or a student who did not submit"); failedEarly++; }
}

// The button that writes TA feedback saves nothing that fails its tests: a
// quote that is not the team's words, a thing to work on that is not one of
// his stock lines, or the planning line for a team that has not been late.
{
  const ta = await import("../src/engine/exhibit/taread.js");
  const p = ta.projectOf({ id: "aaaaaaaaaa", way: "film", handed: 1, headline: "A headline", summary: "Rents rose and wages did not.", q_problem: "Rents rose faster than wages.", q_who: "My landlord, on Friday, because she sets the rent.", part: "I have lived in four of these buildings.", pages: [{ name: "Start here", plan: "" }] }, "comm3");
  const good = { checks: Object.fromEntries(ta.checksFor("comm3", p).map(c => [c.k, { ok: true, quote: c.k === "problem" ? "Rents rose faster than wages." : "", why: "" }])), sources: "none", sourcesWhy: "None named.", top: "A clear plan.", topFrom: ["Rents rose"],
    work: [ta.STOCK.sources, ta.STOCK.complex + " So far you have tenants and a landlord. Something to think about.", ta.STOCK.more + " So far you have your landlord."], workFrom: [[], [], ["My landlord, on Friday"]], hl: ["wages did not"], mine: { good: "Fine.", flags: [], from: [] } };
  const say = (m) => { console.error("  FAIL  TA feedback button: " + m); failedEarly++; };
  if (ta.checksFor("comm3", p).some(c => c.k === "pages")) say("a film is checked on its pages");
  if (ta.problemsOf("comm3", p, good).length) say("a sound read does not pass: " + ta.problemsOf("comm3", p, good).join(" | "));
  if (!ta.problemsOf("comm3", p, { ...good, checks: { ...good.checks, problem: { ok: true, quote: "Rents rose much faster than wages." } } }).length) say("a quote that is not their words passes");
  if (!ta.problemsOf("comm3", p, { ...good, work: [good.work[0], good.work[1], "Interviews: Add a tenant organizer."] }).length) say("a thing to work on that is not a stock line passes");
  if (!ta.problemsOf("comm3", p, { ...good, work: [good.work[0], good.work[1], ta.STOCK.plan] }).length) say("the planning line passes for a team that has not been late");
  if (ta.problemsOf("comm3", p, { ...good, work: [good.work[0], good.work[1], ta.STOCK.plan] }, { late: "Ann was late on A (1 day), B (2 days)." }).length) say("the planning line fails for a team that has been late");
  if (!ta.problemsOf("comm3", p, { ...good, hl: ["wages didn't"] }).length) say("a marked phrase that is not in the summary passes");
  // His words, 2026-12-04: never "real", no clause closing on "it", nothing that says what is missing.
  if (!ta.problemsOf("comm3", p, { ...good, top: "You have real insight into rent." }).length) say("the word real passes in what a team reads");
  if (!ta.problemsOf("comm3", p, { ...good, top: "The rent example grounds it." }).length) say("a line that closes on it passes");
  if (!ta.problemsOf("comm3", p, { ...good, work: [ta.STOCK.sources + " None are named yet.", good.work[1], good.work[2]] }).length) say("a line that says what is missing passes");
  if (ta.problemsOf("comm3", p, { ...good, work: [ta.STOCK.sources + " So far you cite the census. This is good, and let's add many more.", good.work[1], good.work[2]] }).length) say("his encouraging sources line does not pass");
  if (ta.tidyRead("comm3", p, { ...good, extra: 1 }).extra) say("a key nobody asked for is saved");
  const rows = ta.lateRows({ assignments: [{ id: "a1", title: "One", due: "Oct 5", dueTime: "11:59 PM" }, { id: "a2", title: "Two", due: "Nov 9", dueTime: "11:59 PM" }] }, { assignmentLog: { a1: { "Ann A": [{ type: "submission", ts: Date.parse("2026-10-06T07:30:00Z") }] }, a2: { "Ann A": [{ type: "submission", ts: Date.parse("2026-11-10T07:30:00Z") }] } } }, {}, { name: "Ann A", email: "ann@x.edu" });
  if (rows.length !== 1 || rows[0].title !== "One") say("lateness is not worked out in Pacific time, daylight and standard: " + JSON.stringify(rows));
}

// Worktopia's Index: a thousand jobs, forty a category, none twice, and the
// horrible ones none twice either. Andrew, 2026-10-01: "yes 1000."
{
  const titles = JOBS.map(j => j.title.toLowerCase());
  if (JOBS.length !== 1000) { console.error("  FAIL  worktopia: the Index holds " + JOBS.length + " jobs, not 1000"); failedEarly++; }
  if (new Set(titles).size !== titles.length) { console.error("  FAIL  worktopia: a job is in the Index twice"); failedEarly++; }
  CATEGORIES.forEach(([c, t]) => { if (t.length !== 40) { console.error("  FAIL  worktopia: " + c + " has " + t.length + " jobs, not 40"); failedEarly++; } });
  if (new Set(HORRIBLE.map(s => s.toLowerCase())).size !== HORRIBLE.length) { console.error("  FAIL  worktopia: a horrible job is listed twice"); failedEarly++; }
  if (!findJob("sideline reporter") || findJob("sideline reporter").title !== "Sideline reporter") { console.error("  FAIL  worktopia: the Index cannot find a sideline reporter"); failedEarly++; }
  if (!findJob("highlight editor")) { console.error("  FAIL  worktopia: the Index cannot find a highlight editor by its singular"); failedEarly++; }
  if (findJob("astronaut")) { console.error("  FAIL  worktopia: the Index found an astronaut"); failedEarly++; }
  if (horribleFor(7, 0) === horribleFor(7, 1)) { console.error("  FAIL  worktopia: the second horrible job repeats the first"); failedEarly++; }
  // Every field Worktopia writes must pass the database's check on
  // worksheet_answers.field (migration 001): letters, an optional :part of
  // letters. accept:0 failed it on 2026-10-01 and the terminal waited on the
  // save for ever. Andrew: "i pressed yes i accept the job and now that's it."
  const FIELD = /^[a-z]+(:[a-z]+(>[a-z]+)?)?$/;
  const fields = Object.entries(WF).filter(([k]) => k !== "accept").flatMap(([, f]) => typeof f === "function" ? [0, 1, 2].map(i => f(i)) : [f]).concat(Array.from({ length: HORRIBLE.length }, (_, r) => WF.accept(r)));
  fields.forEach(f => { if (!FIELD.test(f)) { console.error("  FAIL  worktopia: the field " + f + " would be refused by the database"); failedEarly++; } });
  if (new Set(fields).size !== fields.length) { console.error("  FAIL  worktopia: two answers share a field name"); failedEarly++; }
}

const PHONE = 390, LAPTOP = 1440;
function atWidth(px, fn) {
  const was = globalThis.innerWidth;
  globalThis.innerWidth = px;
  try { return fn(); } finally { globalThis.innerWidth = was; }
}
const seq = { id: "s", name: "Test", slots: [{ slot: "opener" }, { slot: "problem" }] };
const emptyPlan = { sequenceId: "s", slots: {}, blocks: [] };
const fullPlan = {
  sequenceId: "s", slides: "https://docs.google.com/x", slidesClaim: "The deck.",
  notes: "a day note",
  slots: { opener: { title: "Open", items: [{ id: "i1", text: "A note", claim: "A claim.", links: [{ id: "l1", label: "Read", url: "https://example.com" }] }] } },
  blocks: [{ id: "b1", title: "A block", body: "body", links: [] }],
};
const seeds = [{ id: "sd1", title: "A seed", concept: "x", body: "b", slots: ["opener"] }];
const loose = [{ id: "x1", type: "reading", title: "Unplanned reading", url: "https://example.com", loose: false }];

for (const [tag, plan] of [["empty day", emptyPlan], ["full day", fullPlan]]) {
  const cfg = ENGINE_LIST[0];
  cases.push(["Class Flow, " + tag, <FlowPanel plan={plan} seq={seq} seeds={seeds}
    castNow={noop} dismiss={noop} liveLabel={null} accent={cfg.accent} onClaim={noop}
    features={["Headlines"]} onFeature={noop} planHref="/x" onSlidesClaim={noop} onBlockClaim={noop}
    where="COMM 1 · Sep 1" loose={loose} onAddScheduled={noop} onAddItem={noop} onRemoveItem={noop}
    onMoveItem={noop} onSetSequence={noop} onSetSlotTitle={noop} sequences={[seq]} />]);
  cases.push(["To-Do, " + tag, <TodoPanel plan={plan} seq={seq} features={[]} boards={{}}
    assignments={cfg.assignments || []} shelves={{ day: [], week: [], any: [] }}
    students={cfg.students || []} data={{}} accent={cfg.accent} where="COMM 1 · Sep 1" loose={loose} />]);
  cases.push(["Now, " + tag, <NowPanel config={cfg} plan={plan} seq={seq} engagedAt={Date.now()} onEngaged={noop} onSlot={noop} />]);
  cases.push(["Notes, " + tag, <ScratchPanel value="" onSave={noop} dayNote={plan.notes}
    weekPlan="wp" weekText="wt" planHref="/x" schedHref="/y" accent={cfg.accent} day="Sep 1" />]);
}
const cfg0 = ENGINE_LIST[0];
cases.push(["Attendance", <AttendancePanel students={cfg0.students || []} marks={{}} onMark={noop} onReset={noop} />]);
cases.push(["Questions", <QuestionsPanel items={[{ id: "q", text: "why", who: "A", anon: false, at: Date.now(), state: "open" }]} setState={noop} archiveOpen={noop} castNow={noop} accent={cfg0.accent} />]);
cases.push(["Before & After", <BoardsPanel boards={{}} proposals={{ pre: { title: "t", ideas: ["a"] }, post: { title: "t", ideas: ["b"] } }} onSave={noop} castNow={noop} dismiss={noop} liveCast={null} accent={cfg0.accent} />]);
// A day with no proposals at all, which crashed the editor once the boards
// moved into the flow and started rendering on every day.
cases.push(["Before & After, no proposals", <BoardsPanel boards={{}} proposals={{}} onSave={noop}
  castNow={noop} dismiss={noop} liveCast={null} accent={cfg0.accent} />]);
cases.push(["Stocked", <StockedPanel shelves={{ day: [{ id: "s1", kind: "Link", title: "t", url: "https://e.com" }], week: [], any: [] }} onAdd={noop} onRemove={noop} onClaim={noop} castNow={noop} dismiss={noop} liveLabel={null} accent={cfg0.accent} />]);
// With a path, so the Grade link on each row renders; a wrong name in that
// link only ever throws once the link is drawn.
cases.push(["Assignments", <AssignmentsPanel assignments={cfg0.assignments?.length ? cfg0.assignments : [{ id: "x", title: "An assignment", due: "Sep 3", weight: 10 }]} castNow={noop} dismiss={noop} liveLabel={null} path={cfg0.path} />, "/grade?a="]);
// The rail panels, with a reading that has a long title and a URL — the shape
// that was rendering one word per line.
const longRead = [{ id: "r1", type: "reading", url: "https://www.nytimes.com/athletic/1/x/",
  title: "Cardinals-Cubs: Michael Busch Nearly Hits for the Cycle", claim: "" }];
cases.push(["Readings, long title", <Readings items={longRead} accent={cfg0.accent} castNow={noop}
  dismiss={noop} liveLabel={null} onAdd={noop} onRemove={noop} onClaim={noop} blocks={[]}
  onPickBlock={noop} onNote={noop} inFlow={new Set()} onDropIn={noop} blockOf={() => null} />, "read-src"]);
// A reading pointing at a block Andrew picked out wears the drawing, here and
// on the class site, because a recommendation nobody receives is not one.
cases.push(["Readings, a Drew's Pick", <Readings items={longRead} accent={cfg0.accent} castNow={noop}
  dismiss={noop} liveLabel={null} onAdd={noop} onRemove={noop} onClaim={noop} blocks={[]}
  onPickBlock={noop} onNote={noop} inFlow={new Set()} onDropIn={noop}
  blockOf={() => ({ id: "r1", pick: true })} />, "chef.png"]);
cases.push(["Readings, empty", <Readings items={[]} accent={cfg0.accent} castNow={noop}
  dismiss={noop} liveLabel={null} onAdd={noop} onRemove={noop} onClaim={noop} blocks={[]}
  onPickBlock={noop} onNote={noop} inFlow={new Set()} onDropIn={noop} blockOf={() => null} />]);
cases.push(["Readings, with my note", <Readings accent={cfg0.accent} castNow={noop} dismiss={noop}
  liveLabel={null} onAdd={noop} onRemove={noop} onClaim={noop} onNote={noop} blocks={[]}
  onPickBlock={noop} blockOf={() => null}
  items={[{ ...longRead[0], note: "Good on the money side. Pairs with week 4." }]} />, "read-card"]);
cases.push(["Ideas", <IdeasPanel blocks={[{ id: "b", type: "activity", title: "An idea", body: "How it runs",
  tags: ["teaching move"], children: [] }]} accent={cfg0.accent} sections={[]} days={[]} today="Sep 1"
  onPick={noop} onAdd={noop} onEdit={noop} onRemove={noop} onDuplicate={noop} />]);
// A seed is a story I can tell on any day and a move is something the room
// does on any day, so both live in the one panel and the chips say which.
cases.push(["Ideas, with seeds in it", <IdeasPanel blocks={[
  { id: "b", type: "activity", title: "Think, pair, share", body: "How it runs", tags: ["teaching move"], children: [] },
  { id: "s", type: "story", title: "Ira Glass and the gap", body: "The turn", tags: ["seed", "the gap"], children: [] },
  { id: "x", type: "link", title: "Not in the panel", tags: ["betting"], children: [] },
]} accent={cfg0.accent} sections={[]} days={[]} today="Sep 1"
  onPick={noop} onAdd={noop} onEdit={noop} onRemove={noop} onDuplicate={noop} />, "Seeds 1"]);
// Every sheet that opens over the screen. None of them was rendered here, and
// that is exactly how ColorsSheet shipped using an accent prop it never took:
// the build was green and the button threw the moment it was pressed.
cases.push(["Look sheet", <ColorsSheet colors={{}} fonts={{}} bold={false} accent={cfg0.accent}
  onPick={noop} onFont={noop} onBold={noop} onReset={noop} onClose={noop} />, "Column headings"]);
cases.push(["Look sheet, with choices", <ColorsSheet colors={{ readings: "purple-deep" }}
  fonts={{ cols: "fraunces", sections: "grotesk", rows: "georgia" }} bold accent={cfg0.accent}
  onPick={noop} onFont={noop} onBold={noop} onReset={noop} onClose={noop} />, "Fraunces"]);
cases.push(["Note sheet", <NoteSheet sections={[["opener", "The hook"]]} accent={cfg0.accent}
  sources={[{ from: "This day", body: "a note", onSave: noop }, { from: "The week", body: "", onSave: noop }]}
  onAdd={noop} onClose={noop} />, "A new item"]);
cases.push(["Shortcut sheet", <ShortcutSheet onClose={noop} />]);
cases.push(["Command bar", <CommandBar targets={[{ key: "k", group: "g", title: "t", run: noop }]} accent={cfg0.accent} onClose={noop} />]);

// The box at the top of the class page, one case per thing that can be on the
// projector, because each one produces a different door.
{
  const c0 = ENGINE_LIST[0];
  const NOW = [
    ["a discussion prompt", { type: "board", boardLabel: "Enter", idea: "What would you read more about?" }, null],
    ["an article", { type: "reading", title: "A reading", openUrl: "https://example.com", tag: "Reading" }, null],
    ["an assignment", { type: "reveal", title: "Media Diary", due: "Due Oct 9" }, null],
    ["a game", { type: "feature", title: "Team Trivia", body: "Teams and buzzers." }, null],
    ["a quote", { type: "quote", tag: "The hook", title: "Rights fees are up." }, null],
  ];
  for (const [what, cast] of NOW) {
    cases.push(["On the screen now, " + what,
      <OnScreenNow config={c0} live={cast ? { cast, at: 1 } : null} />, "On the screen now"]);
  }
}
// The one mark, at the two sizes it is drawn at: small on a row, and big
// enough to read from the back of a room.
cases.push(["Drew's Pick, on a row", <PickMark size={20} />, "chef.png"]);
// The words beside the drawing, so a student knows what the drawing means.
// Matched on the escaped form, because an apostrophe reaches the page as
// &#x27; and a case that never matches is a case that proves nothing.
cases.push(["Drew's Pick, on the wall", <PickMark size={80} label />, PICK_LABEL.replace("'", "&#x27;")]);
// ─── the Day Plan card, mirroring the dashboard ───
// The card used to understand seeds and typed snippets and nothing else, so a
// block placed from the repository drew an empty card. It reads the same
// sections the dashboard draws now, with whatever a row points at resolved.
{
  const cfgD = ENGINE_LIST[0];
  const dayDate = weeksOf(cfgD)[0].dates[0];
  const mirrorData = {
    schedule: weeksOf(cfgD),
    blocks: { mb1: { id: "mb1", type: "link", title: "Why We Bet", headline: "The house always knows.",
      url: "https://example.com/bet", pick: true } },
    dayPlans: { [dayDate]: { sequenceId: FREEFORM, done: ["i2"], notes: "Open on the headline.",
      slots: { "sec-1": { title: "The hook", items: [
        { id: "i1", blockId: "mb1" },
        { id: "i2", text: "A typed line", depth: 1 },
        { id: "i3", seedId: "sd1" },
      ] } } } },
    seeds: [{ id: "sd1", title: "A seed", body: "How the seed runs" }],
  };
  const blockOfM = (id) => mirrorData.blocks[id] || null;
  const plan = mirrorData.dayPlans[dayDate];
  const secs = rowsOf({ config: cfgD, data: mirrorData, plan, blockOf: blockOfM });
  if (secs.length !== 1) { console.error("  FAIL  day plan: " + secs.length + " sections out of one"); failedEarly++; }
  if (countRows(secs) !== 3) { console.error("  FAIL  day plan: " + countRows(secs) + " rows out of three"); failedEarly++; }
  const [r1, r2, r3] = secs[0].items;
  // A block row says what the block says, which is the whole point: the old
  // card rendered it with no title at all.
  if (r1.words !== "The house always knows.") { console.error("  FAIL  day plan: a block row says " + JSON.stringify(r1.words)); failedEarly++; }
  if (!r1.pick) { console.error("  FAIL  day plan: a picked block lost its sticker"); failedEarly++; }
  if (r1.kind !== "Article") { console.error("  FAIL  day plan: a block row is filed as " + r1.kind); failedEarly++; }
  if (r2.words !== "A typed line" || !r2.done || r2.depth !== 1) { console.error("  FAIL  day plan: a typed row came back wrong"); failedEarly++; }
  if (r3.words !== "A seed" || r3.body !== "How the seed runs") { console.error("  FAIL  day plan: a seed row came back wrong"); failedEarly++; }
  cases.push(["Day Plan card", <DayPlanDetail config={cfgD} data={mirrorData} blockOf={blockOfM} date={dayDate} />,
    "The house always knows."]);
  cases.push(["Day Plan card, a day with nothing on it", <DayPlanDetail config={cfgD}
    data={{ schedule: weeksOf(cfgD) }} blockOf={() => null} />, "Day Plan"]);
  cases.push(["Day Plan tile", <DayPlanSummary config={cfgD} data={mirrorData} blockOf={blockOfM} />, "Next class"]);
}
cases.push(["Discussion board", <BoardPage config={cfg0} />]);
cases.push(["Repository", <RepoPage />]);
// The page itself is behind a load, so a server render of the page stops at
// the loading line. The rows are the part that can throw, so they get rendered
// on their own, with the shape the index actually builds: a block, the class
// that owns the block, and everywhere the block turns up.
{
  const blk = {
    id: "b1", type: "link", title: "Why We Bet", headline: "The house always knows.",
    url: "https://example.com/bet", body: "How the odds get set.", tags: ["betting", "money", "media", "law"],
    concept: "Framing", source: "The Atlantic", created: "2026-08-01",
    owner: cfg0, target: cfg0.id,
    uses: [{ cls: cfg0, date: "Sep 23", section: "opener" }, { cls: cfg0, date: "Sep 25", section: "Assigned" }],
  };
  const bare = { ...blk, id: "b2", headline: "", owner: null, target: "shared", tags: [], uses: [] };
  const hue = () => "#0369a1";
  const planOf = (c, date) => ({ sequenceId: c.defaultSequenceId, slots: {}, blocks: [], slides: "", notes: "", date });
  const stores = { [cfg0.id]: {}, shared: {} };
  const table = (row) => <table><tbody>{row}</tbody></table>;
  cases.push(["Repository row", table(<RepoRow block={blk} hue={hue} open={false} onOpen={noop} onTag={noop}
    picked={false} onPick={noop} onStar={noop} />), "Why We Bet"]);
  cases.push(["Repository row, picked out", table(<RepoRow block={{ ...blk, pick: true }} hue={hue} open={false}
    onOpen={noop} onTag={noop} picked={false} onPick={noop} onStar={noop} />), "repo-sticker-on"]);
  cases.push(["The sticker, off", <RepoSticker on={false} onToggle={noop} />, "Pick"]);
  cases.push(["The sticker, on", <RepoSticker on onToggle={noop} />, "/chef.png"]);
  cases.push(["Repository row, selected", table(<RepoRow block={blk} hue={hue} open={false} onOpen={noop}
    onTag={noop} picked onPick={noop} />), "repo-tr-picked"]);
  cases.push(["Repository row, never used", table(<RepoRow block={bare} hue={hue} open onOpen={noop} onTag={noop}
    picked={false} onPick={noop} />), "Never"]);
  cases.push(["Repository open row", <RepoDetail block={blk} hue={hue} planOf={planOf} stores={stores}
    onSave={noop} onDelete={noop} onPlace={noop} onAssign={noop} />, "Attach a file"]);
  cases.push(["Repository open row, with a clip on it", <RepoDetail
    block={{ ...blk, media: { kind: "video", src: "https://e.com/clip.mov", name: "clip.mov", size: 8 * 1024 * 1024 }, ask: "Who was that for?" }}
    hue={hue} planOf={planOf} stores={stores} onSave={noop} onDelete={noop} onPlace={noop} onAssign={noop} />, "Take the file off"]);
  cases.push(["Repository placer", <RepoPlace block={blk} planOf={planOf} stores={stores}
    onPlace={noop} onAssign={noop} />, "Add to day plan"]);

  // ─── the sections a day actually has ───
  // A day set to Freeform has none of a sequence's slots, and every class
  // inherits the same two sequences from the template, so reading a day's
  // sections off the sequence alone said "no sections to land in" while the
  // dashboard was drawing the sections made by hand on that same day. A
  // section made by hand, and any slot holding something, is a section.
  const noSeq = { id: "noseq", code: "COMM 0", sequences: [], defaultSequenceId: "" };
  const handMade = { sequenceId: "", slots: {
    "sec-1": { title: "The hook", items: [] },
    opener: { title: "Left over", items: [{ id: "i1", text: "A note" }] },
    empty: { title: "Nothing in here", items: [] },
  } };
  const found = sectionsOf(noSeq, handMade);
  if (found.length !== 2) { console.error("  FAIL  sections: found " + found.length + " of the two real sections"); failedEarly++; }
  if (found[0][1] !== "The hook") { console.error("  FAIL  sections: the section is called " + found[0][1]); failedEarly++; }
  if (found.some(([k]) => k === "empty")) { console.error("  FAIL  sections: an empty slot counted as a section"); failedEarly++; }
  if (sectionsOf(noSeq, { slots: {} }).length) { console.error("  FAIL  sections: a day with nothing on it claimed a section"); failedEarly++; }
  // Sequences are gone: a class that still carries them in its config draws
  // none of their empty slots on a day with nothing in it.
  const seqDay = sectionsOf(ENGINE_LIST.find(c => (c.sequences || []).length) || cfg0, { sequenceId: "motivated", slots: {} });
  if (seqDay.length) { console.error("  FAIL  sections: a sequence's empty slots are drawing again"); failedEarly++; }
  // The placer names the sections rather than their keys.
  const planWithSections = () => handMade;
  cases.push(["Repository placer, a day with hand-made sections",
    <RepoPlace block={blk} planOf={planWithSections} stores={{ [ENGINE_LIST[0].id]: {
      schedule: [{ id: "w1", topic: "A week", dates: ["Sep 1"] }] } }}
      onPlace={noop} onAssign={noop} />, "Add to day plan"]);
  cases.push(["Repository type sheet", <RepoType fonts={DEFAULT_REPO_FONTS} bold={false}
    onFont={noop} onBold={noop} onReset={noop} onClose={noop} />, "Column headings"]);
  // The lenses, on an index built the way the page builds one: the same
  // reading in two classes, and a day pointing at a block that is gone.
  const dupA = { ...blk, id: "d1", owner: cfg0, target: cfg0.id, uses: [{ cls: cfg0, date: "Sep 23", section: "opener" }] };
  const dupB = { ...blk, id: "d2", headline: "", title: "why we bet", owner: ENGINE_LIST[1], target: ENGINE_LIST[1].id, uses: [] };
  const dupC = { ...blk, id: "d3", url: "", title: "A Hook With No Link", owner: null, target: "shared", uses: [] };
  const clusters = findDuplicates([dupA, dupB, dupC, { ...dupC, id: "d4", owner: cfg0, target: cfg0.id, uses: [] }]);
  if (clusters.length !== 2) { console.error("  FAIL  tidy: expected 2 clusters, got " + clusters.length); failedEarly++; }

  // Two games called "Weekly Game, week 1" in two classes hold ten completely
  // different questions each. Matching those on the title offered a merge that
  // would have repointed a day at the wrong questions and deleted the loser.
  const setA = { id: "s1", type: "set", title: "Weekly Game, week 1", children: ["a", "b"], owner: cfg0, target: cfg0.id, uses: [] };
  const setB = { ...setA, id: "s2", children: ["c", "d"], owner: ENGINE_LIST[1], target: ENGINE_LIST[1].id };
  const setC = { ...setA, id: "s3", children: ["b", "a"], owner: ENGINE_LIST[1], target: ENGINE_LIST[1].id };
  if (findDuplicates([setA, setB]).length) { console.error("  FAIL  tidy: two different games with one name were called copies"); failedEarly++; }
  if (findDuplicates([setA, setC]).length !== 1) { console.error("  FAIL  tidy: two sets holding the same blocks were not matched"); failedEarly++; }
  cases.push(["Repository duplicates", <Duplicates clusters={clusters} hue={hue} onMerge={() => ""} />, "copies"]);
  // Two assignments called In-Class describing different weeks were two
  // identical rows on screen, and merging them would have pointed one class's
  // days at the other class's words.
  const saidDifferent = findDuplicates([
    { id: "x1", type: "assignment", title: "In-Class", body: "Weekly Game, This or That", owner: cfg0, target: cfg0.id, uses: [] },
    { id: "x2", type: "assignment", title: "In-Class", body: "Weekly Game, Around the Horn", owner: ENGINE_LIST[1], target: ENGINE_LIST[1].id, uses: [] },
  ]);
  cases.push(["Repository duplicates, copies that disagree",
    <Duplicates clusters={saidDifferent} hue={hue} onMerge={() => ""} />, "The copies say different things"]);
  cases.push(["Repository duplicates, none", <Duplicates clusters={[]} hue={hue} onMerge={() => ""} />, "No copies"]);

  const looseStores = { [cfg0.id]: {
    blocks: {},
    dayPlans: { "Sep 23": { slots: { opener: { title: "Opener", items: [{ id: "x1", blockId: "gone" }] } } } },
    schedule: [{ id: "w1", dates: ["Sep 21", "Sep 23"], items: [{ id: "s1", libId: "r1", title: "Why We Bet", url: "https://e.com", date: "Wed" }] }],
    library: [{ id: "r1", type: "reading", title: "Why We Bet" }],
  }, shared: {} };
  const ends = findLooseEnds(looseStores, [cfg0]);
  if (ends.length !== 2) { console.error("  FAIL  tidy: expected 2 loose ends, got " + ends.length); failedEarly++; }
  cases.push(["Repository loose ends", <LooseEnds ends={ends} onDrop={noop} onUnlink={noop} onMakeBlock={noop} />, "Add item"]);
  cases.push(["Repository loose ends, none", <LooseEnds ends={[]} onDrop={noop} onUnlink={noop} onMakeBlock={noop} />, "Nothing dangling"]);

  // The merge itself, on stores rather than on a screen: the loser leaves, the
  // day that pointed at the loser points at the survivor, and the loser is
  // kept whole in the merged list.
  const mStores = {
    [cfg0.id]: { blocks: { d1: { id: "d1", type: "link", title: "Why We Bet", url: "https://e.com/bet", tags: ["a"] } },
      dayPlans: { "Sep 23": { slots: { opener: { items: [{ id: "r", blockId: "d2" }] } } } },
      schedule: [{ id: "w1", dates: ["Sep 23"], items: [{ id: "s", libId: "d2", title: "t", date: "Wed" }] }] },
    shared: { blocks: { d2: { id: "d2", type: "link", title: "Why We Bet", url: "https://e.com/bet", headline: "Kept.", tags: ["b"] } } },
  };
  const cl = findDuplicates([
    { ...mStores[cfg0.id].blocks.d1, owner: cfg0, target: cfg0.id, uses: [] },
    { ...mStores.shared.blocks.d2, owner: null, target: "shared", uses: [{ cls: cfg0, date: "Sep 23", section: "opener" }] },
  ])[0];
  const merged = applyMerge({ stores: mStores, classes: [cfg0], cluster: cl, survivorId: "d1", toShared: true });
  const after = merged.patches;
  const row = after[cfg0.id].dayPlans["Sep 23"].slots.opener.items[0];
  const kept = after.shared.blocks.d1;
  const gone = after[cfg0.id].blocks.d1 || after.shared.blocks.d2;
  if (row.blockId !== "d1") { console.error("  FAIL  tidy merge: the day still points at " + row.blockId); failedEarly++; }
  if (after[cfg0.id].schedule[0].items[0].libId !== "d1") { console.error("  FAIL  tidy merge: the week was not repointed"); failedEarly++; }
  if (!kept || kept.headline !== "Kept.") { console.error("  FAIL  tidy merge: the headline did not fold across"); failedEarly++; }
  if (!kept || kept.tags.join() !== "a,b") { console.error("  FAIL  tidy merge: tags did not union, got " + (kept && kept.tags)); failedEarly++; }
  if (gone) { console.error("  FAIL  tidy merge: the loser is still on a shelf"); failedEarly++; }
  if ((after.shared.merged || []).length !== 1) { console.error("  FAIL  tidy merge: no tombstone kept"); failedEarly++; }

  // Tags, on an index with the same word filed three ways.
  const tagged = [
    { id: "t1", type: "link", title: "One", tags: ["framing", "Sport"], owner: cfg0, target: cfg0.id, uses: [] },
    { id: "t2", type: "link", title: "Two", tags: ["Framing", "sport"], owner: null, target: "shared", uses: [] },
    { id: "t3", type: "link", title: "Three", tags: ["framing"], owner: cfg0, target: cfg0.id, uses: [] },
  ];
  const tix = tagIndex(tagged);
  const alike = lookalikes(tix);
  if (tix.length !== 4) { console.error("  FAIL  tags: expected 4 tags, got " + tix.length); failedEarly++; }
  if (tix[0].tag !== "framing" || tix[0].n !== 2) { console.error("  FAIL  tags: most used first is wrong"); failedEarly++; }
  if (alike.length !== 2) { console.error("  FAIL  tags: expected 2 lookalike groups, got " + alike.length); failedEarly++; }
  if (normTag(" Framing. ") !== "framing") { console.error("  FAIL  tags: normTag"); failedEarly++; }

  // A rename onto a tag a block already carries must not leave the block
  // holding the same tag twice.
  const tagStores = { [cfg0.id]: { blocks: { t1: { id: "t1", tags: ["framing", "Sport"] } } }, shared: { blocks: { t2: { id: "t2", tags: ["Framing", "sport"] } } } };
  const rp = retagPatches({ stores: tagStores, classes: [cfg0], from: "Framing", to: "framing" });
  if (rp.shared.blocks.t2.tags.join() !== "framing,sport") { console.error("  FAIL  tags rename: got " + rp.shared.blocks.t2.tags.join()); failedEarly++; }
  const dp = retagPatches({ stores: tagStores, classes: [cfg0], from: "Sport", to: "" });
  if (dp[cfg0.id].blocks.t1.tags.join() !== "framing") { console.error("  FAIL  tags delete: got " + dp[cfg0.id].blocks.t1.tags.join()); failedEarly++; }
  const merged2 = retagPatches({ stores: { a: { blocks: { x: { id: "x", tags: ["a", "b"] } } } }, classes: [{ id: "a" }], from: "a", to: "b" });
  if (merged2.a.blocks.x.tags.join() !== "b") { console.error("  FAIL  tags merge: got " + merged2.a.blocks.x.tags.join()); failedEarly++; }

  cases.push(["Repository tags", <Tags index={tix} alike={alike} onRetag={noop} />, "The same word"]);
  cases.push(["Repository tags, none", <Tags index={[]} alike={[]} onRetag={noop} />, "No tags anywhere"]);

  // Links, with one of each answer.
  const linked = [
    { id: "L1", title: "Fine one", url: "https://a.com/x", link: { at: "2026-08-31", status: 200, to: "" }, owner: cfg0, target: cfg0.id, uses: [] },
    { id: "L2", title: "Dead one", url: "https://b.com/y", link: { at: "2026-08-31", status: 404, to: "" }, owner: null, target: "shared", uses: [] },
    { id: "L3", title: "Moved one", url: "https://c.com/z", link: { at: "2026-08-31", status: 200, to: "https://c.com/new" }, owner: cfg0, target: cfg0.id, uses: [] },
    { id: "L4", title: "Never checked", url: "https://d.com", owner: cfg0, target: cfg0.id, uses: [] },
    { id: "L5", title: "No link at all", url: "", owner: cfg0, target: cfg0.id, uses: [] },
  ];
  if (linkables(linked).length !== 4) { console.error("  FAIL  links: linkables counted wrong"); failedEarly++; }
  if (!verdict(linked[1].link).bad) { console.error("  FAIL  links: a 404 is not bad news"); failedEarly++; }
  if (verdict(linked[0].link).bad) { console.error("  FAIL  links: a 200 read as bad"); failedEarly++; }
  if (!verdict(linked[3].link).dim) { console.error("  FAIL  links: unchecked did not read as unchecked"); failedEarly++; }
  const lp = linkPatches({ stores: { [cfg0.id]: { blocks: { L1: { id: "L1" } } }, shared: { blocks: { L2: { id: "L2" } } } },
    classes: [cfg0], results: { L1: { at: "x", status: 200 }, L2: { at: "x", status: 404 } }, index: linked });
  if (lp[cfg0.id].blocks.L1.link.status !== 200 || lp.shared.blocks.L2.link.status !== 404) {
    console.error("  FAIL  links: results did not land on the right stores"); failedEarly++; }

  cases.push(["Repository links", <Links blocks={linkables(linked)} busy={false} done={0} total={0}
    onCheck={noop} onlyBad={false} setOnlyBad={noop} />, "Check 4 links"]);
  cases.push(["Repository links, checking", <Links blocks={linkables(linked)} busy done={8} total={40}
    onCheck={noop} onlyBad setOnlyBad={noop} />, "Checking 8 of 40"]);

  cases.push(["Repository type sheet, chosen", <RepoType fonts={{ cols: "fraunces", rows: "grotesk", page: "plex" }}
    bold onFont={noop} onBold={noop} onReset={noop} onClose={noop} />, "Heavier rows"]);

  // ─── a game built out of the shelf ───
  // Every quiz question Andrew has written is a block, and each old game is a
  // set holding its questions. The porting script flattened the options into a
  // sentence and dropped which one was right, so both readings have to work:
  // the structure where a repair put it back, and the sentence where nothing
  // did.
  const qStore = { blocks: {
    qq1: { id: "qq1", type: "question", title: "What does libero mean in Italian?",
      body: "Answer: Free, liberty", tags: ["team trivia"] },
    qq2: { id: "qq2", type: "question", title: "What earned the Spurs a fine?",
      body: "Options: He complained · He sat his best players · He bet on the game · He tanked",
      q: { options: ["He complained", "He sat his best players", "He bet on the game", "He tanked"],
        correct: 1, answer: "", category: "on_topic" }, tags: ["weekly game"] },
    qq3: { id: "qq3", type: "question", title: "An old one with no answer kept",
      body: "Options: One · Two · Three", tags: ["weekly game"] },
    gs1: { id: "gs1", type: "set", title: "Weekly Game, week 2", children: ["qq2", "qq3"], tags: ["weekly game"] },
    nb1: { id: "nb1", type: "note", title: "Not a question at all" },
  } };
  const shelfBank = bankOf(qStore, { blocks: {} });
  if (shelfBank.questions.length !== 3) { console.error("  FAIL  qbank: read " + shelfBank.questions.length + " questions"); failedEarly++; }
  if (shelfBank.sets.length !== 1 || shelfBank.sets[0].items.length !== 2) {
    console.error("  FAIL  qbank: a set did not come back holding its questions"); failedEarly++; }
  if (parseOptions("Options: a · b · c").length !== 3) { console.error("  FAIL  qbank: the flattened options did not read back"); failedEarly++; }
  if (parseAnswer("Answer: Free, liberty") !== "Free, liberty") { console.error("  FAIL  qbank: the flattened answer did not read back"); failedEarly++; }
  const structured = questionOf(qStore.blocks.qq2);
  if (structured.correct !== 1) { console.error("  FAIL  qbank: the right answer was lost"); failedEarly++; }
  if (!isReady(structured)) { console.error("  FAIL  qbank: a question with options and an answer is not ready"); failedEarly++; }
  if (isReady(questionOf(qStore.blocks.qq3))) { console.error("  FAIL  qbank: a question with no right answer called itself ready"); failedEarly++; }
  if (searchBank(shelfBank.questions, "libero").length !== 1) { console.error("  FAIL  qbank: the search missed"); failedEarly++; }
  if (searchBank(shelfBank.questions, "").length !== 3) { console.error("  FAIL  qbank: an empty search hid rows"); failedEarly++; }

  const choice = asChoice(structured);
  if (choice.options.length !== 4 || choice.correct !== 1) {
    console.error("  FAIL  qbank: a question arrived at the weekly game editor wrong"); failedEarly++; }
  // No category comes across. Every new question is worth ten, and a question
  // carrying an old category is scored the old way, so importing one with a
  // category on it would quietly make it worth fifteen.
  if (choice.category) { console.error("  FAIL  qbank: a category came across onto a new question"); failedEarly++; }
  // A question with two options still fills four boxes, because that editor
  // draws four and an undefined option would render as nothing at all.
  if (asChoice(questionOf(qStore.blocks.qq1)).options.length !== 4) {
    console.error("  FAIL  qbank: the option boxes came up short"); failedEarly++; }
  const free = asFree(questionOf(qStore.blocks.qq1));
  if (free.expectedAnswer !== "Free, liberty" || !free.id) {
    console.error("  FAIL  qbank: a question arrived at Team Trivia wrong"); failedEarly++; }

  cases.push(["Question picker", <QuestionPicker storageKey="x" mode="choice"
    onAdd={noop} onClose={noop} />, "From the repository"]);
  cases.push(["Question picker, free answers", <QuestionPicker storageKey="x" mode="free"
    onAdd={noop} onClose={noop} />, "Search every question you have written"]);

  // ─── the term, day by day ───
  // What is week six made of, which the page could only answer one block at a
  // time. Two sources per day: the sections the room works through, and what
  // the students were told to read.
  const termCfg = ENGINE_LIST[0];
  const d1 = "Sep 1";
  const d2 = "Sep 3";
  const termStore = {
    schedule: [{ id: "w1", topic: "Framing", dates: [d1, d2], items: [
      { id: "s1", libId: "tb1", type: "reading", title: "Why We Bet", url: "https://e.com/bet", date: weekdayOf(d1) },
      { id: "s2", type: "assignment", title: "Media diary", url: "", date: "" },
    ] }],
    dayPlans: { [d1]: { sequenceId: FREEFORM, slots: { "sec-1": { title: "The hook", items: [
      { id: "i1", blockId: "tb1" }, { id: "i2", text: "A note" },
    ] } } } },
  };
  const termBlocks = { tb1: { id: "tb1", type: "link", title: "Why We Bet", headline: "The house always knows.",
    url: "https://e.com/bet", pick: true } };
  const termDays = termOf({ cls: termCfg, store: termStore, blockOf: (id) => termBlocks[id] || null });
  if (termDays.length !== 2) { console.error("  FAIL  term: " + termDays.length + " days out of two"); failedEarly++; }
  if (termDays[0].sections.length !== 1 || termDays[0].sections[0].items.length !== 2) {
    console.error("  FAIL  term: the first day's sections came back wrong"); failedEarly++; }
  if (termDays[0].sections[0].items[0].words !== "The house always knows.") {
    console.error("  FAIL  term: a block row says " + termDays[0].sections[0].items[0].words); failedEarly++; }
  if (!termDays[0].sections[0].items[0].pick) { console.error("  FAIL  term: a picked block lost its sticker"); failedEarly++; }
  // An item with a weekday belongs to that day; an item with none belongs to
  // the week and still needs a day, so it shows on both and says so.
  if (termDays[0].assigned.length !== 2) { console.error("  FAIL  term: day one was assigned " + termDays[0].assigned.length); failedEarly++; }
  if (!termDays[1].assigned.some(a => a.loose)) { console.error("  FAIL  term: an item with no day did not say so"); failedEarly++; }
  if (termDays[1].rows) { console.error("  FAIL  term: a day with no plan came back with rows"); failedEarly++; }
  const tc = termCounts(termDays);
  if (tc.days !== 2 || tc.planned !== 1 || tc.empty !== 1 || tc.rows !== 2) {
    console.error("  FAIL  term: the counts came out " + JSON.stringify(tc)); failedEarly++; }
  if (!nearestDay(termDays)) { console.error("  FAIL  term: no day came back as the nearest"); failedEarly++; }

  // The same row the shelf draws, under a date and a section, which is what
  // makes the view a view of the shelf rather than a report about it.
  const termIndexed = { tb1: { ...termBlocks.tb1, owner: termCfg, target: termCfg.id, uses: [], tags: ["betting"] } };
  const termTable = (el) => <table><tbody>{el}</tbody></table>;
  cases.push(["The term, day by day", termTable(
    <RepoTerm days={termDays} here={termDays[0].date} rowOf={id => termIndexed[id] || null} hue={hue}
      openId="" onOpen={noop} onTag={noop} pickedSet={new Set()} onPick={noop} onStar={noop}
      detail={() => null} />), "The house always knows."]);
  // A row that points at nothing on the shelf still gets a line, or the day
  // would read as emptier than it is.
  cases.push(["The term, a row with no block behind it", termTable(
    <RepoTerm days={termDays} here="" rowOf={() => null} hue={hue}
      openId="" onOpen={noop} onTag={noop} pickedSet={new Set()} onPick={noop} onStar={noop}
      detail={() => null} />), "repo-tr-plain"]);
  // Adding to a day from the day. The two destinations are the two a day has:
  // a section of the plan, or the readings the students are given.
  cases.push(["Add to a day", <RepoDayAdd day={termDays[0]} shelf={[termIndexed.tb1]} hue={hue}
    onAdd={() => ""} onMake={() => ""} />, "The readings students see"]);
  cases.push(["Add to a day, a day with no sections", <RepoDayAdd day={termDays[1]} shelf={[]} hue={hue}
    onAdd={() => ""} onMake={() => ""} />, "Add new item"]);
  // Off the day, still on the shelf. A row on a day is a pointer at a block, so
  // taking the row away leaves the block and every other day using it alone.
  cases.push(["The term, with a way off the day", termTable(
    <RepoTerm days={termDays} here="" rowOf={id => termIndexed[id] || null} hue={hue} openId="" onOpen={noop}
      onTag={noop} pickedSet={new Set()} onPick={noop} onStar={noop} detail={() => null}
      shelf={[]} onAdd={() => ""} onMake={() => ""} onOff={() => ""} />), "Remove from " + d1]);
  // and the shelf's own rows have no such button, because a row there is not
  // on a day at all.
  cases.push(["Repository row, no day to come off", table(<RepoRow block={blk} hue={hue} open={false}
    onOpen={noop} onTag={noop} picked={false} onPick={noop} onStar={noop} />), "Why We Bet"]);
  cases.push(["The term, with an add button", termTable(
    <RepoTerm days={termDays} here="" rowOf={() => null} hue={hue} openId="" onOpen={noop} onTag={noop}
      pickedSet={new Set()} onPick={noop} onStar={noop} detail={() => null}
      shelf={[]} onAdd={() => ""} onMake={() => ""} />), "+ Add to " + d1]);
  cases.push(["The term, a day header", termTable(
    <RepoTerm days={termDays} here={termDays[0].date} rowOf={() => null} hue={hue}
      openId="" onOpen={noop} onTag={noop} pickedSet={new Set()} onPick={noop} onStar={noop}
      detail={() => null} />), "Nearest today"]);

  // ─── what is wrong with the shelf ───
  const shelf = [
    { id: "h1", type: "link", title: "Tagged and used", headline: "A headline.", url: "https://a.com",
      tags: ["framing"], uses: [{ cls: cfg0, date: "Sep 1", section: "opener" }], link: { at: "x", status: 200 } },
    { id: "h2", type: "link", title: "Bare", headline: "", url: "", tags: [], uses: [] },
    { id: "h3", type: "note", title: "A note with no link, which is fine", headline: "Said.", url: "",
      tags: ["framing"], uses: [{ cls: cfg0, date: "Sep 1", section: "opener" }] },
    { id: "h4", type: "link", title: "Dead", headline: "Gone.", url: "https://b.com", tags: ["x"],
      uses: [{ cls: cfg0, date: "Sep 1", section: "opener" }], link: { at: "x", status: 404 } },
  ];
  const hc = healthCounts(shelf);
  if (hc.untagged !== 1) { console.error("  FAIL  health: counted " + hc.untagged + " untagged"); failedEarly++; }
  if (hc.nohead !== 1) { console.error("  FAIL  health: counted " + hc.nohead + " with no headline"); failedEarly++; }
  // A note with no link is not a fault; an article with no link is.
  if (hc.nolink !== 1) { console.error("  FAIL  health: counted " + hc.nolink + " articles with no link"); failedEarly++; }
  if (hc.never !== 1) { console.error("  FAIL  health: counted " + hc.never + " never used"); failedEarly++; }
  if (hc.broken !== 1) { console.error("  FAIL  health: counted " + hc.broken + " broken links"); failedEarly++; }
  if (shelf.filter(b => carries(b, "untagged")).length !== 1) { console.error("  FAIL  health: the untagged filter caught the wrong rows"); failedEarly++; }
  // An id from a stale address hides nothing rather than emptying the table.
  if (shelf.filter(b => carries(b, "nonsense")).length !== shelf.length) { console.error("  FAIL  health: an unknown flag emptied the shelf"); failedEarly++; }
  if (allClear(hc)) { console.error("  FAIL  health: a shelf with five faults called itself clear"); failedEarly++; }
  if (!allClear(healthCounts([shelf[0]]))) { console.error("  FAIL  health: a clean shelf still claimed a fault"); failedEarly++; }
  if (FLAGS.length !== 5) { console.error("  FAIL  health: " + FLAGS.length + " numbers rather than five"); failedEarly++; }

  cases.push(["Repository health", <RepoHealth counts={hc} flag="" onFlag={noop} />, "Never used"]);
  cases.push(["Repository health, one pressed", <RepoHealth counts={hc} flag="untagged" onFlag={noop} />, "Untagged"]);
  cases.push(["Repository health, all clear", <RepoHealth counts={healthCounts([shelf[0]])} flag="" onFlag={noop} />,
    "Nothing is missing"]);

  // ─── the way back ───
  // The photograph is taken before the change and written straight over the
  // top, only on the blocks it holds, so an edit made to another block in
  // between survives.
  const undoStores = {
    [cfg0.id]: { blocks: { u1: { id: "u1", type: "link", title: "Before", tags: ["a"] },
      u2: { id: "u2", type: "note", title: "Untouched" } } },
    shared: { blocks: {} },
  };
  const step = remember({ stores: undoStores, classes: [cfg0], ids: ["u1", "u3"], what: "Edited Before" });
  if (step.before.length !== 2) { console.error("  FAIL  undo: the photograph holds " + step.before.length); failedEarly++; }
  if (step.before[1].block !== null) { console.error("  FAIL  undo: a block that does not exist was photographed as one that does"); failedEarly++; }
  if (sayEntry(step) !== "Edited Before, 2 blocks") { console.error("  FAIL  undo: the line says " + sayEntry(step)); failedEarly++; }

  // The change: u1 edited and moved to the shared shelf, u3 created there.
  const changed = {
    [cfg0.id]: { blocks: { u2: undoStores[cfg0.id].blocks.u2 } },
    shared: { blocks: { u1: { id: "u1", type: "story", title: "After", tags: [] }, u3: { id: "u3", title: "New" } } },
  };
  const restored = undoPatches({ stores: changed, classes: [cfg0], entry: step });
  if (restored[cfg0.id].blocks.u1.title !== "Before") { console.error("  FAIL  undo: the block did not come home"); failedEarly++; }
  if (restored.shared.blocks.u1) { console.error("  FAIL  undo: the moved block was left on the shared shelf as well"); failedEarly++; }
  if (restored.shared.blocks.u3) { console.error("  FAIL  undo: a block made by the change survived the undo"); failedEarly++; }
  if (!restored[cfg0.id].blocks.u2) { console.error("  FAIL  undo: a block nobody touched was thrown away"); failedEarly++; }

  let stack = [];
  stack = pushEntry(stack, step);
  stack = pushEntry(stack, remember({ stores: undoStores, classes: [cfg0], ids: [], what: "Nothing" }));
  if (stack.length !== 1) { console.error("  FAIL  undo: a change touching no blocks went on the stack"); failedEarly++; }
  for (let i = 0; i < LIMIT + 5; i++) stack = pushEntry(stack, { ...step, what: "Step " + i });
  if (stack.length !== LIMIT) { console.error("  FAIL  undo: the stack grew to " + stack.length); failedEarly++; }
  if (stack[0].what !== "Step " + (LIMIT + 4)) { console.error("  FAIL  undo: the newest step is not on top"); failedEarly++; }

  cases.push(["Repository steps", <RepoSteps steps={[step]} onBack={noop} />, "Undo"]);
  cases.push(["Repository steps, none", <RepoSteps steps={[]} onBack={noop} />]);

  // ─── the types, as a list Andrew edits ───
  // Eight types shipped in the code, and eight is a guess about how one person
  // files their material. A type he adds has to reach every reader, including
  // the dozen call sites that only ever call typeOf.
  let kindStore = {};
  const kindUpdate = (m) => { kindStore = m(kindStore); };
  addType(kindUpdate, "Video", "Something to watch.");
  addType(kindUpdate, "Video");
  const added = readAdded(kindStore);
  if (added.length !== 2) { console.error("  FAIL  types: adding two kinds made " + added.length); failedEarly++; }
  if (added[0].id !== "video" || added[1].id !== "video-2") {
    console.error("  FAIL  types: the ids came out as " + added.map(t => t.id).join()); failedEarly++; }
  if (idForLabel("Article", []) !== "article") { console.error("  FAIL  types: a plain name made a bad id"); failedEarly++; }
  if (idForLabel("Note", []) !== "note-2") { console.error("  FAIL  types: a name clashing with a built-in kind was not numbered"); failedEarly++; }

  renameType(kindUpdate, "link", "Reading");
  const renamed = readTypes(kindStore);
  if ((renamed.find(t => t.id === "link") || {}).label !== "Reading") {
    console.error("  FAIL  types: renaming a built-in kind did not take"); failedEarly++; }
  if (renamed.length !== 10) { console.error("  FAIL  types: the whole list came to " + renamed.length); failedEarly++; }
  renameType(kindUpdate, "video", "Watch");
  if ((readAdded(kindStore)[0] || {}).label !== "Watch") { console.error("  FAIL  types: renaming an added kind did not take"); failedEarly++; }

  // Every reader goes through typeOf, so the registry is what makes a renamed
  // kind say the new word on the dashboard as well as here.
  registerTypes({ added: readAdded(kindStore), labels: kindStore.typeLabels });
  if (typeOf("link").label !== "Reading") { console.error("  FAIL  types: typeOf still says " + typeOf("link").label); failedEarly++; }
  if (typeOf("video").label !== "Watch") { console.error("  FAIL  types: typeOf does not know an added kind"); failedEarly++; }
  if (allTypes().length !== 10) { console.error("  FAIL  types: the registry holds " + allTypes().length); failedEarly++; }
  // A kind deleted while blocks still carry it says the id back rather than
  // calling the block a Note.
  if (typeOf("gone").label !== "gone") { console.error("  FAIL  types: a kind with no name became " + typeOf("gone").label); failedEarly++; }

  writeTypeColor(kindUpdate, "video", "purple-mid");
  if (colorOfType(kindStore.colors, "video") !== "#6e30b5") {
    console.error("  FAIL  types: an added kind got the colour " + colorOfType(kindStore.colors, "video")); failedEarly++; }
  if (colorOfType(kindStore.colors, "link") !== colorOfType({}, "link")) {
    console.error("  FAIL  types: colouring one kind moved another"); failedEarly++; }

  dropType(kindUpdate, "note");
  if (readTypes(kindStore).length !== 10) { console.error("  FAIL  types: a built-in kind was deleted"); failedEarly++; }
  dropType(kindUpdate, "video-2");
  if (readAdded(kindStore).length !== 1) { console.error("  FAIL  types: deleting an added kind left " + readAdded(kindStore).length); failedEarly++; }
  resetName(kindUpdate, "link");
  if ((readTypes(kindStore).find(t => t.id === "link") || {}).label !== "Article") {
    console.error("  FAIL  types: putting a built-in name back did not take"); failedEarly++; }

  const strays = orphanTypes([{ type: "video" }, { type: "gone" }, { type: "gone" }], readTypes(kindStore));
  if (strays.length !== 1 || strays[0].n !== 2) { console.error("  FAIL  types: the blocks with no kind were miscounted"); failedEarly++; }

  cases.push(["Repository types", <RepoTypes types={readTypes(kindStore)} counts={{ link: 12, video: 1 }}
    orphans={strays} hue={hue} onAdd={noop} onRename={noop} onReset={noop} onColor={noop} onDrop={noop}
    onRetype={noop} />, "Add type"]);
  cases.push(["Repository types, none added", <RepoTypes types={readTypes({})} counts={{}} orphans={[]}
    hue={hue} onAdd={noop} onRename={noop} onReset={noop} onColor={noop} onDrop={noop} onRetype={noop} />,
    "Reset name"]);
  // Left as the page found it, so no later case renders against a shelf that
  // has a Watch kind on it.
  registerTypes({});

  // ─── the filters, as an address and as a saved view ───
  const asked = { ...BLANK, q: "betting", kind: "link", where: cfg0.id, tag: "framing" };
  if (filterQuery(asked) !== "?q=betting&kind=link&class=" + cfg0.id + "&tag=framing") {
    console.error("  FAIL  views: the address came out as " + filterQuery(asked)); failedEarly++; }
  if (filterQuery(BLANK) !== "") { console.error("  FAIL  views: a blank shelf still wrote a query"); failedEarly++; }
  const back = readFilters(filterQuery(asked));
  if (back.q !== "betting" || back.where !== cfg0.id || back.tag !== "framing" || back.kind !== "link") {
    console.error("  FAIL  views: the address did not read back as the same question"); failedEarly++; }
  if (readFilters("?sort=made&dir=asc").col !== "made") { console.error("  FAIL  views: sort did not survive the address"); failedEarly++; }
  if (filterQuery({ ...BLANK, pick: "yes" }) !== "?pick=yes") { console.error("  FAIL  views: the picked-out filter is not in the address"); failedEarly++; }
  if (readFilters("?pick=yes").pick !== "yes") { console.error("  FAIL  views: the picked-out filter did not read back"); failedEarly++; }
  // A chip is a step in the history and a keystroke is not.
  if (!isStep(BLANK, { ...BLANK, kind: "link" })) { console.error("  FAIL  views: a kind chip is not a step"); failedEarly++; }
  if (isStep(BLANK, { ...BLANK, q: "bet" })) { console.error("  FAIL  views: a keystroke counted as a step"); failedEarly++; }
  const said = viewWords(asked, { classes: [cfg0], label: () => "Article", sharedLabel: "Shared" });
  if (!said.includes("Article") || !said.includes(cfg0.code)) {
    console.error("  FAIL  views: a view described itself as " + said); failedEarly++; }

  let pinboard = { repoViews: [] };
  const shelfUpdate = (m) => { pinboard = m(pinboard); };
  saveView(shelfUpdate, { id: "v1", name: "Untagged readings", filters: asked });
  if (readViews(pinboard).length !== 1) { console.error("  FAIL  views: pinning kept nothing"); failedEarly++; }
  if (!viewFor(readViews(pinboard), asked)) { console.error("  FAIL  views: the pinned question was not recognised"); failedEarly++; }
  dropView(shelfUpdate, "v1");
  if (readViews(pinboard).length) { console.error("  FAIL  views: unpinning kept the view"); failedEarly++; }

  cases.push(["Repository views", <RepoViews views={[{ id: "v1", name: "Untagged readings", filters: asked }]}
    pinned={null} blank={false} naming={null} here={asked} say={() => "COMM 1"} onGo={noop} onName={noop}
    onPin={noop} onDrop={noop} onClear={noop} />, "Pin view"]);
  cases.push(["Repository views, naming one", <RepoViews views={[]} pinned={null} blank={false} naming="A name"
    here={asked} say={() => "COMM 1"} onGo={noop} onName={noop} onPin={noop} onDrop={noop} onClear={noop} />, "Pin view"]);

  // ─── many rows at once ───
  const bulkStores = {
    [cfg0.id]: { blocks: { p1: { id: "p1", type: "link", title: "One", tags: ["framing"] },
      p2: { id: "p2", type: "link", title: "Two", tags: [] } } },
    shared: { blocks: { p3: { id: "p3", type: "note", title: "Three", tags: ["framing"] } } },
  };
  const tagged2 = tagPatches({ stores: bulkStores, classes: [cfg0], ids: ["p1", "p2", "p3"], add: ["betting"], remove: ["framing"] });
  if (tagged2[cfg0.id].blocks.p1.tags.join() !== "betting") {
    console.error("  FAIL  bulk: tags came out as " + tagged2[cfg0.id].blocks.p1.tags.join()); failedEarly++; }
  if (tagged2.shared.blocks.p3.tags.join() !== "betting") { console.error("  FAIL  bulk: the shared shelf was not retagged"); failedEarly++; }
  const twice = tagPatches({ stores: bulkStores, classes: [cfg0], ids: ["p1"], add: ["framing"], remove: [] });
  if (Object.keys(twice).length) { console.error("  FAIL  bulk: a tag a block already carries wrote a save"); failedEarly++; }
  const retyped = typePatches({ stores: bulkStores, classes: [cfg0], ids: ["p1", "p3"], type: "story" });
  if (retyped[cfg0.id].blocks.p1.type !== "story" || retyped.shared.blocks.p3.type !== "story") {
    console.error("  FAIL  bulk: the kind did not change on both stores"); failedEarly++; }
  if (retyped[cfg0.id].blocks.p2.type !== "link") { console.error("  FAIL  bulk: an unselected block was changed"); failedEarly++; }
  const shared2 = sharePatches({ stores: bulkStores, classes: [cfg0], ids: ["p1", "p2"] });
  if (shared2[cfg0.id].blocks.p1 || shared2[cfg0.id].blocks.p2) { console.error("  FAIL  bulk: the class kept the moved blocks"); failedEarly++; }
  if (!shared2.shared.blocks.p1 || shared2.shared.blocks.p1.id !== "p1") {
    console.error("  FAIL  bulk: the block did not arrive on the shared shelf with its id"); failedEarly++; }
  const picked = [{ id: "p1", owner: cfg0, tags: ["framing"] }, { id: "p3", owner: null, tags: ["framing", "money"] }];
  if (wouldShare(picked, ["p1", "p3"]) !== 1) { console.error("  FAIL  bulk: counted the wrong number to move"); failedEarly++; }
  if (tagsAcross(picked, ["p1", "p3"])[0].tag !== "framing") { console.error("  FAIL  bulk: the carried tags came out wrong"); failedEarly++; }

  cases.push(["Repository bulk bar", <RepoBulk n={2} rows={picked} planOf={planOf} stores={stores}
    onTag={noop} onType={noop} onShare={noop} onClear={noop} onStar={noop} onPlace={() => ""}
    onAssign={() => ""} />, "Drew&#x27;s Pick"]);
  // The selection already carries the sticker, so the switch reads on and the
  // press takes the sticker off.
  cases.push(["Repository bulk bar, the selection is picked", <RepoBulk n={2}
    rows={picked.map(r => ({ ...r, pick: true }))} planOf={planOf} stores={stores}
    onTag={noop} onType={noop} onShare={noop} onClear={noop} onStar={noop} onPlace={() => ""}
    onAssign={() => ""} />, "repo-toggle-on"]);
  cases.push(["A switch, off", <RepoToggle on={false} label="Schedule by day" onClick={noop} color="#0f766e" />,
    "repo-toggle-track"]);
  cases.push(["A switch, on", <RepoToggle on label="Schedule by day" onClick={noop} color="#0f766e" />,
    "repo-toggle-on"]);

  // ─── the seed library ───
  const md = "## Seeds\n\n### A seed with a turn\n- **Concept:** framing / stakes\n- **Class:** Comm 2 / any\n"
    + "- **Slot:** connect, explain\n- **Source:** a game I watched\n\nThe hook, in a sentence. The turn: it lands framing.\n";
  const parsed = parseSeeds(md);
  if (parsed.length !== 1) { console.error("  FAIL  seeds: parsed " + parsed.length + " seeds out of one"); failedEarly++; }
  else {
    const one = seedPatch(parsed[0]);
    if (one.type !== "story") { console.error("  FAIL  seeds: a seed came in as " + one.type); failedEarly++; }
    if (one.id !== "seed-a-seed-with-a-turn") { console.error("  FAIL  seeds: the id came out as " + one.id); failedEarly++; }
    if (one.tags.join() !== "seed,framing,stakes,connect,explain") {
      console.error("  FAIL  seeds: the tags came out as " + one.tags.join()); failedEarly++; }
    if (one.concept !== "framing") { console.error("  FAIL  seeds: the concept came out as " + one.concept); failedEarly++; }
    if (newSeeds(parsed, [{ id: one.id }]).length) { console.error("  FAIL  seeds: a seed already on the shelf came back as new"); failedEarly++; }
    if (newSeeds(parsed, [{ id: "x", title: "A seed with a turn" }]).length) {
      console.error("  FAIL  seeds: a seed added by hand came back as new"); failedEarly++; }
  }
  if (!SEEDS.length) { console.error("  FAIL  seeds: the generated library is empty"); failedEarly++; }
  cases.push(["Repository seeds", <RepoSeeds seeds={SEEDS} fresh={SEEDS} onBring={noop} onBringAll={noop} />,
    "Add " + SEEDS.length + " seeds"]);
  cases.push(["Repository seeds, all in", <RepoSeeds seeds={SEEDS} fresh={[]} onBring={noop} onBringAll={noop} />,
    "All seeds added"]);

  // ─── what the room made ───
  //
  // Two stores now. Headlines and polls were two more kinds until 2026-09-20,
  // when both features came out of the app; what a class already collected is
  // still in its store and unread.
  const roomRaw = {
    boards: { boards: { b1: { id: "b1", prompt: "What would you read more about?", at: 1756600000000,
      posts: [{ id: "pp1", who: "Sam", text: "Sports betting and the law", at: 1756600100000 }] } } },
    questions: { items: [{ id: "q1", text: "How does framing work in a headline?", who: "Alex", at: 1756600200000, state: "published" }] },
  };
  const made = roomItems(cfg0, roomRaw);
  if (made.length !== 2) { console.error("  FAIL  room: read " + made.length + " things out of two"); failedEarly++; }
  const counts2 = roomCounts(made);
  if (counts2.board !== 1 || counts2.question !== 1) {
    console.error("  FAIL  room: the counts by kind came out wrong"); failedEarly++; }
  if (counts2.headline || counts2.poll) { console.error("  FAIL  room: a kind that was cut is still read"); failedEarly++; }
  if (!made.every(i => i.words === i.words.toLowerCase())) { console.error("  FAIL  room: a row is not searchable in lower case"); failedEarly++; }
  const askedAbout = made.filter(i => i.words.includes("framing"));
  if (askedAbout.length !== 1) { console.error("  FAIL  room: searching for framing found " + askedAbout.length); failedEarly++; }
  if (blockFromRoom(made.find(i => i.kind === "question")).type !== "question") { console.error("  FAIL  room: a question kept badly"); failedEarly++; }
  if (blockFromRoom(made.find(i => i.kind === "board")).type !== "board") { console.error("  FAIL  room: a board kept badly"); failedEarly++; }
  if (!stampOf(1756600000000)) { console.error("  FAIL  room: no day on a room row"); failedEarly++; }

  cases.push(["Repository room", <RepoRoom items={made} counts={counts2} kind="" setKind={noop} busy={false}
    kept={new Set()} onKeep={noop} />, "How does framing work in a headline?"]);
  cases.push(["Repository room, reading", <RepoRoom items={[]} counts={{}} kind="" setKind={noop} busy
    kept={new Set()} onKeep={noop} />, "Reading the boards"]);
  cases.push(["Repository room, nothing matched", <RepoRoom items={[]} counts={{}} kind="" setKind={noop}
    busy={false} kept={new Set()} onKeep={noop} />, "Nothing from the room matches"]);
}
// Each kind of cast, drawn on its own, because mounting the room screen with
// nothing live proves only that the empty screen draws.
cases.push(["On the wall, a discussion", <CastContent config={cfg0} plan={{}} data={{}}
  cast={{ type: "board", tag: "Discussion", title: "Discussion", idea: "What did you notice?",
    at: 0, count: 1, join: "board" }} />, "Answer on your phone"]);
cases.push(["On the wall, the Enter board", <CastContent config={cfg0} plan={{}} data={{}}
  cast={{ type: "board", tag: "Enter", title: "Enter", idea: "One word for today",
    at: 0, count: 3, showAsk: true }} />, "One word for today"]);
// The three ways a link goes up. Server-side nothing is fetched, so these prove
// the screens draw before the article arrives: Read says so, Page shows the
// frame, Card shows the headline on the stage with the way out.
cases.push(["On the wall, an article, read", <CastContent config={cfg0} plan={{}} data={{}}
  cast={{ type: "doc", mode: "read", kind: "espn.com", url: "https://www.espn.com/x", openUrl: "https://www.espn.com/x", title: "The Cowboys spent the offseason arguing with themselves." }} />, "Reading the page"]);
cases.push(["On the wall, an article, page", <CastContent config={cfg0} plan={{}} data={{}}
  cast={{ type: "doc", mode: "embed", kind: "wikipedia.org", url: "https://en.wikipedia.org/wiki/Super_Bowl", openUrl: "https://en.wikipedia.org/wiki/Super_Bowl", title: "The one game everybody watches." }} />, "<iframe"]);
cases.push(["On the wall, an article, card", <CastContent config={cfg0} plan={{}} data={{}}
  cast={{ type: "doc", mode: "card", kind: "espn.com", url: "https://www.espn.com/x", openUrl: "https://www.espn.com/x", title: "The Cowboys spent the offseason arguing with themselves." }} />, "Open espn.com"]);
cases.push(["On the wall, a clip from my phone", <CastContent config={cfg0} plan={{}} data={{}}
  cast={{ type: "media", media: "video", src: "https://e.com/clip.mov", title: "The ad that ran during the game" }} />]);
cases.push(["On the wall, a photo", <CastContent config={cfg0} plan={{}} data={{}}
  cast={{ type: "media", media: "image", src: "https://e.com/shot.jpg", title: "The billboard on 101" }} />]);
cases.push(["On the wall, a voice memo", <CastContent config={cfg0} plan={{}} data={{}}
  cast={{ type: "media", media: "audio", src: "https://e.com/memo.m4a", title: "What I noticed on the drive in" }} />]);
// A document dropped on the day: a deck through the Office viewer, a PDF as
// itself, and a Keynote file, which has no viewer, as a title card with the
// way to open it.
cases.push(["On the wall, a deck dropped on the day", <CastContent config={cfg0} plan={{}} data={{}}
  cast={{ type: "media", media: "deck", src: "https://e.com/talk.pptx", name: "talk.pptx", view: "https://view.officeapps.live.com/op/embed.aspx?src=https%3A%2F%2Fe.com%2Ftalk.pptx", title: "Week 4" }} />, "view.officeapps.live.com"]);
cases.push(["On the wall, a PDF dropped on the day", <CastContent config={cfg0} plan={{}} data={{}}
  cast={{ type: "media", media: "pdf", src: "https://e.com/handout.pdf", name: "handout.pdf", view: "https://e.com/handout.pdf", title: "The handout" }} />, 'src="https://e.com/handout.pdf"']);
cases.push(["On the wall, a file with no viewer", <CastContent config={cfg0} plan={{}} data={{}}
  cast={{ type: "media", media: "deck", src: "https://e.com/talk.key", name: "talk.key", view: "", title: "Week 4" }} />, "Open talk.key"]);
cases.push(["On the wall, a question from the room", <CastContent config={cfg0} plan={{}} data={{}}
  cast={{ type: "question", tag: "From the room", title: "Why does that work?", cite: "Anonymous" }} />]);
cases.push(["Ideas for the repository", <RepoIdeas />, "Merge the duplicates"]);
cases.push(["One idea", <Idea idea={{ n: 7, group: "reuse", size: "small", first: true,
  title: "Last used", what: "A last-used column.", why: "A count cannot say when." }} />, "Start here"]);
cases.push(["The Brief", <PlanPage />]);
// Throws when a theme's quote is not tagged with the theme.
cases.push(["Retreat", <RetreatPage />]);
cases.push(["Instructor links", <InstructorLinks />]);

// A surface can render clean and still be the loading screen — that is how the
// first version of this test passed code that was crashing in production. So a
// case may name a string its output MUST contain, and a dashboard names the
// stage: if the layout is not in the markup, the body did not run and the pass
// is worth nothing.
// The game system, ported out of three forked class files into one. Every
// entry point, on a real class config, with a game in each state the room can
// put it in. A port that renders is the least this can be asked to prove, and
// the forks had no test at all.
{
  const gcfg = cfg0;
  const gstudents = (gcfg.students || []).slice(0, 4);
  const noop2 = () => {};
  const qs = [{ id: "q1", text: "Who won?", options: ["A", "B", "C", "D"], correct: 1, pts: 10 }];
  const base = { students: gstudents, log: [], teams: [], weeklyGames: {}, weeklyToT: {},
    weeklyFishbowl: {}, triviaGames: {}, triviaQuestionPool: [], rebounds: {}, reboundGrades: {} };
  const liveWeek = { ...base, weeklyGames: { 3: { week: 3, phase: "live", questions: qs, responses: {} } } };
  const liveTrivia = { ...base, teams: [{ id: "t1", name: "Red", color: 0 }],
    triviaGames: { g1: { id: "g1", week: 3, phase: "live", questions: qs, rounds: [], answers: {} } } };
  const done = { ...base, weeklyGames: { 3: { week: 3, phase: "done", scored: true, questions: qs, responses: {} } } };

  const who = gstudents[0]?.name || "A Student";
  cases.push(["Game, running it", <RunGamePage config={gcfg} />]);
  cases.push(["Game, the admin with nothing set up", <GameAdmin config={gcfg} data={base} setData={noop2} />]);
  cases.push(["Game, the admin with a week live", <GameAdmin config={gcfg} data={liveWeek} setData={noop2} />]);
  cases.push(["Game, the admin with a game finished", <GameAdmin config={gcfg} data={done} setData={noop2} />]);
  cases.push(["Game, a student playing", <GamePage config={gcfg} />]);
  cases.push(["Game, the week's answers", <StudentAnswerView config={gcfg} data={liveWeek} setData={noop2} userName={who} />]);
  cases.push(["Game, nothing to answer", <StudentAnswerView config={gcfg} data={base} setData={noop2} userName={who} />]);
  cases.push(["Game, trivia on a phone", <TriviaPlayer config={gcfg} data={liveTrivia} setData={noop2} userName={who} />]);
  cases.push(["Game, the presenter", <TriviaPresenter gameId="g1" classKey={gcfg.id} />]);
  cases.push(["Game, accolades", <Accolades config={gcfg} data={done} />]);
  cases.push(["Game, the rebound", <ReboundPanel config={gcfg} data={base} setData={noop2} activityType="game" week={3} isAdmin={false} userName={who} />]);
}

// The instructor's own class site, which is where the way in to seeing the class
// as a student lives. The role is read off localStorage on the first render, so
// the stub answers to the admin key for this one render and goes back to
// answering nothing straight after.
{
  const admin = cfg0.storageKey + "-admin";
  const was = globalThis.localStorage.getItem;
  globalThis.localStorage.getItem = (k) => (k === admin ? "1" : was(k));
  for (const [where, px] of [["laptop", LAPTOP], ["phone", PHONE]]) {
  try {
    const html = atWidth(px, () => renderToString(<ClassApp config={cfg0} />));
    // The header used to carry thirteen controls and now carries two: the
    // Dashboard, and a menu holding everything else. So this checks the closed
    // header, which is all a render test can see.
    //
    // What that costs, said out loud: the roster picker, the class switcher and
    // the teaching links are inside the menu and no longer appear in the
    // markup until somebody clicks. Nothing checks their contents any more.
    // Andrew's apps are tabs in his bar; on a phone, where the bar is the
    // compact header, they stay behind the Apps button.
    const reachable = html.includes('href="' + cfg0.path + '/dashboard"') || /aria-haspopup="menu"/.test(html);
    if (!reachable) {
      console.error(`  FAIL  class site, instructor, ${where}: no way through to the dashboard`); failedEarly++; }
    // And the header stays small. Counting the tap targets across the top is a
    // blunt measure and it is the one that would have caught this drifting.
    // Every bar across the top, not the first one. The phone and the desktop are
    // separate headers, and only the desktop got tidied: the phone kept four
    // theme buttons, a badge and a two-button role toggle for a day, because
    // this check stopped at the first bar it found.
    const bars = html.split("borderBottom:1px solid").slice(1);
    bars.forEach((bar, i) => {
      const taps = (bar.slice(0, 3000).match(/min-height:44px/g) || []).length;
      if (taps > 6) {
        console.error(`  FAIL  class site, instructor, ${where}: ${taps} tap targets across top bar ${i + 1}`); failedEarly++; }
    });
    // And the picker belongs in the menu, not loose in a bar.
    //
    // The marker is what only a picker renders. Looking for a theme's name
    // matched a CSS comment inside the chrome stylesheet, which is the third
    // time a check here has matched a string that lives somewhere else.
    const beforeMenu = html.split('aria-haspopup="menu"')[0] || "";
    if (beforeMenu.includes('aria-label="Theme"')) {
      console.error(`  FAIL  class site, ${where}: the theme picker is loose in the header instead of inside the menu`); failedEarly++; }
  } catch (err) {
    console.error(`  FAIL  class site, instructor, ${where}: ` + err.message); failedEarly++;
  }
  }
  globalThis.localStorage.getItem = was;
}

// The three doors, on all three surfaces.
//
// The class page, the dashboard and the repository each used to know about some
// of the others: two of the nine ways across were missing outright and the rest
// were three different shapes in three different places. One strip fixed that,
// and this is the check that keeps it fixed, because the way it broke the first
// time was one surface at a time over months.
//
// Each surface must carry the strip, all three doors must be in it, and exactly
// one must be marked as where I am — a strip with two current entries is a
// strip that has stopped tracking the page it is on.
{
  const admin = cfg0.storageKey + "-admin";
  const was = globalThis.localStorage.getItem;
  globalThis.localStorage.getItem = (k) => (k === admin ? "1" : was(k));
  warmClassData(cfg0.storageKey, warmShapes(cfg0, true));
  // Every screen a surface can return, not just the one it settles on. The
  // strip went in and was missing from four of these, because each of the three
  // files returns early before its own header: a dashboard still loading, a
  // class with no dates yet, and a repository still reading. Those are exactly
  // the screens I want to leave, and Back was the only way off them.
  //
  // A class with no dates is not hypothetical. COMM 118 sits on that screen
  // until its term is built.
  const noDates = { ...cfg0, storageKey: "smoke-nav-nodates", scheduleWeeks: [] };
  warmClassData(noDates.storageKey, { schedule: [] });
  const unloaded = { ...cfg0, storageKey: "smoke-nav-unwarmed" };
  // The class page carries the three doors as TABS rather than as the strip —
  // on a phone they are the bottom bar, which is where Andrew wanted them. So
  // it is checked separately, below.
  const surfaces = [
    ["dashboard", () => renderToString(<Dashboard config={cfg0} />)],
    ["dashboard, still loading", () => renderToString(<Dashboard config={unloaded} />)],
    ["dashboard, a class with no dates", () => renderToString(<Dashboard config={noDates} />)],
    ["repository", () => renderToString(<RepoPage />)],
  ];
  for (const [where, render] of surfaces) {
    try {
      const html = render();
      // The dashboard, once it has a day, wears its own bar. Andrew,
      // 2026-09-20: the tabs "could be a drop down from home", and Outline
      // and Map "need to be in the top menu".
      if (where === "dashboard") {
        for (const word of ["Outline", "Map", "Doc", "Slides", "Around the Horn"]) {
          if (!html.includes(">" + word + "<")) { console.error(`  FAIL  ${where}: the bar has no ${word}`); failedEarly++; }
        }
        if (!/aria-haspopup="menu"[^>]*title="Every other page of this class"/.test(html)) {
          console.error(`  FAIL  ${where}: the class at the bar's left end is not a menu`); failedEarly++; }
        if (/>Schedule<|>My Work<|>Grade view</.test(html.split("<main")[0])) {
          console.error(`  FAIL  ${where}: the bar still carries the tabs the class menu holds`); failedEarly++; }
        if (html.includes(">Remember<")) { console.error(`  FAIL  ${where}: the Remember line is back`); failedEarly++; }
        continue;
      }
      if (!html.includes('aria-label="Teaching surfaces"')) {
        console.error(`  FAIL  ${where}: no strip, so two of the three doors are missing`); failedEarly++; continue;
      }
      // Only the strip's own markup. The class page marks the open card with
      // aria-current too, so counting across the whole page counts that.
      const strip = (html.split('aria-label="Teaching surfaces"')[1] || "").split("</nav>")[0];
      // The same five tabs as the class page, each a link back to it, and the
      // Apps button, which is where the Dashboard and the Repository live now.
      for (const door of ["Home", "Schedule", "My Work", "Class", "More"]) {
        if (!strip.includes(">" + door + "<")) {
          console.error(`  FAIL  ${where}: the strip has no ${door} tab`); failedEarly++; }
      }
      for (const app of ["Dashboard", "Repository", "Grades", "Around the Horn"]) {
        if (!strip.includes(">" + app + "<")) {
          console.error(`  FAIL  ${where}: the bar has no ${app} tab`); failedEarly++; }
      }
      if (/>Apps<span/.test(html)) {
        console.error(`  FAIL  ${where}: the instructor's bar still has the Apps button`); failedEarly++; }
      const current = (strip.match(/aria-current="page"/g) || []).length;
      if (current > 1) {
        console.error(`  FAIL  ${where}: ${current} entries in the strip marked as the current page`); failedEarly++; }
    } catch (err) {
      console.error(`  FAIL  ${where}: ` + err.message); failedEarly++;
    }
  }

  // The class page's bar, both widths. Andrew, 2026-09-20: "tabs go in the
  // dropdown. same on phone i think." So the bar carries the class and what is
  // happening, and every page of the class is behind the class's name. The
  // menu's contents are not in the markup until it is opened, which is why the
  // check is that the tabs are NOT there and the trigger is.
  for (const [where, px] of [["laptop", LAPTOP], ["phone", PHONE]]) {
    try {
      const html = atWidth(px, () => renderToString(<ClassApp config={cfg0} />));
      const bar = html.split("ca-root")[1]?.slice(0, 4000) || "";
      ["Schedule", "My Work", "Grade view"].forEach(tab => {
        if (new RegExp(">" + tab + "</a>|>" + tab + "</button>").test(bar)) {
          console.error(`  FAIL  class page, instructor, ${where}: ${tab} is still a tab on the bar`); failedEarly++; }
      });
      if (!/aria-haspopup="menu"/.test(html)) {
        console.error(`  FAIL  class page, instructor, ${where}: the class is not a menu`); failedEarly++; }
    } catch (err) {
      console.error(`  FAIL  class page, instructor, ${where}: ` + err.message); failedEarly++;
    }
  }
  globalThis.localStorage.getItem = was;

  // A student's phone: the same menu, and no bar across the bottom.
  try {
    const html = atWidth(PHONE, () => renderToString(<ClassApp config={cfg0} />));
    if (!/aria-haspopup="menu"/.test(html)) {
      console.error("  FAIL  class page, student: the phone has no class menu"); failedEarly++; }
    if (html.includes("position:fixed;bottom:0")) {
      console.error("  FAIL  class page, student: the bottom tab bar is back"); failedEarly++; }
    // Andrew, 2026-09-15: the next class is the hero, then Assignments, then
    // Class, Grades toward the bottom and Games at the very bottom.
    const at = (t) => html.indexOf(t);
    if (html.includes('aria-label="Next class"')) {
      // The portal, 2026-09-30: the next class, then My work with only the
      // next challenge, then Questions, then Dr. Ishak. Andrew: "students care
      // most about: what is the schedule, what are the assignments/challenges,
      // how do I submit, what is my grade in the class."
      const order = ['aria-label="Next class"', ">My work</button>", ">Questions</button>", ">Your instructor</span>"].map(at);
      if (order.some(n => n < 0) || order.some((n, i) => i && n < order[i - 1])) {
        console.error("  FAIL  class page, student: the home page is not Next class, My work, Questions, Dr. Ishak: " + JSON.stringify(order)); failedEarly++; }
    } else {
      console.error("  FAIL  class page, student: the home page has no Next class hero"); failedEarly++;
    }
    if (html.includes(">Community<")) {
      console.error("  FAIL  class page, student: Community is still on the page"); failedEarly++; }
  } catch (err) {
    console.error("  FAIL  class page, student: " + err.message); failedEarly++;
  }

  // A student cannot switch themselves to the instructor side. The switch sat
  // in every student's menu and the page believed the flag it set.
  try {
    const was = globalThis.localStorage.getItem;
    const cfgS = { ...cfg0, students: [{ id: "ada", name: "Ada Lovelace", email: "ada@student.test" }] };
    const SESSION_S = JSON.stringify({ access_token: "t", refresh_token: "r", expires_at: 4102444800, user: { id: "u-ada", email: "ada@student.test" } });
    globalThis.localStorage.getItem = (k) => (k === "classes-session" ? SESSION_S : k === cfgS.storageKey + "-admin" ? "1" : k === cfgS.storageKey + "-user" ? "Ada Lovelace" : null);
    warmClassData(cfgS.storageKey, { ...warmShapes(cfgS, true), students: cfgS.students });
    const html = atWidth(PHONE, () => renderToString(<ClassApp config={cfgS} />));
    globalThis.localStorage.getItem = was;
    if (!html.includes('aria-label="Next class"')) {
      console.error("  FAIL  class page, student with the old instructor flag: the page did not render as the student"); failedEarly++; }
    if (html.includes('href="' + cfgS.path + '/dashboard"') || html.includes("Nothing to grade") || html.includes("Pin link")) {
      console.error("  FAIL  class page, student with the old instructor flag: the student got the instructor side"); failedEarly++; }
    // Andrew, 2026-09-20: "get rid of the apps drop down in top right." The
    // apps are under the class name at the left, the way his are, and the
    // right end of the bar is free for a message or a game.
    if (/>Apps<span/.test(html)) {
      console.error("  FAIL  class page, student: the Apps button is back in the top bar"); failedEarly++; }
    if (!/aria-haspopup="menu"[\s\S]{0,900}>COMM/.test(html)) {
      console.error("  FAIL  class page, student: the class name is not a menu"); failedEarly++; }
    if (html.includes('href="/repo"')) {
      console.error("  FAIL  class page, student: the repository is showing to a student"); failedEarly++; }
  } catch (err) {
    console.error("  FAIL  class page, student: " + err.message); failedEarly++;
  }
}

// Every class colour, measured where it is actually used.
//
// check-tokens measures the theme's own palette; a class colour lives in its
// config and nothing measured it. Crimson as text on the dark card is 2.15:1
// and purple is 3.03:1, so Directions, a pinned link and Show all were close
// to invisible after dark. Each class carries accentDark for those words.
{
  const say = (m) => { console.error("  FAIL  class colours: " + m); failedEarly++; };
  const chan = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const lum = (h) => { const [r, g, b] = chan(h).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (x, y) => { const p = lum(x), q = lum(y); return (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05); };
  const DAY = { card: "#ffffff", page: "#fafaf9" };
  const NIGHT = { card: "#1f1a16", page: "#171310" };
  ENGINE_LIST.forEach(c => {
    if (!/^#[0-9a-f]{6}$/i.test(c.accent || "")) { say(c.code + " has no accent to measure"); return; }
    // White sits on the accent, so the accent is a background anywhere.
    if (ratio(c.accent, "#ffffff") < 4.5) say(`${c.code}: white on ${c.accent} is ${ratio(c.accent, "#ffffff").toFixed(2)}:1`);
    Object.entries(DAY).forEach(([where, g]) => {
      if (ratio(c.accent, g) < 4.5) say(`${c.code}: ${c.accent} as text on the ${where} by day is ${ratio(c.accent, g).toFixed(2)}:1`);
    });
    if (!c.accentDark) { say(c.code + " has no accentDark, so its links vanish after dark"); return; }
    Object.entries(NIGHT).forEach(([where, g]) => {
      if (ratio(c.accentDark, g) < 4.5) say(`${c.code}: ${c.accentDark} as text on the ${where} at night is ${ratio(c.accentDark, g).toFixed(2)}:1`);
    });
  });
  // And the page actually hands the lifted value to the words.
  const html = renderToString(<ClassApp config={cfg0} />);
  if (!html.includes("--ca-accent-ink")) say("the class site never sets the lifted accent");
}

// One bar on every page Andrew opens. Andrew, 2026-09-15: "every page that i
// access as instructor, including grade view, has to have the exact same top
// nav." Checked from the source, because the pages are routed in App.jsx and
// a new page added there without the bar is exactly the mistake to catch.
{
  const say = (m) => { console.error("  FAIL  one bar: " + m); failedEarly++; };
  const { readFileSync: readSrc } = await import("node:fs");
  const app = readSrc(new URL("../src/App.jsx", import.meta.url), "utf8");
  // Pages that draw TopNav themselves.
  const SELF = { ClassApp: "engine/ClassApp.jsx", Dashboard: "engine/Dashboard.jsx", RepoPage: "engine/RepoPage.jsx", GradesPortal: "engine/GradesPortal.jsx", InboxPage: "engine/InboxPage.jsx", TodayPage: "engine/TodayPage.jsx", GamesPage: "engine/GamesPage.jsx", WorksheetPage: "engine/WorksheetPage.jsx", ControlPage: "engine/ControlPage.jsx", ReadoutPage: "engine/ReadoutPage.jsx", WorktopiaAnswersPage: "engine/WorktopiaAnswersPage.jsx", SitdownRolesPage: "engine/SitdownRolesPage.jsx", SitdownPage: "engine/SitdownPage.jsx", Sitdown2Page: "engine/sitdown2/page.jsx", AssignPage: "engine/sitdown2/assign.jsx", DecisionsPage: "engine/DecisionsPage.jsx", VisualStoryInstructions: "engine/visualstory/instructions.jsx", VisualStoryPortal: "engine/visualstory/portal.jsx", ClassmatesStories: "engine/visualstory/reading.jsx", ClassmatesAudio: "engine/audiostory/listening.jsx", SampleStory: "engine/visualstory/sample.jsx" };
  // What the projector shows, and the page you sign in on before you are anybody.
  const EXEMPT = new Set(["Redirect", "ClassroomView", "EnginePresenter", "TriviaPresenter4", "TriviaPresenter118", "LoginPage", "InstructorGate", "InstructorBar", "RetreatPage",
    // The final projects as the public reads them: a gallery and one project, with no instructor on the page.
    "GalleryPage", "ExhibitPage"]);
  const routed = [...app.matchAll(/return\s*\(?\s*<([A-Z]\w*)/g), ...app.matchAll(/<InstructorGate[^>]*>\s*<([A-Z]\w*)/g)].map(m => m[1]);
  [...new Set(routed)].forEach(name => {
    if (EXEMPT.has(name) || SELF[name]) return;
    if (!new RegExp("<InstructorBar[^>]*>\\s*<" + name + "\\b").test(app)) say(name + " is routed without the top bar");
  });
  Object.entries(SELF).forEach(([name, file]) => {
    const src = readSrc(new URL("../src/" + file, import.meta.url), "utf8");
    if (!src.includes("<TopNav")) say(name + " draws no top bar");
    // The same bar. The class page hands in the theme furniture for a
    // student's theme. The dashboard hands in its More and its Here, and
    // nothing else: Andrew, 2026-09-17, "i don't want that second menu bar
    // at all ... here should be on the bar above and all the stuff in more
    // can be in more." The repository and Games add nothing.
    const calls = [...src.matchAll(/<TopNav[\s\S]*?\/>/g)].map(m => m[0]);
    calls.forEach(c => {
      if (name === "ClassApp" && /moreNode=/.test(c)) say(name + " adds its own More to the top bar");
      if (name !== "ClassApp" && name !== "Dashboard" && /moreNode=|right=/.test(c)) say(name + " adds its own controls to the top bar");
      if (name === "Dashboard" && /right=/.test(c) && !/right=\{\s*<button[^>]*>\s*Here/.test(c)) say("the dashboard puts something other than Here at the bar's right");
    });
    if (name === "Dashboard") {
      if (!src.includes("brand={") || !src.includes("middle={")) say("the dashboard's bar is not its own: the class menu and the day's controls");
      // The menu itself lives in ClassMenu.jsx, which the class site wears too.
      const menuSrc = readSrc(new URL("../src/engine/ClassMenu.jsx", import.meta.url), "utf8");
      // The Horn is on the bar, so the class menu leaves it out.
      if (!menuSrc.includes('app.opens !== "horn"')) say("the dashboard says Around the Horn twice");
      for (const page of ["Home", "Schedule", "My Work", "Class"]) {
        if (!menuSrc.includes('["' + page + '", ')) say("the class menu does not lead to " + page);
      }
    }
  });
  try {
    const html = renderToString(<InstructorBar config={cfg0} always><div>page</div></InstructorBar>);
    if (!html.includes('aria-label="Teaching surfaces"') || !html.includes(">My Work<") || !html.includes(">Grades<")) say("the wrapper does not draw the same bar");
  } catch (err) { say("the wrapper threw: " + err.message); }
}

// Four themes, and a student switching between them.
//
// Every colour in the engine is a custom property now, so a theme that forgets
// one does not break loudly: the value falls through to Clean and a dark theme
// quietly gets black text on a black card. So the stylesheet is checked for
// every property of every theme, and the class site is rendered under each one.
{
  const say = (m) => { console.error("  FAIL  theme: " + m); failedEarly++; };
  const css = themeCSS();
  const KEYS = Object.keys(varsOf(THEME.clean));

  const NAMED = ["clean", "snapchat", "crashing"];
  if (THEMES.length !== NAMED.length) say(`${THEMES.length} themes where the ${NAMED.length} are ` + NAMED.join(", "));
  NAMED.forEach(t => {
    if (!THEMES.includes(t)) say(t + " is not in the list a student can pick from");
    if (!THEME_LABELS[t]) say(t + " has no name a student could read");
  });
  // Clean also sits on bare :root, so a surface that sets nothing still draws.
  if (!css.includes(":root{")) say("Clean is not on bare :root, so an unthemed surface has no colours at all");
  THEMES.forEach(t => {
    if (!css.includes(`[data-theme="${t}"]{`)) say(t + " has no block in the stylesheet");
    const block = (css.split(`[data-theme="${t}"]{`)[1] || "").split("}")[0];
    KEYS.forEach(k => {
      // A missing value does not vanish from the stylesheet: it renders as the
      // literal word undefined, which paints nothing and warns nobody. So the
      // presence of the property name proves less than the shape of its value.
      const m = block.match(new RegExp("(?:^|;)" + k + ":([^;]*)"));
      if (!m) say(`${t} never sets ${k}`);
      else if (!m[1].trim() || m[1].includes("undefined")) say(`${t} sets ${k} to "${m[1]}"`);
    });
    if (!fontHref(t).startsWith("https://fonts.googleapis.com/")) say(t + " asks for fonts from somewhere unexpected");
  });
  // A student's own screen: the whole class site, under each theme.
  THEMES.forEach(t => {
    const was = globalThis.localStorage.getItem;
    globalThis.localStorage.getItem = (k) => (k.endsWith("-theme") ? t : was(k));
    [["laptop", LAPTOP], ["phone", PHONE]].forEach(([where, px]) => {
      try {
        const html = atWidth(px, () => renderToString(<ClassApp config={cfg0} />));
        if (!html.includes(`data-theme="${t}"`)) say(`${t} did not reach the class site's root on the ${where}`);
        if (!html.includes("--text-primary")) say(`${t}: the ${where} shipped without the stylesheet`);
      } catch (err) { say(`${t} threw on the ${where}: ` + err.message); }
    });
    globalThis.localStorage.getItem = was;
  });
  // A theme nobody has heard of falls back rather than painting nothing.
  {
    const was = globalThis.localStorage.getItem;
    globalThis.localStorage.getItem = (k) => (k.endsWith("-theme") ? "vaporwave" : was(k));
    try {
      const html = renderToString(<ClassApp config={cfg0} />);
      if (!html.includes('data-theme="clean"')) say("an unknown theme did not fall back to Clean");
    } catch (err) { say("an unknown theme threw — " + err.message); }
    globalThis.localStorage.getItem = was;
  }
}

// A theme is furniture as well as colour, and the furniture is conditional, so
// each piece is rendered under a theme that wants it and one that does not.
{
  const say = (m) => { console.error("  FAIL  chrome: " + m); failedEarly++; };
  const off = ["clean"];
  const html = (el) => renderToString(el);
  // Crashing Out brings a marquee, a mascot, a sponsor and a legal line.
  if (!html(<ThemeTopper theme="crashing" lines={["a", "b"]} />).includes("animation:tcMarquee")) say("no marquee on Crashing Out");
  if (!html(<TubeySays theme="crashing" seed={1} />).includes("<svg")) say("Tubey is not drawn on Crashing Out");
  const sp = html(<ThemeSponsor theme="crashing" />);
  if (!sp.includes("homeworktubes.com")) say("the sponsor bar does not link to Homework Tubes");
  if (!sp.includes("HOMEWORK TUBES")) say("the sponsor bar does not name Homework Tubes");
  if (!html(<ThemeLegal theme="crashing" />).includes("not permitted")) say("Tubey's homework ban is missing");
  // Snapchat brings a streak and a ringed face.
  if (!html(<ThemeBadge theme="snapchat" points={140} />).includes("140")) say("no streak on Snapchat");
  if (!html(<Avatar theme="snapchat" name="Ada Byron" />).includes("linear-gradient")) say("no story ring on Snapchat");
  if (html(<Avatar theme="clean" name="Ada Byron" />).includes("linear-gradient")) say("Clean grew a story ring");
  // The calm themes get none of it.
  off.forEach(t => {
    [["marquee", <ThemeTopper theme={t} lines={["a"]} />], ["Tubey", <TubeySays theme={t} />],
     ["a sponsor", <ThemeSponsor theme={t} />], ["a legal line", <ThemeLegal theme={t} />],
     ["a streak", <ThemeBadge theme={t} points={9} />]].forEach(([what, el]) => {
      if (html(el) !== "") say(`${t} rendered ${what}, and should render nothing`);
    });
    if (cardStyle(t, 3).border !== "var(--card-border)") say(t + " does not use the system's card border");
  });
  // Crashing Out rotates its card borders, so a grid is never one card six times.
  if (cardStyle("crashing", 0).border === cardStyle("crashing", 1).border) say("Crashing Out draws every card the same");
  // Cut up, not rounded. Four different corners and a lean.
  const cut = cardStyle("crashing", 0);
  if (String(cut.borderRadius).split(/\s+/).length < 4) say("a Crashing Out card is still a rounded rectangle");
  if (!String(cut.transform || "").includes("rotate")) say("a Crashing Out card sits perfectly square");
  if (cardStyle("clean", 0).transform) say("a Clean card is tilted, and should not be");
  // And the treatment has to actually reach the page, which it did not for a
  // whole pass: cardStyle was exported and nothing called it.
  // The welcome cards come before the site on a first visit, so a fixture that
  // wants the site has to say the student has seen them.
  warmClassData(cfg0.storageKey, warmShapes(cfg0, true));
  ["snapchat", "crashing"].forEach(t => {
    const was = globalThis.localStorage.getItem;
    globalThis.localStorage.getItem = (k) => (k.endsWith("-theme") ? t : was(k));
    try {
      const html = renderToString(<ClassApp config={cfg0} />);
      // Counted, not looked for, and looking for the right thing.
      //
      // Two mistakes here before this worked. Checking whether a string appears
      // passed with every card unwired, because the sponsor bar carries the
      // same shadow. And checking for a literal shadow only ever works on
      // Crashing Out, whose cards are computed; the other three arrive through
      // var(--card-shadow) and resolve in CSS, so the hex is never in the
      // markup at all.
      const want = t === "crashing" ? "6px 6px 0 #1f2937" : "var(--card-shadow)";
      const n = html.split(want).length - 1;
      if (n < 3) say(`${t}: ${n} element(s) wear the theme's card, so the grid is not taking it`);
    } catch (err) { say(t + ": " + err.message); }
    globalThis.localStorage.getItem = was;
  });
  // Both faces of the status mark.
  if (!html(<StatusMark theme="snapchat" tone="live" label="new" />).includes("rotate(45deg)")) say("no diamond on Snapchat");
  if (html(<StatusMark theme="clean" tone="live" label="new" />).includes("rotate(45deg)")) say("Clean drew a diamond");
}

// The faces, which were defined and unused for a whole pass. A theme that
// declares Bangers and then renders Outfit is not a theme, and nothing said so.
{
  const say = (m) => { console.error("  FAIL  fonts: " + m); failedEarly++; };
  const FACE = {
    clean:    { body: "Outfit", display: "Outfit",  label: "IBM Plex Mono" },
    snapchat: { body: "Nunito", display: "Nunito",  label: "Nunito" },
    crashing: { body: "Shantell Sans", display: "Bangers", label: "Lilita One" },
  };
  const css = themeCSS();
  Object.entries(FACE).forEach(([t, want]) => {
    const block = (css.split(`[data-theme="${t}"]{`)[1] || "").split("}")[0];
    Object.entries(want).forEach(([slot, face]) => {
      const m = block.match(new RegExp("(?:^|;)--font-" + slot + ":([^;]*)"));
      if (!m) say(`${t} sets no --font-${slot}`);
      else if (!m[1].includes(face)) say(`${t}'s ${slot} face is ${m[1].trim()}, not ${face}`);
    });
    // The file the browser fetches has to carry the faces the block names.
    const href = fontHref(t);
    Object.values(want).forEach(face => {
      const q = face.replace(/ /g, "+");
      if (!href.includes(q)) say(`${t} asks for ${face} and never loads it`);
    });
  });
  // The two loud themes must not quietly render the calm one's face.
  ["snapchat", "crashing"].forEach(t => {
    const was = globalThis.localStorage.getItem;
    globalThis.localStorage.getItem = (k) => (k.endsWith("-theme") ? t : was(k));
    try {
      const html = renderToString(<ClassApp config={cfg0} />);
      if (!html.includes("var(--font-body)")) say(t + ": the class site hardcodes a face instead of taking the theme's");
      if (!html.includes("var(--font-display)")) say(t + ": no heading takes the display face");
    } catch (err) { say(t + ": " + err.message); }
    globalThis.localStorage.getItem = was;
  });
}

// Everything added in the last pass, checked the way the earlier misses taught:
// does the piece render for the theme that wants it, stay away from the ones
// that do not, and actually reach the page it was written for.
{
  const say = (m) => { console.error("  FAIL  chrome: " + m); failedEarly++; };
  const html = (el) => renderToString(el);
  const ROSTER = [{ name: "Ada Byron", id: "s1" }, { name: "Bo Diaz", id: "s2" }, { name: "Kaz Osei", id: "s3" }];

  // The page has to move. A six-stop gradient painting once is a gradient.
  if (!CHROME_CSS.includes('[data-theme="crashing"]')) say("nothing animates the Crashing Out page");
  if (!CHROME_CSS.includes("background-size:300% 300%")) say("the gradient has no room to travel, so the wobble does nothing");
  if (!CHROME_CSS.includes("prefers-reduced-motion")) say("the wobble ignores reduced motion");
  // The strip is only readable if each item gets a few seconds of screen.
  if (MARQUEE_SECONDS_PER_ITEM < 2) say("each item gets " + MARQUEE_SECONDS_PER_ITEM + "s, which is faster than anybody reads one");
  if (marqueeSeconds(125) <= marqueeSeconds(20)) say("a longer strip does not take longer, so more facts means a faster banner");

  if (!html(<ThemeStickers theme="crashing" />).includes("tcTwinkle")) say("no stickers on Crashing Out");
  if (!html(<TubeyPeek theme="crashing" />).includes("<svg")) say("Tubey does not peek");
  const bar = html(<StoryBar theme="snapchat" roster={ROSTER} me="Ada Byron" />);
  if (!bar.includes("your story")) say("the story bar has no story of your own");
  if (!bar.includes("linear-gradient")) say("the story bar draws no rings");
  if (bar.includes("ada")) say("the story bar shows you to yourself");
  if (!html(<ThemeIdentity theme="snapchat" points={12} />).includes("snap score")) say("no snap score");
  if (!html(<ThemeCamera theme="snapchat" />).includes("4px 4px 0 #000")) say("no camera in the bar");

  ["clean"].forEach(t => {
    [["stickers", <ThemeStickers theme={t} />], ["Tubey peeking", <TubeyPeek theme={t} />],
     ["a story bar", <StoryBar theme={t} roster={ROSTER} me="Ada Byron" />],
     ["a snap score", <ThemeIdentity theme={t} points={4} />], ["a camera", <ThemeCamera theme={t} />]]
      .forEach(([what, el]) => { if (html(el) !== "") say(`${t} rendered ${what}`); });
  });

  // And the pieces have to land on the class site, not just exist.
  const onSite = (t, needle, what) => {
    warmClassData(cfg0.storageKey, warmShapes(cfg0, true));
    const was = globalThis.localStorage.getItem;
    globalThis.localStorage.getItem = (k) => (k.endsWith("-theme") ? t : was(k));
    try {
      const out = renderToString(<ClassApp config={cfg0} />);
      if (!out.includes(needle)) say(`${t}: ${what} never reaches the class site`);
    } catch (err) { say(t + ": " + err.message); }
    globalThis.localStorage.getItem = was;
  };
  onSite("snapchat", "your story", "the story bar");
  onSite("snapchat", "snap score", "the snap score");
  onSite("crashing", "tcTwinkle", "the stickers");
  // Not the hex: the stylesheet ships every theme's block, so that string is in
  // the output whatever theme is on. The marker is a heading using the variable.
  onSite("crashing", "text-shadow:var(--display-shadow)", "the heading shadow");
  onSite("clean", "text-shadow:var(--display-shadow)", "the heading shadow");
}

// The leader, and the championships. Both are Crashing Out only, both have to
// say something true, and the facts are the one part of this theme that can be
// factually wrong, so they are held to a shape.
{
  const say = (m) => { console.error("  FAIL  crashing: " + m); failedEarly++; };
  const html = (el) => renderToString(el);
  const ROSTER = [{ name: "Ada Byron", id: "s1" }, { name: "Bo Diaz", id: "s2" }];
  const LOG = [{ studentId: "s1", amount: 30 }, { studentId: "s2", amount: 90 }];

  // Bo leads Ada by 60, and the line says so rather than saying something vague.
  const toAda = html(<ClassLeader theme="crashing" roster={ROSTER} log={LOG} me="Ada Byron" />);
  if (!toAda.includes("Bo")) say("the leader does not say who they are");
  if (!toAda.includes("60")) say("the leader never names the gap, so the line says nothing true");
  if (!toAda.includes("TOP OF THE CLASS")) say("the leader is not marked as the leader");
  // The leader looking at their own screen must not be taunted by themselves.
  const toBo = html(<ClassLeader theme="crashing" roster={ROSTER} log={LOG} me="Bo Diaz" />);
  if (toBo.includes("ahead of you")) say("the leader is taunting themselves");
  if (!toBo.includes("first")) say("the leader is not told they are first");
  // Nobody has scored, so nobody is leading.
  if (html(<ClassLeader theme="crashing" roster={ROSTER} log={[]} me="Ada Byron" />) !== "")
    say("a leader appeared before anybody scored a point");
  ["clean", "snapchat"].forEach(t => {
    if (html(<ClassLeader theme={t} roster={ROSTER} log={LOG} me="Ada Byron" />) !== "")
      say(t + " grew a class leader");
  });

  // The facts. Shape, not truth: nothing here can check a score, so the check
  // is that every line names a season in range and reads as a result.
  if (ALL_FACTS.length < 90) say("only " + ALL_FACTS.length + " championships, which is not thirty-five years of three sports");
  ALL_FACTS.forEach(f => {
    const m = f.match(/^(\d{4}) · /);
    if (!m) say("a fact does not start with its season: " + f);
    else {
      const y = Number(m[1]);
      if (y < 1990 || y > 2024) say("a fact is outside the range the file claims: " + f);
    }
    if (f !== f.toUpperCase()) say("a fact is not in the marquee's case: " + f);
  });
  // Every fact rotates, in this reader's own order. The first version put four
  // on the strip and repeated those four forever, so a student saw the same
  // three championships all term.
  const mine = shuffledFacts(7), again = shuffledFacts(7), theirs = shuffledFacts(8);
  if (mine.length !== ALL_FACTS.length) say(`only ${mine.length} of ${ALL_FACTS.length} facts rotate`);
  if (new Set(mine).size !== mine.length) say("a shuffle repeats a result");
  if (mine.join("|") !== again.join("|")) say("the same reader gets a different order each render");
  if (mine.join("|") === theirs.join("|")) say("every reader gets the same order");

  // And the whole lot has to reach the strip, not a sample of it.
  const strip = html(<ThemeTopper theme="crashing" lines={["A CLASS FACT"]} seed={11} />);
  if (!strip.includes("A CLASS FACT")) say("the marquee dropped the class's own line");
  // renderToString escapes an apostrophe, and one of these is "THE A'S", so the
  // strip is decoded before matching rather than the check being loosened.
  const plain = strip.replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&");
  const onStrip = ALL_FACTS.filter(f => plain.includes(f)).length;
  if (onStrip !== ALL_FACTS.length) say(`${onStrip} of ${ALL_FACTS.length} championships reached the marquee`);
  const dur = Number((strip.match(/animation:tcMarquee (\d+)s/) || [])[1] || 0);
  if (dur < 200) say("the strip carries every fact and crosses in " + dur + "s, which nobody can read");
}

// Clean at night, and the override.
//
// Auto follows the machine and is the default. Day and night are overrides, and
// each has to beat the rule it overrides, which is a specificity question
// rather than an opinion. So the shape of the selectors is the thing checked.
{
  const say = (m) => { console.error("  FAIL  dark: " + m); failedEarly++; };
  const css = themeCSS();
  const q = "@media (prefers-color-scheme: dark)";
  if (!css.includes(q)) say("nothing follows the system after dark");
  const night = css.split(q)[1] || "";

  // Auto: the machine decides, unless somebody asked for day.
  if (!night.includes(':root:not([data-mode="day"])')) say("a surface with no theme stays light after dark");
  if (!night.includes('[data-theme="clean"]:not([data-mode="day"])')) say("Clean does not follow the machine");
  // Forced day works by the media query stepping aside, so the exclusion is the
  // whole mechanism and its absence would make Day do nothing in a dark OS.
  if (!/:not\(\[data-mode="day"\]\)\{/.test(night)) say("asking for Day would not survive a dark system");

  // Forced night lives outside the media query, or it would only work at night,
  // which is the one time nobody needs it.
  const forced = css.split("\n").filter(l => l.includes('[data-mode="night"]'));
  if (!forced.length) say("asking for Night does nothing");
  if (forced.some(l => l.startsWith("@media"))) say("Night only works when the machine already says night");
  // Two attribute selectors beat one, which is why no !important is needed.
  if (!forced.every(l => l.startsWith('[data-theme="clean"][data-mode="night"]')))
    say("the Night rule is not specific enough to beat the daytime block");
  if (css.includes("!important")) say("something is winning by force rather than by specificity");

  // Every property the day has, the night has, or a value falls through and a
  // dark page gets one daytime colour in the middle of it.
  const KEYS = Object.keys(varsOf(THEME.clean));
  const cleanNight = (forced[0] || "").split("{")[1] || "";
  KEYS.forEach(k => {
    const m = cleanNight.match(new RegExp("(?:^|;)" + k + ":([^;]*)"));
    if (!m) say(`Clean's night never sets ${k}`);
    else if (!m[1].trim() || m[1].includes("undefined")) say(`Clean's night sets ${k} to "${m[1]}"`);
  });
  // And it is genuinely dark, rather than the day repeated.
  const dayPage = (css.split('[data-theme="clean"]{')[1] || "").split("}")[0].match(/--surface-page:([^;]*)/);
  const nightPage = cleanNight.match(/--surface-page:([^;]*)/);
  if (dayPage && nightPage && dayPage[1] === nightPage[1]) say("Clean's night is the same page as its day");

  // The two loud themes have no night and offer no control for one.
  ["snapchat", "crashing"].forEach(t => {
    if (night.includes(`[data-theme="${t}"]`)) say(t + " grew a dark mode, and should not have one");
    if (hasNight(t)) say(t + " claims to have a night");
    if (renderToString(<DayNightPicker theme={t} mode="auto" onPick={noop} />) !== "")
      say(t + " offers a day and night control that would do nothing");
  });
  // Clean offers all three.
  const ctl = renderToString(<DayNightPicker theme="clean" mode="auto" onPick={noop} />);
  ["Auto", "Day", "Night"].forEach(w => { if (!ctl.includes(w)) say("the control never offers " + w); });
  if (!ctl.includes('aria-checked="true"')) say("the control shows nothing as chosen");

  // And the choice reaches the page.
  [["auto", LAPTOP], ["night", PHONE]].forEach(([m, px]) => {
    const was = globalThis.localStorage.getItem;
    globalThis.localStorage.getItem = (k) => (k.endsWith("-mode") ? m : k.endsWith("-theme") ? "clean" : was(k));
    try {
      const html = atWidth(px, () => renderToString(<ClassApp config={cfg0} />));
      if (!html.includes(`data-mode="${m}"`)) say(`asking for ${m} never reaches the page root`);
    } catch (err) { say(`${m} threw: ` + err.message); }
    globalThis.localStorage.getItem = was;
  });
  // A mode nobody has heard of falls back rather than breaking the page.
  {
    const was = globalThis.localStorage.getItem;
    globalThis.localStorage.getItem = (k) => (k.endsWith("-mode") ? "dusk" : was(k));
    try {
      const html = renderToString(<ClassApp config={cfg0} />);
      if (!html.includes('data-mode="auto"')) say("an unknown mode did not fall back to auto");
    } catch (err) { say("an unknown mode threw: " + err.message); }
    globalThis.localStorage.getItem = was;
  }
}

cases.push(["Day and night control", <DayNightPicker theme="clean" mode="night" onPick={noop} />, "Auto"]);

cases.push(["Tubey", <Tubey size={120} />]);
cases.push(["Crashing Out, the leader speaks", <ClassLeader theme="crashing"
  roster={[{ name: "Ada Byron", id: "s1" }, { name: "Bo Diaz", id: "s2" }]}
  log={[{ studentId: "s2", amount: 90 }]} me="Ada Byron" />, "TOP OF THE CLASS"]);
cases.push(["Snapchat, the story bar", <StoryBar theme="snapchat" roster={[{ name: "Bo Diaz" }, { name: "Kaz Osei" }]} me="Ada Byron" />, "your story"]);
// The furniture on the four surfaces it was just carried to. A room screen
// under Crashing Out has to hold the worm; under Clean it must hold nothing.
{
  const say = (m) => { console.error("  FAIL  chrome: " + m); failedEarly++; };
  const withTheme = (t, el) => {
    const was = globalThis.localStorage.getItem;
    globalThis.localStorage.getItem = (k) => (k.endsWith("-theme") ? t : was(k));
    try { return renderToString(el); } catch (err) { say(t + ": " + err.message); return ""; }
    finally { globalThis.localStorage.getItem = was; }
  };
  const SURFACES = [["room screen", <ClassroomView config={cfg0} />],
                    ["discussion board", <BoardPage config={cfg0} />],
                    ["game", <GamePage config={cfg0} />]];
  // The name tcMarquee is in the keyframes on every theme, because the
  // stylesheet ships whole. What is conditional is the element that uses it, so
  // the marker is the inline animation rather than the name on its own. The
  // first version of this test checked the name and therefore checked nothing.
  const RUNS = "animation:tcMarquee";
  SURFACES.forEach(([name, el]) => {
    const loud = withTheme("crashing", el);
    if (!loud.includes(RUNS)) say(`no marquee on the ${name} under Crashing Out`);
    if (!loud.includes('data-theme="crashing"')) say(`the ${name} did not take the theme`);
    const calm = withTheme("clean", el);
    if (calm.includes(RUNS)) say(`Clean put a marquee on the ${name}`);
    if (calm.includes("HOMEWORKTUBES")) say(`Clean put a sponsor on the ${name}`);
  });
  if (!withTheme("crashing", <ClassroomView config={cfg0} />).includes("Tubey the Worm")) say("Tubey is not on the wall");
  if (withTheme("clean", <ClassroomView config={cfg0} />).includes("Tubey the Worm")) say("Tubey wandered onto a Clean wall");
}
cases.push(["Crashing Out, the sponsor", <ThemeSponsor theme="crashing" />, "HOMEWORKTUBES.COM"]);
cases.push(["Crashing Out, Tubey talking", <TubeySays theme="crashing" seed={2} />]);
cases.push(["Theme picker, full", <ThemePicker theme="clean" onPick={noop} />, "Crashing Out"]);
{
  const say = (m) => { console.error("  FAIL  theme: " + m); failedEarly++; };
  [["full", <ThemePicker theme="clean" onPick={noop} />],
   ["compact", <ThemePicker theme="clean" onPick={noop} compact />]].forEach(([shape, el]) => {
    const out = renderToString(el);
    THEMES.forEach(t => {
      if (!out.includes(THEME_LABELS[t])) say(`the ${shape} picker never names ${THEME_LABELS[t]}`);
    });
  });
}
cases.push(["Theme picker, in the header", <ThemePicker theme="snapchat" onPick={noop} compact />, "Crashing Out"]);

// The two library panels read as the day plan, inverted.
//
// A row on the plan is a solid block of its kind's colour carrying white text.
// Activities and Readings are the same family the other way round: one grey
// card with the words in that kind's colour. The palette was generated to CARRY
// white, which is the opposite job, so the ink is the swatch darkened to 85%
// per channel and check-contrast measures all twenty of them.
{
  const say = (m) => { console.error("  FAIL  library: " + m); failedEarly++; };
  const src = readFileSync(new URL("../src/engine/Dashboard.jsx", import.meta.url), "utf8");

  // One row shape, used by both panels.
  if (!src.includes(".lib-row{")) say("no library row style");
  const ideas = src.slice(src.indexOf("export function IdeasPanel"), src.indexOf("export function QuestionsPanel"));
  if (!ideas.includes("lib-row")) say("the activities panel does not use the library row");
  if (!src.includes('className="read-card"') || !src.slice(src.indexOf('className="read-card"'), src.indexOf('className="read-card"') + 900).includes("lib-row"))
    say("the readings card does not use the library row");
  // The filled pill is gone: the words carry the colour now.
  if (src.includes('className="read-kind"')) say("the readings pill survived, so the colour is in two places");
  if (ideas.includes('textTransform: "uppercase" }}>Idea<')) say("the activities pill survived");
  // Ink, not fill.
  const inks = (src.match(/"--ink": inkOf\(/g) || []).length;
  if (inks < 2) say(`${inks} row(s) take an ink colour, where both panels should`);
  // And the Answers tab is gone, with the boards themselves untouched.
  if (src.includes("AnswersPanel")) say("the Answers panel is back");
  const rail = src.match(/const LIVE_RAIL = (\[[^\]]*\]);/);
  if (rail && JSON.parse(rail[1].replace(/'/g, '"')).includes("answers")) say("the Answers tab is back in the rail");

  // A card has to look like a card. At the sunk grey the edge against the white
  // panel was 1.10:1, which is no edge at all.
  const { inkOf, LIBRARY_CARD, LIBRARY_CARD_HOVER } = await import("../src/engine/colors.js");
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const lum = (h) => { const [r, g, b] = [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
  const edge = ratio(LIBRARY_CARD, "#ffffff");
  if (edge < 1.10) say(`the library card is ${edge.toFixed(2)}:1 against the panel behind it, which nobody can see as a card`);
  if (!src.includes("${LIBRARY_CARD}")) say("the library row does not sit on the library card");

  // The hover lifts toward white. Deeper reads as the obvious direction and it
  // breaks the ink: at 96% one step down puts teal at 4.17, under the line.
  if (!src.includes("${LIBRARY_CARD_HOVER}")) say("the library row hover is back to a hex nothing measures");
  if (lum(LIBRARY_CARD_HOVER) <= lum(LIBRARY_CARD)) say("the library row hover goes deeper than the card, which the ink cannot survive");

  // A tab has to sit on the panel it opens. The room preview used to stand
  // between them, so Questions named something a screen further down.
  const liveRail = src.slice(src.indexOf('<Rail side="Live"'), src.indexOf('<Rail side="Live"') + 1400);
  if (!liveRail.includes("head={")) say("the room preview is back between the Live tabs and their panel");
  // The card the rail draws. Andrew: "the readings cards are too tall."
  // Height came from a 44px row on a trackpad surface and a note strip that
  // rendered "+ note" on a reading with no note. Both are gone, and both come
  // back silently if anyone edits the wrong line.
  if (/\.lib-row\{[^}]*min-height:var\(--row-h/.test(src))
    say("the library row is back on the day plan's density height instead of the instructor target");
  if (!/\.lib-row\{[^}]*min-height:34px/.test(src)) say("the library row is no longer 34px");
  if (src.includes("+ note")) say("the + note placeholder is back in the note field");
  const bodyAt = src.indexOf('<div className="read-body">');
  if (bodyAt < 0) say("the readings card no longer has a note strip at all");
  else if (!/note \|\| adding \?/.test(src.slice(bodyAt - 140, bodyAt)))
    say("the note strip renders on a reading that has no note, which is where the height went");
  if (src.includes("lib-kind")) say("the kind label is back in the readings card, saying Reading inside Today's readings");
  if (!src.includes('<span className="lib-when">')) say("neither card shows the day it is placed on");
  if (src.includes("read-flag")) say("the on-the-day-plan flag is back in place of the date");
  if (!src.includes('className="dash-focus lib-peek"')) say("an idea no longer shows the first lines of how it runs");

  // placedOn is the whole date feature, so test the function rather than grep
  // for the call. A thing on several days shows the day nearest the one I am
  // looking at, which reads as the last time I used a seed when the seed is
  // behind me and the next time when the seed is ahead.
  const { placedOn, whenLabel } = await import("../src/engine/Dashboard.jsx");
  // Keys are the schedule's own short days, "Sep 23", not ISO dates. Feeding a
  // key to the Date constructor put "Invalid Date" on every card that shipped.
  const plans = {
    "Sep 1":  { slots: { a: { items: [{ blockId: "seed1" }, { schedItemId: "r9" }] } } },
    "Sep 11": { slots: { a: { items: [{ blockId: "seed1" }] } } },
    "Sep 5":  { slots: { a: { items: [{ blockId: "seed1" }] } } },
  };
  const at = placedOn(plans, "Sep 4");
  if (at.get("b:seed1") !== "Sep 5")
    say(`a seed on three days shows ${at.get("b:seed1")}, not the day nearest the one I am on`);
  if (at.get("r9") !== "Sep 1") say("a reading placed by its schedule row is not found");
  if (at.get("b:nothing")) say("placedOn invents a day for a block on no day");
  if (placedOn(null, "Sep 4").size) say("placedOn throws or invents days on a class with no plans");
  for (const d of Object.keys(plans).concat("Sep 23")) {
    const out = whenLabel(d);
    if (!out || /invalid|nan|undefined/i.test(out))
      say(`the card renders "${out}" for the day ${d}`);
  }
  if (whenLabel("") !== "" || whenLabel(null) !== "") say("the date slot prints something on a thing placed on no day");

  // Two columns, then one. The stage was three — Materials, the day, the room
  // — which made the day the narrowest thing on a screen that exists to run
  // the day, and split finding a thing from putting it up across opposite
  // edges. Now the day takes everything the rail does not.
  //
  // A server render cannot run a media query, so what is worth testing is the
  // arithmetic: the wide default and the narrow band must not disagree, and
  // below the break there must be no seam left pointing at a column that is
  // no longer beside anything.
  // The rail is on the screen in both modes since 2026-09-20, so the stage is
  // always the day, a seam and the rail.
  const wide = /const gridFor = \(cols\) => "minmax\(0,1fr\) 16px " \+ cols\.live \+ "px"/.test(src);
  if (!wide) say("the wide stage is no longer the day plus one rail");

  const bands = [...src.matchAll(/@media ([^{]*?)\{[^@]*?\.dash-stage\{grid-template-columns:([^!]*)!important/g)]
    .map(m => {
      const q = m[1];
      const max = /max-width:(\d+)px/.exec(q), min = /min-width:(\d+)px/.exec(q);
      return { lo: min ? +min[1] : 0, hi: max ? +max[1] : Infinity, cols: m[2].trim() };
    });
  if (bands.length !== 1) say(`the stage has ${bands.length} narrow bands, want exactly 1`);
  else {
    const b = bands[0];
    if (b.cols.split(/\s+(?![^(]*\))/).length !== 1)
      say(`below ${b.hi} the stage is "${b.cols}", which is not a single column`);
    if (b.hi !== 1240) say(`the stage stops being two columns at ${b.hi}, not 1240`);
    // The rail has to actually go somewhere when the stage stops making room
    // for it, or it lands under the day at 400px and wastes the width.
    if (!/\.dash-room\{grid-column:1\/-1\}/.test(src))
      say("below the break the rail does not take the full width");
  }
  if (!/@media \(max-width:1240px\)\{[^@]*?\.dash-seam\{display:none\}/.test(src))
    say("a seam is still drawn below 1240, where there is no column on the far side of it");
  if (!src.includes('data-which={which}')) say("the seam no longer says which column it resizes");

  const railStart = src.indexOf("function Rail({");
  const railFn = src.slice(railStart, src.indexOf("\n}", railStart));
  const atHead = railFn.indexOf("{head}"), atTabs = railFn.indexOf('role="tablist"');
  if (atHead < 0) say("Rail no longer renders its head slot at all");
  else if (atHead > atTabs) say("the preview renders below the tabs rather than above them");
}

// The dashboard, above the day.
//
// Two rows of controls that had grown where nobody would want them.
{
  const say = (m) => { console.error("  FAIL  dashboard: " + m); failedEarly++; };
  const src = readFileSync(new URL("../src/engine/Dashboard.jsx", import.meta.url), "utf8");

  // Ten shortcuts were live and the only way to see the list was a shortcut.
  // The Keyboard row lived in a View menu that was written and never mounted;
  // the View menu is gone now and the row sits in the dashboard's More, so
  // the check follows the row rather than the menu.
  if (/<ViewMenu\b/.test(src)) say("the View menu is back on the dashboard");

  // No hook below the loading returns. The dashboard returns early while its
  // class loads, so a hook placed after those returns runs on the second
  // render and not the first, and React throws its hook-order error the
  // moment the class arrives. Rendering <Dashboard/> here only reaches the
  // loading screen, which is exactly why this has to be read off the source.
  const firstReturn = src.indexOf("\n  if (data === null) {");
  const stage = src.indexOf("<main ref={stageRef}");
  if (firstReturn < 0 || stage < 0) say("the dashboard's loading return or its stage has moved; the hook check cannot find them");
  else {
    const below = src.slice(firstReturn, stage);
    const hooks = [...below.matchAll(/\buse(State|Effect|Ref|Callback|Memo|LayoutEffect)\(/g)].map(m => m[0]);
    if (hooks.length) say(`${hooks.length} hook(s) sit below the dashboard's loading return: ${hooks.join(", ")}`);
  }
  const menu = readFileSync(new URL("../src/engine/ClassMenu.jsx", import.meta.url), "utf8");
  if (!menu.includes("onKeys") || !menu.includes(">Keyboard<") && !/Keyboard<kbd/.test(menu)) say("the dashboard's More no longer opens the shortcut sheet");
  if (!/<ClassMenu[\s\S]*?onKeys=/.test(src)) say("the dashboard's More is not handed the shortcut sheet");

  // The row under the day title: four planning controls sitting on the line I
  // read off the screen while talking.
  const flow = src.slice(src.indexOf("export function FlowPanel"), src.indexOf("export function ComingUp") + 1);
  const bare = ["+ New section", "Merge sections", "+ New note"].filter(t => flow.includes(">" + t + "<"));
  if (bare.length) say(`${bare.length} planning control(s) loose under the day title: ${bare.join(", ")}`);
  if (!src.includes("Build the day")) say("nothing gathers the day-building controls");
}

// The dashboard's left column.
//
// Three tabs did not fit a 300px column and the row scrolled sideways with its
// scrollbar hidden, so Assignments was off the edge with nothing to say so. It
// is two tabs now, and the panel that went was a duplicate: it listed every
// assignment and cast a reveal, which is what Coming up already does with the
// days remaining beside each one.
{
  const say = (m) => { console.error("  FAIL  materials: " + m); failedEarly++; };
  const src = readFileSync(new URL("../src/engine/Dashboard.jsx", import.meta.url), "utf8");

  const m = src.match(/const MATERIAL = (\[[^\]]*\]);/);
  if (!m) say("no MATERIAL list");
  else {
    const tabs = JSON.parse(m[1].replace(/'/g, '"'));
    if (tabs.length > 2) say(`${tabs.length} tabs in a 300px column, which is where the last one went off the edge`);
    if (tabs.includes("assignments")) say("the assignments tab is back, and Coming up already casts the same thing");
  }
  // Dropping a tab must not leave a hole in the number keys, which run left
  // rail then right.
  const live = src.match(/const LIVE_RAIL = (\[[^\]]*\]);/);
  if (!live) say("no LIVE_RAIL list");
  // Nothing becomes unreachable: Coming up covers three weeks and the link
  // covers everything past that, plus anything marked Ongoing, which has no
  // date to sort by at all.
  if (!readFileSync(new URL("../src/engine/ClassMenu.jsx", import.meta.url), "utf8").includes('["My Work", "/challenges"')) {
    say("nothing on the dashboard reaches the challenges"); }
  // The row never scrolls out of sight again.
  if (src.includes(".dash-rail-tabs{display:flex;gap:4px") && !src.includes("flex-wrap:wrap"))
    say("the tab row can still hide a tab off its edge");
  // And a 300px trackpad column stops using the student touch floor.
  const panel = src.slice(src.indexOf("export function IdeasPanel"), src.indexOf("export function QuestionsPanel"));
  const small = [...panel.matchAll(/fontSize: (\d+(?:\.\d+)?)/g)].map(x => Number(x[1])).filter(n => n < 13);
  if (small.length) say(`${small.length} size(s) under the 13px floor in the activities panel: ${small.join(", ")}`);
}

// Two people writing at once, which is the bug the room actually hit.
//
// Andrew: "when one person would submit their answer, it would clear everyone
// else's." The store is one JSON blob, every screen writes the whole blob, and
// nothing re-read before writing. So the last write wins and everything that
// arrived since that screen last synced is gone. Each case below is a way that
// happened.
{
  const say = (m) => { console.error("  FAIL  race: " + m); failedEarly++; };
  const wk = (responses, extra) => ({ weeklyGames: { 3: { week: 3, phase: "live", questions: [], responses, ...extra } } });
  const got = (d) => d.weeklyGames[3].responses;

  // Two students answer at the same moment. Both keep their answer.
  {
    const base = wk({});
    const mine = wk({ "s1-0": 0 });
    const server = wk({ "s2-0": 1 });
    const out = got(mergeAnswers(mine, base, server));
    if (out["s1-0"] !== 0) say("my own answer did not survive my own write");
    if (out["s2-0"] !== 1) say("submitting cleared the other student's answer");
  }

  // I press "next question" holding a snapshot from before three phones
  // answered. This is the one that emptied the room.
  {
    const base = wk({});
    const mine = wk({}, { currentQ: 1 });
    const server = wk({ "s1-0": 0, "s2-0": 1, "s3-0": 2 });
    const out = mergeAnswers(mine, base, server);
    if (Object.keys(got(out)).length !== 3) say("advancing the question wiped " + (3 - Object.keys(got(out)).length) + " answers");
    if (out.weeklyGames[3].currentQ !== 1) say("advancing the question did not advance the question");
  }

  // A student changes their mind. Their new answer beats the server's copy of
  // their old one, and nobody else is touched.
  {
    const base = wk({ "s1-0": 0 });
    const mine = wk({ "s1-0": 1 });
    const server = wk({ "s1-0": 0, "s2-0": 1 });
    const out = got(mergeAnswers(mine, base, server));
    if (out["s1-0"] !== 1) say("changing an answer did not take");
    if (out["s2-0"] !== 1) say("changing an answer cleared somebody else's");
  }

  // Clearing a week really clears it, and does not resurrect from the server.
  {
    const base = wk({ "s1-0": 0 });
    const mine = wk({});
    const server = wk({ "s1-0": 0, "s2-0": 1 });
    const out = got(mergeAnswers(mine, base, server));
    if ("s1-0" in out) say("an answer I cleared came back");
    if (out["s2-0"] !== 1) say("clearing one answer cleared another");
  }

  // A week the server has never seen goes across whole.
  {
    const out = mergeAnswers(wk({ "s1-0": 0 }), { weeklyGames: {} }, { weeklyGames: {} });
    if (got(out)["s1-0"] !== 0) say("a brand new week lost its answers");
  }

  // A week somebody else created while I was writing stays where it is.
  {
    const mine = wk({ "s1-0": 0 });
    const server = { weeklyGames: { 3: { responses: {} }, 4: { week: 4, responses: { "s2-0": 1 } } } };
    const out = mergeAnswers(mine, { weeklyGames: {} }, server);
    if (!out.weeklyGames[4]) say("a week created by somebody else disappeared");
  }

  // Trivia answers merge on the same rule.
  {
    const base = { triviaGames: { g1: { answers: {} } } };
    const mine = { triviaGames: { g1: { answers: { "t1-0": "us" } } } };
    const server = { triviaGames: { g1: { answers: { "t2-0": "them" } } } };
    const out = mergeAnswers(mine, base, server).triviaGames.g1.answers;
    if (out["t1-0"] !== "us" || out["t2-0"] !== "them") say("a trivia round lost a team's answer");
  }
}

// Who a student is.
//
// The seeded roster was { name, from, goals } with no id, and nothing ever
// assigned one. So student.id was undefined for every student in a fresh class
// and every answer key was "undefined-0": two phones answering the same
// question wrote the same key and the second replaced the first. Not a race,
// which the write merge already handles. The same key, which no merge can help
// with. This is what would have made the phone test look broken.
{
  const say = (m) => { console.error("  FAIL  roster: " + m); failedEarly++; };

  // Every seeded student in every class has an id, and no two share one.
  const seeded = comm999.students || [];
  if (!seeded.length) say("the template class has no roster to seed from");
  seeded.forEach(st => { if (!st.id) say(`${st.name} is seeded without an id`); });
  if (new Set(seeded.map(st => st.id)).size !== seeded.length) say("two seeded students share an id");

  // And a roster from anywhere else gets one at the door.
  const bare = withIds([{ name: "Ada Byron" }, { name: "Bo Diaz" }]);
  if (bare.some(st => !st.id)) say("a roster with no ids came back with no ids");
  if (bare[0].id === bare[1].id) say("two different students normalise to the same id");
  if (withIds([{ id: "keep-me", name: "Ada Byron" }])[0].id !== "keep-me") say("a real id was thrown away");
  if (idOf({ name: "Joe Hanna" }) === idOf({ name: "George Hanna" })) say("two Hannas are the same student");

  // The whole point: two students, one question, two answers that both survive.
  const roster = [{ name: "Ada Byron" }, { name: "Bo Diaz" }];
  const qs = [{ id: "q", text: "One", options: ["a", "b"], correct: 0 }];
  let d = { students: roster, log: [] };
  d = openWeek(saveWeek(d, "game", 2, qs), "game", 2);
  d = answerWeek(d, "game", 2, idOf(roster[0]), 0, 0);   // Ada, right
  d = answerWeek(d, "game", 2, idOf(roster[1]), 0, 1);   // Bo, wrong
  const keys = Object.keys(d.weeklyGames[2].responses);
  if (keys.length !== 2) say(`two students answering one question made ${keys.length} answer(s)`);
  if (keys.some(k => k.startsWith("undefined"))) say("an answer is keyed to undefined");
  const sc = scoresFor(d, "game", 2);
  d = scoreWeek(d, "game", 2, 1756000000000);
  if (pointsOf(d.log, idOf(roster[0])) !== 10) say("the student who was right scored " + pointsOf(d.log, idOf(roster[0])));
  if (pointsOf(d.log, idOf(roster[1])) !== 0) say("the student who was wrong scored something");
  if (d.log.some(e => !e.studentId || String(e.studentId).includes("undefined")))
    say("a log entry has no student on it, so the gradebook cannot attribute the points");
}

// A game, played all the way through.
//
// Nothing checked this before: three forked copies ran a term of games with the
// rules buried in click handlers, and the one bug anybody found was found by a
// render test. So a game gets written, opened, answered by two students, scored,
// and the gradebook gets read afterwards. Then it gets scored again, because
// scoring twice is what a makeup is.
{
  const say = (m) => { console.error("  FAIL  game: " + m); failedEarly++; };
  const students = [{ id: "s1", name: "Ada Byron" }, { id: "s2", name: "Bo Diaz" }];
  const qs = [
    { id: "q1", text: "One", options: ["a", "b"], correct: 0 },
    { id: "q2", text: "Two", options: ["a", "b"], correct: 1 },
    { id: "q3", text: "Three", options: ["a", "b"], correct: 0 },
  ];
  const T = 1756000000000;

  let d = { students, log: [] };
  d = saveWeek(d, "game", 3, qs);
  if (d.weeklyGames[3].questions.length !== 3) say("a written week did not keep its questions");

  // Answering before the week is open changes nothing.
  const early = answerWeek(d, "game", 3, "s1", 0, 0);
  if (early.weeklyGames[3].responses) say("an answer landed on a week that was not open");

  d = openWeek(d, "game", 3);
  if (d.weeklyGames[3].phase !== "live") say("the week did not open");

  // Ada gets all three. Bo gets the first two.
  d = answerWeek(d, "game", 3, "s1", 0, 0);
  d = answerWeek(d, "game", 3, "s1", 1, 1);
  d = answerWeek(d, "game", 3, "s1", 2, 0);
  d = answerWeek(d, "game", 3, "s2", 0, 0);
  d = answerWeek(d, "game", 3, "s2", 1, 1);
  d = answerWeek(d, "game", 3, "s2", 2, 1);

  const pre = scoresFor(d, "game", 3);
  if (pre.s1 !== 30) say("three right came to " + pre.s1 + " rather than 30");
  if (pre.s2 !== 20) say("two right came to " + pre.s2 + " rather than 20");

  d = scoreWeek(d, "game", 3, T);
  if (d.weeklyGames[3].phase !== "done" || !d.weeklyGames[3].scored) say("a scored week is not done");
  if (d.weeklyGames[3].active) say("a scored week is still open to the room");
  if (pointsOf(d.log, "s1") !== 30) say("Ada has " + pointsOf(d.log, "s1") + " in the gradebook rather than 30");
  if (pointsOf(d.log, "s2") !== 20) say("Bo has " + pointsOf(d.log, "s2") + " rather than 20");
  if (d.log.length !== 2) say(d.log.length + " log entries where two students played");
  if (d.log.some(e => e.ts !== T)) say("a log entry did not take the scoring time");

  // Scoring the same week again changes nothing at all.
  const again = scoreWeek(d, "game", 3, T + 99999);
  if (again.log.length !== 2) say("scoring twice wrote " + again.log.length + " entries");
  if (pointsOf(again.log, "s1") !== 30) say("scoring twice moved a score");
  if (again.log.some(e => e.ts !== T)) say("scoring twice moved the timestamp off the first scoring");

  // Bo comes back and fixes the third question. One entry, replaced, not added.
  let fixed = { ...again, weeklyGames: { ...again.weeklyGames,
    3: { ...again.weeklyGames[3], phase: "live" } } };
  fixed = answerWeek(fixed, "game", 3, "s2", 2, 0);
  fixed = scoreWeek(fixed, "game", 3, T + 99999);
  if (fixed.log.length !== 2) say("a makeup made " + fixed.log.length + " entries out of two students");
  if (pointsOf(fixed.log, "s2") !== 30) say("a makeup left Bo on " + pointsOf(fixed.log, "s2"));
  if (fixed.log.some(e => e.ts !== T)) say("a makeup dated itself to the week it was graded in");

  // Who got everything right.
  const runs = perfectRuns(fixed);
  if (runs.length !== 2) say(runs.length + " perfect runs where both students ended on three");
  if (perfectRuns(d).length !== 1) say("the first scoring should have had one perfect run");
  // The crash the forks carried: a scored game shorter than ten questions.
  if (perfectRuns({ students, weeklyGames: { 9: { scored: true, questions: qs.slice(0, 2), responses: {} } } }).length !== 0) {
    say("a two-question game invented a perfect run");
  }

  // Ten on Ten splits twenty points across the week's questions.
  let t = { students, log: [] };
  t = saveWeek(t, "tot", 4, qs);
  t = openWeek(t, "tot", 4);
  t = answerWeek(t, "tot", 4, "s1", 0, 0);
  t = answerWeek(t, "tot", 4, "s1", 1, 1);
  t = answerWeek(t, "tot", 4, "s1", 2, 0);
  t = scoreWeek(t, "tot", 4, T);
  if (pointsOf(t.log, "s1") !== 20) say("a whole Ten on Ten came to " + pointsOf(t.log, "s1") + " rather than 20");
  if (t.weeklyToT[4].phase !== "done") say("a scored Ten on Ten is not done");
  if (t.log[0].source !== "ToT Wk4") say("a Ten on Ten entry is filed as " + t.log[0].source);
}

// Two sittings on one day is what COMM 3 needs and what one pair of times
// cannot say. Fixed clocks, so the build does not pass or fail by the hour.
{
  const at = (h, m) => new Date(2026, 8, 2, h, m);
  const two = { meets: [{ start: "08:00", end: "09:05" }, { start: "10:30", end: "11:35" }] };
  const one = { meets: { start: "09:15", end: "10:20" } };
  const bad = { meets: { start: "", end: "" } };
  if (sittingsOf(two).length !== 2) { console.error("  FAIL  meets: two sittings read as " + sittingsOf(two).length); failedEarly++; }
  if (sittingsOf(one).length !== 1) { console.error("  FAIL  meets: one pair of times stopped working"); failedEarly++; }
  if (minutesLeft(two, at(8, 30)) !== 35) { console.error("  FAIL  meets: the first sitting does not count down"); failedEarly++; }
  if (minutesLeft(two, at(10, 45)) !== 50) { console.error("  FAIL  meets: the second sitting does not count down"); failedEarly++; }
  if (minutesLeft(two, at(9, 40)) !== null) { console.error("  FAIL  meets: the gap between two sittings reads as class"); failedEarly++; }
  if (minutesLeft(one, at(9, 30)) !== 50) { console.error("  FAIL  meets: a class that meets once does not count down"); failedEarly++; }
  if (sittingLength(two, at(10, 45)) !== 65) { console.error("  FAIL  meets: a sitting came out the wrong length"); failedEarly++; }
  if (minutesLeft(bad, at(9, 30)) !== null) { console.error("  FAIL  meets: a class with no times is in session"); failedEarly++; }
}

// ONE CARD, EVERYWHERE. Andrew, 2026-09-22: "i want that same card look
// oeverywhere, including when i view the whole schedyule as an outline or a
// map", and "get rid of shadows. we want to be consisntent across the site."
//
// check-tokens holds the four declarations. What is checked here is the part a
// stylesheet cannot say: that the card is mounted on every route, that the
// surfaces which draw one inline go through cardStyle rather than writing
// their own, and that the day's sections are cards on the page rather than
// cards inside one.
{
  const say = (m) => { console.error("  FAIL  one card: " + m); failedEarly++; };

  // The rule ships with the tokens, on every route, or a card is four
  // undefined variables.
  if (!/\.card\{/.test(CARD_CSS)) say("there is no .card rule to wear");
  for (const want of ["var(--surface-card)", "var(--card-border)", "var(--card-shadow)", "var(--card-radius)"]) {
    if (!CARD_CSS.includes(want)) say("the card does not read " + want);
  }
  const mainSrc = readFileSync(new URL("../src/main.jsx", import.meta.url), "utf8");
  if (!/CARD_CSS/.test(mainSrc)) say("the card is never mounted, so no surface off the class site has one");

  // Clean's card is a hairline and no shadow. The dashboard used to lift on a
  // two part shadow of its own, and that is the thing that came off.
  if (THEME.clean.card.shadow !== "none") say("Clean grew a shadow");
  const dashSrc = readFileSync(new URL("../src/engine/Dashboard.jsx", import.meta.url), "utf8");
  const panelRule = (dashSrc.match(/^\.dash-panel\{[^}]*\}/m) || [""])[0];
  if (/box-shadow:0/.test(panelRule)) say("the dashboard panel kept a shadow of its own");
  if (/^\.dash-panel:hover\{/m.test(dashSrc)) say("the dashboard panel still lifts under the pointer");

  // A day on the schedule is the site's card, cut up by the theme the way the
  // front page is, rather than a hairline of its own.
  const schedSrc = readFileSync(new URL("../src/engine/ScheduleCard.jsx", import.meta.url), "utf8");
  if (!/cardStyle\(theme/.test(schedSrc)) say("a day on the schedule does not draw the site's card");
  if (/borderRadius: 16, padding: 16/.test(schedSrc)) say("a day on the schedule kept its own radius");

  // Crashing Out cuts every card its own way, and a day has to be cut too.
  const clean0 = cardStyle("clean", 0);
  const crash0 = cardStyle("crashing", 0);
  const crash1 = cardStyle("crashing", 1);
  if (clean0.borderRadius !== "var(--card-radius)") say("Clean's card is not reading the radius variable");
  if (crash0.border === crash1.border) say("Crashing Out draws every card the same, so a stack of them is six copies of one box");

  // The day's sections are cards on the page. The column around them paints
  // nothing, because a card holding cards is the tall box this replaced.
  const docSrc = readFileSync(new URL("../src/engine/DayDoc.jsx", import.meta.url), "utf8");
  if (!/^\.doc-sec\{[^}]*padding:var\(--pad/m.test(docSrc)) say("a section is a card with nothing inside its edge");
  if (/^\.doc-sec\{[^}]*padding-top:18px/m.test(docSrc)) say("a section still spaces itself the old way");
  if (!/\.dash-bare\{/.test(dashSrc)) say("there is no bare column for the sections to sit on");
  if (!/id="flow"[^>]*bare/.test(dashSrc)) say("the day column still paints itself, so the sections are cards inside a card");

  // The outline and the map. A day is the card on both: a card per section
  // across a quarter is about a hundred and fifty cards on one screen.
  const termSrc = readFileSync(new URL("../src/engine/TermOutline.jsx", import.meta.url), "utf8");
  if (/^\.term-day\{border-bottom/m.test(termSrc)) say("a day in the outline is still a rule rather than a card");
  if (/^\.term-sec\{[^}]*var\(--card-radius\)/m.test(termSrc)) say("the outline made a card of every section, which is the whole quarter in cards");
  // A white card on a white panel is an invisible card, so the outline stands
  // on the page surface the way the class site does.
  if (/^\.term\{[^}]*background:#fff/m.test(termSrc)) say("the outline is white, so a white card on it has nothing to read against");
}

// A photo on the wall. Andrew, 2026-09-22: "take the image, make it huge and
// out of focus, and use that as the background instead", and, on the caption
// that used to sit over it, "if i have an image, all i want is the image."
{
  const say = (m) => { console.error("  FAIL  photo: " + m); failedEarly++; };
  const photo = { type: "slide", template: "image", image: "https://e.com/theo.jpg", title: "Theo", label: "Theo" };
  const wall = renderToString(<RoomSlide slide={photo} ground="slate" fit />);

  // Two copies of one file: the backdrop, blown up and out of focus, and the
  // picture itself, whole.
  const copies = (wall.match(/https:\/\/e\.com\/theo\.jpg/g) || []).length;
  if (copies !== 2) say("a photo draws " + copies + " copies of the file, not two");
  if (!wall.includes("blur(44px)")) say("the backdrop is in focus");
  if (!wall.includes("object-fit:contain")) say("the photo itself is not whole");
  if (!wall.includes("object-fit:cover")) say("the backdrop does not fill the screen");
  // The blur fades out at the edge of what it blurs, so the backdrop has to
  // hang outside the frame or the screen gets a halo round the outside.
  if (!wall.includes("width:130%")) say("the backdrop is not blown up past the edges, so the blur will show a halo");

  // Nothing is written over a photo, on either path to the wall.
  if (wall.includes("Theo")) say("a photo on the wall carries words over it");
  const wallCast = renderToString(<CastContent config={cfg0} plan={{}} data={{}}
    cast={{ type: "media", media: "image", src: "https://e.com/shot.jpg", title: "The billboard on 101" }} />);
  if (wallCast.includes("The billboard on 101")) say("a photo cast as a file still carries its headline in the corner");
  if (!wallCast.includes("blur(44px)")) say("a photo cast as a file draws differently from a photo on a row");

  // The photo takes the wall itself. The stage is 16:9 and a projector is
  // whatever it is, so boxing the photo in the stage and the stage on the
  // wall letterboxes it twice. A thumbnail keeps the stage, being 16:9 itself.
  if (wall.includes("width:1280px")) say("a photo is boxed inside the stage instead of taking the wall");
  if (!renderToString(<RoomSlide slide={photo} ground="slate" />).includes("width:1280px")) say("a photo's thumbnail lost the 16:9 stage");
}

// A note with a file plays as slides behind one button: the headline, the
// clip, then the question. The rule that turns a block into those slides, and
// the rule that says which slide is up, are checked here without a screen.
{
  const clip = { kind: "video", src: "https://e.com/clip.mov", name: "clip.mov", size: 12345678 };
  const withAsk = { title: "The ad", headline: "The ad ran twice in one break.", media: clip, ask: "Who was that for?" };
  const noAsk = { title: "The ad", headline: "The ad ran twice in one break.", media: clip, ask: "" };
  const plain = { title: "The ad", headline: "The ad ran twice in one break." };
  const s3 = mediaSteps(withAsk, withAsk.headline, "Open");
  const s2 = mediaSteps(noAsk, noAsk.headline, "Open");
  if (!s3 || s3.length !== 3) { console.error("  FAIL  media: a note with a clip and a question plays as " + (s3 ? s3.length : "no") + " slides, not three"); failedEarly++; }
  if (!s2 || s2.length !== 2) { console.error("  FAIL  media: a note with a clip and no question plays as " + (s2 ? s2.length : "no") + " slides, not two"); failedEarly++; }
  if (mediaSteps(plain, plain.headline, "Open") !== null) { console.error("  FAIL  media: a note with no file got slides"); failedEarly++; }
  if (s3 && s3[1].payload.type !== "media") { console.error("  FAIL  media: the second slide is " + s3[1].payload.type + ", not the clip"); failedEarly++; }
  if (s3 && s3[2].payload.title !== "Who was that for?") { console.error("  FAIL  media: the question slide lost the question"); failedEarly++; }
  if (s3 && !s3.every(st => st.payload.label === withAsk.headline)) { console.error("  FAIL  media: the slides do not share a label, so the row would not read as live"); failedEarly++; }
  if (liveStep(s3 && s3[1].payload, withAsk.headline) !== 1) { console.error("  FAIL  media: the clip slide is up and the row does not know"); failedEarly++; }
  if (liveStep({ type: "quote", label: "something else" }, withAsk.headline) !== -1) { console.error("  FAIL  media: another row's cast counted as this row's"); failedEarly++; }
  if (liveStep(null, withAsk.headline) !== -1) { console.error("  FAIL  media: an idle wall counted as live"); failedEarly++; }
  if (mediaKind("video/quicktime") !== "video" || mediaKind("audio/m4a") !== "audio" || mediaKind("application/pdf") !== "pdf") { console.error("  FAIL  media: a MIME type was filed under the wrong kind"); failedEarly++; }
  // A document dropped on the day: Office files by type, a Keynote by its
  // name alone (the browser hands over no type), and an unknown kind is a
  // file rather than a refusal.
  const kinds = [
    [mediaKind("application/vnd.openxmlformats-officedocument.presentationml.presentation", "talk.pptx"), "deck"],
    [mediaKind("", "talk.key"), "deck"],
    [mediaKind("application/msword", "handout.doc"), "doc"],
    [mediaKind("text/csv", "grades.csv"), "sheet"],
    [mediaKind("application/zip", "bundle.zip"), "file"],
    [mediaKind("", "mystery"), ""],
  ];
  kinds.forEach(([got, want]) => { if (got !== want) { console.error("  FAIL  media: a document was filed as " + JSON.stringify(got) + ", not " + want); failedEarly++; } });
  const office = viewUrl({ kind: "deck", src: "https://e.com/talk.pptx", name: "talk.pptx" });
  if (!/^https:\/\/view\.officeapps\.live\.com\/.*talk\.pptx/.test(office)) { console.error("  FAIL  media: a deck has no viewer: " + office); failedEarly++; }
  if (viewUrl({ kind: "pdf", src: "https://e.com/a.pdf", name: "a.pdf" }) !== "https://e.com/a.pdf") { console.error("  FAIL  media: a PDF does not show as itself"); failedEarly++; }
  if (viewUrl({ kind: "deck", src: "https://e.com/talk.key", name: "talk.key" }) !== "") { console.error("  FAIL  media: a Keynote file was given a viewer it has no way to use"); failedEarly++; }
  const deckSteps = mediaSteps({ title: "The deck", media: { kind: "deck", src: "https://e.com/talk.pptx", name: "talk.pptx" } }, "", "");
  if (!deckSteps || deckSteps[1].payload.media !== "deck" || !deckSteps[1].payload.view) { console.error("  FAIL  media: a deck's slide has no viewer on it"); failedEarly++; }
  // The path a file lands at: class, month, stamp, the file's own name cleaned
  // up, and nothing Supabase would refuse.
  const path = pathFor({ classId: "comm118", name: "Screen Recording 2026-09-04 at 8.12.03 PM.mov", now: new Date("2026-09-04T20:12:03Z") });
  if (!/^comm118\/2026-09\/[a-z0-9]+-screen-recording-2026-09-04-at-8\.12\.03-pm\.mov$/.test(path)) { console.error("  FAIL  media: the upload path came out as " + path); failedEarly++; }

  const row = (step) => (
    <Castable num={3} kind="Note" kindColor="#646b75" title="The ad" claim={withAsk.headline} accent="#7c3aed"
      live={step >= 0} onCast={noop} onDismiss={noop} onSaveClaim={noop} onTick={noop}
      steps={s3} step={step} onStep={noop} />
  );
  cases.push(["Flow row with a clip, not live", row(-1), "→"]);
  cases.push(["Flow row with a clip, headline up, offers the clip", row(0), "Clip →"]);
  cases.push(["Flow row with a clip, clip up, offers the question", row(1), "Question →"]);
  cases.push(["Flow row with a clip, question up, nothing left to offer", row(2), "Take it back down"]);
}

// Every variable a token reads has to be defined at the root of the app, or a
// surface that never mounts a theme draws with nothing: no greys, no borders,
// a white button on a white header. That is how the dashboard and the
// repository looked for a week.
{
  const tokensSrc = readFileSync(new URL("../src/engine/tokens.js", import.meta.url), "utf8");
  const used = [...new Set([...tokensSrc.matchAll(/var\((--[a-z0-9-]+)\)/g)].map(m => m[1]))];
  const base = baseCSS();
  const missing = used.filter(v => !base.includes(v + ":"));
  if (missing.length) { console.error("  FAIL  tokens: read at the root but never defined there: " + missing.join(", ")); failedEarly++; }
  if (!/^:root\{/.test(base)) { console.error("  FAIL  tokens: the base block is not on :root"); failedEarly++; }
}

// The roster, pasted. Commas or tabs, a header row, "Last, First" from a
// registrar export, and a merge that never changes an id.
{
  const csv = "Name,Email,Section\nDan Patry, dpatry@scu.edu, 8:00\nJoe Hanna,jhanna@scu.edu\n\n";
  const rows = parseRoster(csv);
  if (rows.length !== 2) { console.error("  FAIL  roster: " + rows.length + " rows out of two, the header or the blank line got in"); failedEarly++; }
  if (rows[0]?.name !== "Dan Patry" || rows[0]?.email !== "dpatry@scu.edu" || rows[0]?.section !== "8:00") { console.error("  FAIL  roster: the first row read as " + JSON.stringify(rows[0])); failedEarly++; }
  const tsv = parseRoster("Hanna, Joe\tjhanna@scu.edu");
  if (tsv[0]?.name !== "Joe Hanna") { console.error("  FAIL  roster: a registrar's Last, First came out as " + JSON.stringify(tsv[0]?.name)); failedEarly++; }
  const emailOnly = parseRoster("someone@scu.edu");
  if (emailOnly.length !== 1 || emailOnly[0].email !== "someone@scu.edu") { console.error("  FAIL  roster: an email on its own was dropped"); failedEarly++; }
  const before = [{ id: "joe-hanna", name: "Joe Hanna", from: "", goals: "" }, { id: "dan-patry", name: "Dan Patry", from: "", goals: "" }];
  const merged = mergeRoster(before, rows);
  if (merged.added !== 0 || merged.updated !== 2) { console.error("  FAIL  roster: merging two known students added " + merged.added + " and updated " + merged.updated); failedEarly++; }
  if (merged.students.find(s => s.name === "Joe Hanna")?.id !== "joe-hanna") { console.error("  FAIL  roster: a merge changed a student's id"); failedEarly++; }
  if (merged.students.find(s => s.name === "Joe Hanna")?.email !== "jhanna@scu.edu") { console.error("  FAIL  roster: the email did not land on the student"); failedEarly++; }
  const again = mergeRoster(merged.students, parseRoster("Kirellos Zamary, kzamary@scu.edu"));
  if (again.added !== 1 || again.students.length !== 3) { console.error("  FAIL  roster: a new student was not added"); failedEarly++; }
  const byEmail = mergeRoster(merged.students, parseRoster("J. Hanna, jhanna@scu.edu, 10:30"));
  if (byEmail.added !== 0 || byEmail.students.find(s => s.id === "joe-hanna")?.section !== "10:30") { console.error("  FAIL  roster: a row with a known email and a different name made a duplicate"); failedEarly++; }
  if (!/^[1-9]\d{5}$/.test(makeCode())) { console.error("  FAIL  logins: a code came out as " + makeCode()); failedEarly++; }
  if (!looksLikeEmail("a@b.co") || looksLikeEmail("not an email")) { console.error("  FAIL  logins: the email check is wrong"); failedEarly++; }
  cases.push(["Roster sheet, empty", <RosterSheet students={[]} accent="#7c3aed" onSave={noop} />, "Paste the list below"]);
  cases.push(["Roster sheet, with students and sections", <RosterSheet students={merged.students} accent="#7c3aed" onSave={noop} sections />, "jhanna@scu.edu"]);
}

// Where a signed-in person goes. The roster answers by email: one class goes
// there, two classes pick, no class is told, and the instructor gets the
// front page whatever the rosters say.
{
  const c118 = { id: "comm118", path: "/comm118" }, c3 = { id: "comm3", path: "/comm3" };
  const rosters = [
    { cls: c118, students: [{ id: "a", name: "A", email: "a@scu.edu" }, { id: "b", name: "B", email: "b@scu.edu" }] },
    { cls: c3, students: [{ id: "b3", name: "B", email: "B@scu.edu" }] },
  ];
  const one = whereTo("a@scu.edu", rosters);
  if (one.kind !== "student" || one.path !== "/comm118") { console.error("  FAIL  login: a student in one class went to " + JSON.stringify(one)); failedEarly++; }
  const two = whereTo("b@scu.edu", rosters);
  if (two.kind !== "pick" || two.classes.length !== 2) { console.error("  FAIL  login: a student in two classes got " + JSON.stringify(two)); failedEarly++; }
  const none = whereTo("z@scu.edu", rosters);
  if (none.kind !== "nobody") { console.error("  FAIL  login: a stranger got " + JSON.stringify(none)); failedEarly++; }
  const me = whereTo("AndrewIshak@gmail.com", rosters);
  if (me.kind !== "instructor" || me.path !== "/") { console.error("  FAIL  login: the instructor got " + JSON.stringify(me)); failedEarly++; }
  if (studentFor("B@SCU.EDU", rosters[0].students)?.id !== "b") { console.error("  FAIL  login: the roster lookup is case-sensitive"); failedEarly++; }
  cases.push(["The sign-in page", <LoginPage />, "Email me a code"]);
}

// Grade view: cards sorted into columns, released all at once, taken back
// all at once. The logic is pure, so the shape of a release is asserted
// here, and both surfaces render.
{
  const say = (m) => { console.error("  FAIL  grade view: " + m); failedEarly++; };
  const cfg = { ...cfg0, profileTask: null, assignments: [{ id: "ex1", title: "Exercise 1", weight: 50, due: "Sep 3" }, { id: "ex2", title: "Exercise 2", weight: 50, due: "Sep 10" }],
    students: [{ name: "Ada Lovelace" }, { name: "Bob Ross" }, { name: "Cy Twombly" }] };
  const sub = { id: "s1", ts: 1, type: "submission", link: "https://docs.google.com/x", text: "" };
  let d = { assignments: cfg.assignments, students: cfg.students, assignmentLog: { ex1: { "Ada Lovelace": [sub], "Bob Ross": [sub] } } };
  d = placeCard(d, "ex1", "Ada Lovelace", "exceptional", 10);
  d = placeCard(d, "ex1", "Bob Ross", "incomplete", 10);
  d = writeCard(d, "ex1", "Ada Lovelace", { comment: "Sharp work.\n\nKeep going.", note: "mine" }, 11);
  // Nothing reaches a student before release.
  if (computeGrade(cfg, d, "Ada Lovelace").pct != null) say("a sorted card counted before release");
  if (unseenGrades(cfg, d, "Ada Lovelace").length) say("a deck card showed before release");
  d = releasePatch(d, "ex1", 20);
  const ada = d.assignmentLog.ex1["Ada Lovelace"];
  const g = ada[ada.length - 1];
  if (ada[0] !== sub) say("release lost the submission");
  if (g.type !== "grade" || g.letter !== "A" || g.score !== 100 || g.bucket !== "exceptional") say("exceptional did not release as an A worth 100: " + JSON.stringify(g));
  if (!g.html || !g.html.includes("<p>Sharp work.</p>")) say("the comment did not ride on the grade: " + g.html);
  if (g.html.includes("mine")) say("the private note reached the student");
  // A comment's markup: a blank line is a paragraph, a line that starts with
  // - or – is a bullet, **words** are bold, a bare link is a link, and <
  // stays harmless. The plain-text preview reads the bullets back.
  {
    const rich = toHtml("Nice work.\n\n**What worked**\n- The first image\n– The map <3\n\nKeep going https://x.y/z.");
    const want = "<p>Nice work.</p><p><strong>What worked</strong></p><ul><li>The first image</li><li>The map &lt;3</li></ul>"
      + "<p>Keep going <a href=\"https://x.y/z\" target=\"_blank\" rel=\"noreferrer\">https://x.y/z</a>.</p>";
    if (rich !== want) say("comment markup: " + rich);
    if (htmlToText(rich) !== "Nice work.\n\nWhat worked\n\n– The first image\n– The map <3\n\nKeep going https://x.y/z.") say("comment back to text: " + JSON.stringify(htmlToText(rich)));
    if (toHtml("One line\nTwo line") !== "<p>One line<br>Two line</p>") say("a single newline is no longer a line break");
  }
  if (computeGrade(cfg, d, "Ada Lovelace").pct !== 100) say("the average did not take the released grade");
  const bob = computeGrade(cfg, d, "Bob Ross");
  if (bob.pct !== 0 || bob.rows[0].letter !== "Incomplete") say("an Incomplete did not count as a zero: " + JSON.stringify(bob));
  if (d.assignmentLog.ex1["Cy Twombly"]) say("an unsorted student got a log entry");
  const deck = unseenGrades(cfg, d, "Ada Lovelace");
  if (deck.length !== 1 || deck[0].letter !== "A" || !deck[0].comment.startsWith("Sharp")) say("the deck card is wrong: " + JSON.stringify(deck));
  if (unseenGrades(cfg, markSeen(d, "ex1", "Ada Lovelace", 30), "Ada Lovelace").length) say("Got it did not clear the deck card");
  // A student's Got it has to land on the class row: the plan row refuses
  // them, and a stamp that never lands brings the card back on every visit.
  {
    const seen = markSeen(d, "ex1", "Ada Lovelace", 30);
    for (const k of Object.keys(seen)) if (seen[k] !== d[k] && PLAN_KEYS.has(k)) say("Got it on a grade writes " + k + ", which a student may not write");
    const soon = { ...cfg, assignments: [{ id: "due1", title: "Soon", due: new Date(Date.now() + 3600000).toLocaleDateString("en-US", { month: "short", day: "numeric" }), dueTime: "11:59 PM" }] };
    const gone = dismissDue({}, soon.assignments[0], "Ada Lovelace", 30);
    for (const k of Object.keys(gone)) if (PLAN_KEYS.has(k)) say("Got it on a due card writes " + k + ", which a student may not write");
    if (dueSoon(soon, gone, "Ada Lovelace").length) say("a dismissed due card came back");
  }
  if (changedSinceRelease(d.gradeBoard.ex1)) say("a fresh release reads as changed");
  const moved = placeCard(d, "ex1", "Ada Lovelace", "b", 40);
  if (!changedSinceRelease(moved.gradeBoard.ex1)) say("moving a card after release does not read as changed");
  const again = releasePatch(moved, "ex1", 50);
  const adaAgain = again.assignmentLog.ex1["Ada Lovelace"];
  if (adaAgain.filter(e => e.type === "grade").length !== 1 || adaAgain[adaAgain.length - 1].letter !== "B") say("releasing again stacked a second grade");
  const hid = hidePatch(again, "ex1");
  if (hid.assignmentLog.ex1["Ada Lovelace"].length !== 1 || hid.assignmentLog.ex1["Ada Lovelace"][0] !== sub) say("hide did not take the grade back, or took the submission");
  if (hid.gradeBoard.ex1.cards["Ada Lovelace"].bucket !== "b") say("hide unsorted the board");
  if (computeGrade(cfg, hid, "Ada Lovelace").pct != null) say("a hidden grade still counts");
  if (BUCKETS.find(b => b.id === "exceptional").letter !== "A") say("exceptional shows as something other than A");

  // A grade is sent once. Andrew, 2026-09-15: release, grade more, release
  // again, and the students who already had theirs get no second card unless
  // the letter or the comment changed.
  {
    let r = releasePatch(d, "ex1", 20);                       // Ada A with a comment, Bob Incomplete
    r = markSeen(r, "ex1", "Ada Lovelace", 25);
    r = markSeen(r, "ex1", "Bob Ross", 25);
    const adaEvent = r.assignmentLog.ex1["Ada Lovelace"].slice(-1)[0];
    r = placeCard(r, "ex1", "Cy Twombly", "b", 30);             // grade one more
    r = writeCard(r, "ex1", "Bob Ross", { note: "private" }, 31); // a note only Andrew sees
    const counts = releaseCounts(r, "ex1");
    if (counts.new !== 1 || counts.changed !== 0 || counts.same !== 2) say("the next release counts the wrong students: " + JSON.stringify(counts));
    r = releasePatch(r, "ex1", 40);
    if (r.assignmentLog.ex1["Ada Lovelace"].slice(-1)[0] !== adaEvent) say("a second release rewrote a grade that had not changed");
    if (unseenGrades(cfg, r, "Ada Lovelace").length) say("a second release brought back a card the student had already read");
    if (unseenGrades(cfg, r, "Bob Ross").length) say("a change to the private note brought the card back");
    if (unseenGrades(cfg, r, "Cy Twombly").length !== 1) say("the newly graded student got no card");
    if (changedSinceRelease(r.gradeBoard.ex1, r, "ex1")) say("a release with nothing left to send reads as changed");
    // A new comment is a change.
    let c = writeCard(r, "ex1", "Bob Ross", { comment: "Finish the second half." }, 50);
    if (unseenGrades(cfg, c, "Bob Ross").length) say("an unreleased comment reached the deck");
    if (!changedSinceRelease(c.gradeBoard.ex1, c, "ex1")) say("a new comment does not read as changed");
    c = releasePatch(c, "ex1", 60);
    const bobCard = unseenGrades(cfg, c, "Bob Ross");
    if (bobCard.length !== 1 || !bobCard[0].comment.includes("second half")) say("a changed comment did not bring the card back: " + JSON.stringify(bobCard));
    if (unseenGrades(cfg, c, "Ada Lovelace").length) say("releasing Bob's comment brought Ada's card back");
    // A comment on the assignment is a comment on the grade: the card comes
    // back with the comment on it, and only for that student.
    const commented = { ...r, assignmentLog: { ...r.assignmentLog, ex1: { ...r.assignmentLog.ex1,
      "Ada Lovelace": [...r.assignmentLog.ex1["Ada Lovelace"], { id: "c9", ts: 55, type: "comment", from: "instructor", html: "<p>One more thing.</p>" }] } } };
    const adaMore = unseenGrades(cfg, commented, "Ada Lovelace");
    if (adaMore.length !== 1 || adaMore[0].more?.[0]?.text !== "One more thing.") say("a comment posted on the assignment did not bring the grade card back: " + JSON.stringify(adaMore));
    if (unseenGrades(cfg, markSeen(commented, "ex1", "Ada Lovelace", 56), "Ada Lovelace").length) say("Got it on a commented card did not clear the card");
    if (unseenGrades(cfg, commented, "Bob Ross").length) say("a comment to Ada brought Bob's card back");
    const withStudentNote = { ...r, assignmentLog: { ...r.assignmentLog, ex1: { ...r.assignmentLog.ex1,
      "Ada Lovelace": [...r.assignmentLog.ex1["Ada Lovelace"], { id: "c8", ts: 55, type: "comment", from: "student", text: "Thanks" }] } } };
    if (unseenGrades(cfg, withStudentNote, "Ada Lovelace").length) say("the student's own comment brought their card back");
    // A card moved and not released yet: the deck shows what was sent.
    const early = placeCard(markSeen(r, "ex1", "Cy Twombly", 45), "ex1", "Cy Twombly", "a", 46);
    const unseenCy = unseenGrades(cfg, placeCard(r, "ex1", "Cy Twombly", "a", 46), "Cy Twombly");
    if (unseenCy.length !== 1 || unseenCy[0].letter !== "B") say("the deck showed a letter that was never released: " + JSON.stringify(unseenCy));
    if (unseenGrades(cfg, early, "Cy Twombly").length) say("a moved card that was not released came back as a card");
    // Hide and release the same grades again: no second card.
    const back = releasePatch(hidePatch(r, "ex1"), "ex1", 70);
    if (unseenGrades(cfg, back, "Ada Lovelace").length) say("hide then release brought back a card the student had read");
    if (computeGrade(cfg, back, "Ada Lovelace").pct !== 100) say("hide then release did not put the grade back");
  }
  // Both surfaces render, on the board just built.
  warmClassData(cfg.storageKey, again);
  try {
    const html = renderToString(<GradeView config={cfg} />);
    ["Not sorted yet", "Cy Twombly", "Hide grades", "Open Cy Twombly", "Incomplete"].forEach(t => { if (!html.includes(t)) say("the page never showed " + JSON.stringify(t)); });
  } catch (err) { say("the page threw: " + err.message); }
  try {
    const deckCard = unseenGrades(cfg, again, "Ada Lovelace")[0];
    if (!deckCard.link || !deckCard.means || !deckCard.gradedAt || !deckCard.submittedAt) say("the deck card is missing the file, the meaning or a time: " + JSON.stringify(deckCard));
    const html = renderToString(<GradeDeck config={cfg} items={[deckCard]} onSeen={noop} onDone={noop} onMeeting={noop} />);
    // One sentence and a way through, and nothing else.
    ["Exercise 1", "has been evaluated", "Got it", "Open the challenge"].forEach(t => { if (!html.includes(t)) say("the deck never showed " + JSON.stringify(t)); });
    ["Sharp work.", "room to sharpen", "Open your file", "Graded "].forEach(t => { if (html.includes(t)) say("the deck is still carrying " + JSON.stringify(t)); });
    const nothingIn = renderToString(<GradeDeck config={cfg} items={[{ ...deckCard, letter: "Incomplete", bucket: "incomplete", link: "", submittedAt: null }]} onSeen={noop} onDone={noop} onMeeting={noop} />).replace(/<!-- -->/g, "");
    if (!/You didn&#x27;t submit your <strong>[^<]*<\/strong>\.|You didn't submit your <strong>[^<]*<\/strong>\./.test(nothingIn) || nothingIn.includes("grade of 0")) say("a challenge with nothing turned in does not say so on the card");
    if (!html.includes('/challenges/ex1"')) say("Open the assignment does not point at the assignment itself");
    // The calendar is not a button here any more: a rough grade sends the
    // link into the challenge's conversation when it is released.
    const withCal = renderToString(<GradeDeck config={{ ...cfg, instructor: { name: "Andrew Ishak", schedulingLink: "https://calendly.com/x" } }} items={[deckCard]} onSeen={noop} onDone={noop} />);
    if (withCal.includes("https://calendly.com/x")) say("the grade card still carries the calendar");
    const rough = releasePatch(placeCard(d, "ex1", "Bob Ross", "d", 70), "ex1", 80, { meetingLink: "https://calendly.com/x" });
    const auto = (rough.assignmentLog.ex1["Bob Ross"] || []).slice(-1)[0];
    if (!auto || auto.type !== "comment" || auto.from !== "instructor" || !auto.auto || !auto.text.includes("make a meeting with Dr. Ishak") || !auto.text.includes("https://calendly.com/x")) {
      say("a D does not send the meeting link into the conversation: " + JSON.stringify(auto)); }
    const fine = releasePatch(placeCard(d, "ex1", "Bob Ross", "a", 70), "ex1", 80, { meetingLink: "https://calendly.com/x" });
    if ((fine.assignmentLog.ex1["Bob Ross"] || []).some(e => e.auto)) say("an A sends the meeting link too");
    // Appreciating a message answers it.
    const asked2 = { ...d, assignmentLog: { ...d.assignmentLog, ex1: { ...d.assignmentLog.ex1,
      "Cy Twombly": [{ id: "q1", ts: 90, type: "comment", from: "student", text: "Is the deadline firm?" }] } } };
    if (!waitingOn(asked2, cfg.assignments).find(r => r.id === "ex1")?.messages) say("a student message is not waiting");
    const liked = appreciatePatch(asked2, "ex1", "Cy Twombly", "q1", "instructor");
    if (waitingOn(liked, cfg.assignments).find(r => r.id === "ex1")?.messages) say("an appreciated message is still waiting");
    if (liked.assignmentLog.ex1["Cy Twombly"][0].appreciatedBy !== "instructor") say("Appreciate did not mark the message");
  } catch (err) { say("the deck threw: " + err.message); }
  // Due inside 48 hours with nothing turned in: one card, dismissed once.
  {
    const now = new Date(2026, 8, 25, 12, 0).getTime();          // Fri Sep 25, noon
    const asgs = [
      { id: "sun", title: "Framing exercise", due: "Sep 27", dueTime: "11:59 PM" },   // Sun night, 60 hours out
      { id: "sat", title: "Short piece", due: "Sep 26", dueTime: "11:59 PM" },        // 36 hours out
      { id: "fri", title: "Pre-production", due: "Sep 25", dueTime: "5:00 PM" },      // 5 hours out
      { id: "gone", title: "Last week", due: "Sep 24", dueTime: "11:59 PM" },         // past
      { id: "done", title: "Handed in", due: "Sep 26", dueTime: "" },
    ];
    const dd = { assignments: asgs, assignmentLog: { done: { "Ada Lovelace": [sub] } } };
    if (deadlineOf("Sep 25", "5:00 PM") !== new Date(2026, 8, 25, 17, 0, 59).getTime()) say("5:00 PM does not read as five in the evening");
    if (deadlineOf("Sep 25", "12:00 AM") !== new Date(2026, 8, 25, 0, 0, 59).getTime()) say("12:00 AM does not read as midnight");
    const ids = dueSoon(cfg, dd, "Ada Lovelace", now).map(a => a.id).join(",");
    if (ids !== "sat,fri") say("the due-soon cards are for the wrong assignments: " + ids);
    const dismissed = dismissDue(dd, asgs[1], "Ada Lovelace", now);
    if (dueSoon(cfg, dismissed, "Ada Lovelace", now).map(a => a.id).join(",") !== "fri") say("Got it did not dismiss the due card");
    // Bob turned nothing in, so he also gets a card for the one Ada handed in.
    if (dueSoon(cfg, dismissed, "Bob Ross", now).map(a => a.id).join(",") !== "sat,fri,done") say("one student's dismissal hid another student's card");
    const moved = { ...dismissed, assignments: asgs.map(a => a.id === "sat" ? { ...a, due: "Sep 27", dueTime: "9:00 AM" } : a) };
    if (!dueSoon(cfg, moved, "Ada Lovelace", now).some(a => a.id === "sat")) say("a deadline moved after a dismissal never brought the card back");
    try {
      const html = renderToString(<DueDeck config={cfg} items={[asgs[1], asgs[2]]} onDismiss={noop} onOpen={noop} onDone={noop} />).replace(/<!-- -->/g, "");
      ["Short piece", "Got it", "Go to My Work", "1 of 2"].forEach(t => { if (!html.includes(t)) say("the due card never showed " + JSON.stringify(t)); });
    } catch (err) { say("the due card threw: " + err.message); }
  }

  // The Next class hero: the day, the time for this student's sitting, the
  // room, the day's title, that day's readings and games, and a day with no
  // meeting in the room says so.
  {
    const hcfg = { ...cfg, path: "/comm3", desc: "MWF 8:00 to 9:05 am and 10:30 to 11:35 am · Vari 133",
      meets: [{ label: "8:00", start: "08:00", end: "09:05" }, { label: "10:30", start: "10:30", end: "11:35" }] };
    const hdata = {
      schedule: [{ id: "w1", topic: "Framing", dates: ["Sep 21", "Sep 23"], items: [
        { id: "r1", type: "reading", title: "Katrina captions", url: "https://www.nytimes.com/k", date: "Wed" },
        { id: "r2", type: "reading", title: "A Monday reading", url: "https://x.com/m", date: "Mon" },
      ] }],
      dayPlans: {
        "Sep 21": { title: "What makes something a story at all?" },
        "Sep 23": { title: "Same event, different stories", slots: { a: { items: [{ id: "g", gameId: "x", text: "Week 1" }, { id: "h", feature: "Headlines" }] } } },
      },
    };
    const mon = new Date(2026, 8, 21, 12, 0).getTime();     // Monday after both sittings end
    const f = nextClassFacts(hcfg, hdata, () => null, "10:30", mon);
    if (!f || f.date !== "Sep 23" || f.weekday !== "Wednesday") say("the hero is not on the next class after today's sittings end: " + JSON.stringify(f));
    else {
      if (f.time !== "10:30 to 11:35 am") say("a student in the 10:30 section sees the wrong time: " + f.time);
      if (f.location !== "Vari 133") say("the hero has no room: " + f.location);
      if (f.title !== "Same event, different stories") say("the hero shows the wrong title: " + f.title);
      if (f.readings.map(r => r.title).join("|") !== "Katrina captions") say("the hero shows the wrong readings: " + JSON.stringify(f.readings));
    }
    if (nextClassFacts(hcfg, hdata, () => null, "", new Date(2026, 8, 21, 8, 30).getTime())?.date !== "Sep 21") say("the hero skipped today while class was still on");
    if (timeText({ start: "11:00", end: "12:05" }) !== "11:00 am to 12:05 pm") say("a sitting across noon reads wrong: " + timeText({ start: "11:00", end: "12:05" }));
    try {
      // The card Andrew drew on 2026-09-20: the day, the time and the room,
      // his note, the readings counted, and the full schedule. Everything the
      // sketch left out is checked for by its absence, because the reason it
      // came off is that the card was doing the schedule's job.
      const realNow = Date.now;
      const withNote = { ...hdata, dayPlans: { ...hdata.dayPlans, "Sep 23": { ...hdata.dayPlans["Sep 23"], studentNote: "Bring the Katrina photo." } } };
      const hcfgD = { ...hcfg, directionsUrl: "https://maps.example/vari" };
      Date.now = () => mon;
      const plain = renderToString(<NextClassHero config={hcfgD} data={hdata} blockOf={() => null} section="" onOpen={noop} seat={{}} />).replace(/<!-- -->/g, "");
      const full = renderToString(<NextClassHero config={hcfgD} data={withNote} blockOf={() => null} section="" onOpen={noop} seat={{}} />).replace(/<!-- -->/g, "");
      const edit = renderToString(<NextClassHero config={hcfgD} data={withNote} blockOf={() => null} section="" onOpen={noop} seat={{}} instructor update={noop} />).replace(/<!-- -->/g, "");
      const off = { ...hdata, dayPlans: Object.fromEntries(Object.entries(hdata.dayPlans).map(([k, pl]) => [k, { ...pl, noMeeting: true }])) };
      const none = renderToString(<NextClassHero config={hcfgD} data={off} blockOf={() => null} section="" onOpen={noop} seat={{}} />).replace(/<!-- -->/g, "");
      const many = { ...hdata, schedule: [{ ...hdata.schedule[0], items: ["a", "b", "c"].map(x => ({ id: x, libId: x, type: "reading", title: "Reading " + x.toUpperCase(), url: "https://x.test/" + x, date: "Wed" })) }] };
      const three = renderToString(<NextClassHero config={hcfg} data={many} blockOf={() => null} section="" onOpen={noop} seat={{}} />).replace(/<!-- -->/g, "");
      Date.now = realNow;
      // What the card says. The reader here is in no sitting, which is Andrew
      // looking at his own class page: he gets the room and no time, because
      // one of two times is wrong for most of the class. Andrew, 2026-09-20:
      // "with two sections of comm 3, the next class listed is 10:30 to 11:35.
      // why? ... maybe we don't mention the time for comm 3."
      ["Wednesday, September 23", "Same event, different stories"].forEach(t => {
        if (!plain.includes(t)) say("the card does not say " + JSON.stringify(t)); });
      // The time and the room came off the card on 2026-09-21: "remove the time
      // and location for class from the hero." They do not change from week to
      // week, and the card is for what does. The facts still carry them, and a
      // student in a sitting still gets their own time out of them, which is
      // what the two sittings rule is about.
      if (/\d:\d\d to \d/.test(plain)) say("the card still tells the reader the time");
      if (plain.includes("Vari 133")) say("the card still tells the reader the room");
      {
        const mine = nextClassFacts(hcfgD, hdata, () => null, "10:30", mon);
        if (mine.time !== "10:30 to 11:35 am") say("a student in a sitting is not told their own time: " + mine.time);
        if ((mine.time || "").includes("8:00")) say("a student is given the other sitting's time");
        if (nextClassFacts(hcfgD, hdata, () => null, "", mon).time) say("a reader in no sitting is given a time anyway");
      }
      if (!plain.includes("1 reading") || plain.includes("1 readings")) say("one reading does not read as one: " + plain.slice(plain.indexOf("reading") - 40, plain.indexOf("reading") + 20));
      if (!three.includes("3 readings")) say("the card does not count the readings");
      if (!plain.includes("Full schedule")) say("the card has no way to the full schedule");
      if (!plain.includes("background:var(--surface-card)") || !plain.includes("border:2px solid var(--ca-accent)")) say("the hero lost its white ground or the class colour around it");
      // The note, his side and theirs.
      if (!full.includes("Bring the Katrina photo.") || full.indexOf("Bring the Katrina photo.") > full.indexOf("reading")) say("the note to students is not above the ways on");
      if (plain.includes("Note to students")) say("a student sees a note box with no note in it");
      // The box lives behind the label now, both ways, so his side of the card
      // is the label and the note he has written rather than a box on a day he
      // has nothing to say. See the front page block below.
      if (!edit.includes("Note to students")) say("the instructor has no way to the note on the front page");
      if (edit.includes("<textarea")) say("the note box is open before he asks for it");
      // And what came off it, which stays off.
      [["Directions", plain], ["maps.example", plain], ["Week 1", plain], ["Drew&#x27;s Pick", plain], ["No in-person meeting", none]].forEach(([t, where]) => {
        if (where.includes(t)) say("the card is showing " + JSON.stringify(t) + " again"); });
      // No class sends students anywhere by a Directions link until the link is right.
      [comm118Cfg, comm3Cfg].forEach(c => { if (c.directionsUrl) say(c.code + " has a Directions link again; the last one landed on Varsi Hall"); });
      // The count is the link, and it lands on that day of the schedule.
      // Andrew, 2026-09-20: "when you click, it goes to the TOP of that day
      // on the schedule." The anchor the card aims at and the anchor the
      // schedule writes are the same string, or the link goes nowhere.
      const appSrc = readFileSync(new URL("../src/engine/ClassApp.jsx", import.meta.url), "utf8");
      if (!appSrc.includes('go("schedule/" + daySlug(date))')) say("the readings count does not open the schedule at that day");
      if (dayAnchor("Sep 23") !== "day-" + daySlug("Sep 23")) say("the schedule's anchor and the address spell the day differently: " + dayAnchor("Sep 23"));
      const sched = renderToString(<ScheduleDetail config={hcfg} role="student" data={hdata} update={noop} blockOf={() => null} focusDay={daySlug("Sep 23")} />);
      if (!sched.includes('id="' + dayAnchor("Sep 23") + '"')) say("the schedule has no anchor on Sep 23");
      if ((sched.match(/id="day-/g) || []).length !== 2) say("the schedule anchors something other than the first row of each day: " + JSON.stringify(sched.match(/id="day-[a-z0-9-]*"/g)));
      const pins = renderToString(<PinnedLinks data={{ pins: [{ id: "p", title: "Discussion doc", url: "https://docs.google.com/d" }] }} update={noop} seat={{}} />);
      if (!pins.includes("Discussion doc") || !pins.includes('href="https://docs.google.com/d"')) say("a pinned link does not show");
      if (renderToString(<PinnedLinks data={{}} update={noop} seat={{}} />)) say("a student with nothing pinned sees an empty Pinned box");
      if (!renderToString(<RequestForm update={noop} name="Ada" />).includes("Requests and bugs")) say("the requests and bugs form does not render");
      // Andrew's own card: the class ships one, the shared store overrides it,
      // and an empty field falls back rather than blanking the name.
      const merged = instructorOf({ instructor: { name: "Andrew Ishak", email: "aishak@scu.edu", bio: "From the config." } },
        { instructor: { name: "Dr. Andrew Ishak", bio: "", schedulingLink: "https://calendly.com/x" } });
      if (merged.name !== "Dr. Andrew Ishak" || merged.bio !== "From the config." || merged.email !== "aishak@scu.edu" || merged.schedulingLink !== "https://calendly.com/x") {
        say("the instructor's card does not merge over the class config: " + JSON.stringify(merged)); }
      const prof = renderToString(<InstructorProfile config={hcfg} shared={{}} updateShared={noop} />);
      ["Your card", "Name", "Office hours", "Calendar link", "Choose a photo"].forEach(t => { if (!prof.includes(t)) say("the profile editor has no " + JSON.stringify(t)); });
    } catch (err) { say("the home cards threw: " + err.message); }
  }

  // The first-week challenge: fill in your card. Andrew, 2026-09-17: "we make
  // it a task in the first week to fill in their info ... need all fields
  // filled. this assignment/challenge has no weight." The card is the
  // submission: every field filled and the challenge is Complete on its own.
  {
    const say = (m) => { console.error("  FAIL  card challenge: " + m); failedEarly++; };
    const N = "Sam Student";
    const pcfg = { ...cfg, path: "/comm118", profileTask: { due: "Sep 27" }, assignments: [{ id: "ex1", title: "Exercise 1", due: "Oct 4", dueTime: "11:59 PM", weight: 10 }] };
    const full = { email: "s@scu.edu", avatar: "data:image/jpeg;base64,x", about: "Me", year: "Junior", hometown: "Reno", motto: "Go", goals: "Learn", priority: "Family", strength: "Resilience" };
    const short = { profiles: { [N]: { ...full, motto: "" } } };
    const done = { profiles: { [N]: full } };
    const now = new Date(2026, 8, 22, 12).getTime();
    try {
      const list = assignmentsOf(pcfg, {});
      if (list[0]?.id !== "card" || list.length !== 2) say("the card challenge is not in front of the class's list: " + list.map(a => a.id).join(","));
      if (assignmentsOf(pcfg, { assignments: [{ id: "wc1", title: "Weekly Challenge 1" }] })[0]?.id !== "card") say("a store carrying its own list loses the card challenge");
      if (assignmentsOf({ ...pcfg, profileTask: null }, {}).length !== 1) say("a class that did not ask for it got the card challenge");
      // Deleted on the Challenges page, the store carries the mark and the
      // challenge is off, with the config line still there.
      if (assignmentsOf(pcfg, { profileTaskOff: true }).some(a => a.id === "card")) say("a class that deleted the card challenge still gets it");
      if (assignmentsOf(pcfg, { profileTaskOff: true, assignments: [{ id: "wc1", title: "Weekly Challenge 1" }] }).length !== 1) say("the mark took more than the card challenge off the list");
      if (list[0].weight !== 0 || list[0].title !== "Please tell me about yourself") say("the card challenge is not his title at no weight: " + JSON.stringify(list[0]));
      const task = list[0];
      const at = (d, t) => statusOf(pcfg, d, task, N, new Set(), t);
      if (at(short, now).state !== "open") say("one field short still reads " + at(short, now).state);
      if (at(done, now).state !== "graded" || at(done, now).letter !== "Complete") say("a filled card is not Complete: " + JSON.stringify(at(done, now)));
      const late = new Date(2026, 8, 28, 12).getTime();
      if (at(short, late).state !== "missed") say("an empty card after the deadline is not missed");
      if (at(done, late).state !== "graded") say("a filled card is missed once the deadline passes");
      if (computeGrade(pcfg, done, N).pct !== null) say("the card challenge moved the grade: " + JSON.stringify(computeGrade(pcfg, done, N)));
      if (dueSoon(pcfg, done, N, new Date(2026, 8, 27, 12).getTime()).length) say("a filled card still gets a due-soon card");
      if (!dueSoon(pcfg, short, N, new Date(2026, 8, 27, 12).getTime()).some(a => a.id === "card")) say("a card one field short gets no due-soon card");
      const page = renderToString(<AssignmentPage config={pcfg} data={short} name={N} id="card" go={noop} />);
      if (!page.includes("Your card")) say("the card challenge's page has no way to the card");
      if (page.includes("A message, a link, or both")) say("the card challenge's page still has a box to send from");
      const form = renderToString(<YouDetail config={pcfg} role="student" data={short} update={noop} asStudent={N} />);
      // The card marks everything below the line as Andrew's alone.
      const note = form.indexOf("The rest of this info is only for your instructor and is not displayed to other students.");
      if (note < 0) say("the card does not say what is only for the instructor");
      ["biggest strength as a student", "Email address", "Goals for the class", "What matters to you most?"]
        .forEach(t => { const at = form.indexOf(t); if (at < 0 || at < note) say("the card does not put " + JSON.stringify(t) + " under the instructor-only line"); });
      ["About me (this is only", "Motto (this is only", "Hometown (this is only"].forEach(t => { if (form.includes(t)) say("a field classmates see is marked private: " + t); });
    } catch (err) { say("the card challenge threw: " + err.message); }
  }

  // Messages are a card of their own on the front page. Andrew, 2026-09-17:
  // "can we move them from the bottom of the bio card to a card on the front
  // page please?" Your card keeps the profile; the thread, the thumb, Make a
  // meeting and the question moved.
  //
  // Andrew, 2026-09-20: "let's remove the got it and i'm confused buttons, and
  // go with a thumbs up ... always list my office hours underneath the
  // messaging system." A thread that already holds an I'm confused still
  // renders it; nothing new can send one.
  {
    const say = (m) => { console.error("  FAIL  messages card: " + m); failedEarly++; };
    const N = "Sam Student";
    const mcfg = { ...cfg, students: [{ name: N }] };
    const talked = { threads: { [N]: [{ id: "m1", ts: 1, from: "student", kind: "question", text: "What is framing?" }] } };
    try {
      const you = renderToString(<YouDetail config={mcfg} role="student" data={{}} update={noop} asStudent={N} />);
      if (!you.includes("Tell the class a little about yourself")) say("an empty card no longer opens on the form");
      const filled = renderToString(<YouDetail config={mcfg} role="student" update={noop} asStudent={N}
        data={{ profiles: { [N]: { firstName: "Sammy", hometown: "Folsom, CA", year: "First-year", about: "A runner." } } }} />);
      if (!filled.includes("Edit profile") || !filled.includes("Sammy Student") || !filled.includes("Folsom, CA")) say("a filled card does not show the saved profile with Edit");
      if (filled.includes("Preferred first name")) say("the card shows the preferred-name fields outside Edit");
      ["Message Dr. Ishak"].forEach(t => { if (you.includes(t)) say("Your card still carries " + JSON.stringify(t)); });
      const hcfg2 = { ...mcfg, instructor: { ...(mcfg.instructor || {}), officeHours: "Tue and Thu, 1 to 3 pm, Vari 234" } };
      const msgs = renderToString(<MessagesDetail config={hcfg2} role="student" data={talked} update={noop} asStudent={N} />);
      ["Message Dr. Ishak", "Make a meeting", "What is framing?"].forEach(t => { if (!msgs.includes(t)) say("the messages card has no " + JSON.stringify(t)); });
      // Asking moved out. One place to ask is the point of taking the ask
      // page away, and this card is for what is between the two of them.
      if (msgs.includes("I don&#x27;t understand something")) say("the messages card still has a question box");
      if (msgs.includes("Your profile")) say("the messages card carries the profile");
      // One tap, and it is a thumb rather than a word.
      ["Done<", "Got it<", "I&#x27;m confused<"].forEach(t => { if (msgs.includes(t)) say("the card still has a " + JSON.stringify(t) + " button"); });
      if (!msgs.includes('aria-label="Thumbs up"')) say("the card has no thumbs up");
      // Office hours, under every way of writing to him, and nothing where a
      // class has none written.
      if (!msgs.includes("Office hours") || !msgs.includes("Tue and Thu, 1 to 3 pm, Vari 234")) say("the messages card does not carry the office hours");
      if (msgs.indexOf("Office hours") < msgs.indexOf("Make a meeting")) say("the office hours are not underneath the messaging");
      if (renderToString(<MessagesDetail config={mcfg} role="student" data={talked} update={noop} asStudent={N} />).includes("Office hours")) say("a class with no office hours shows an empty Office hours");
      // A thread that already holds one still reads it back.
      const old = { threads: { [N]: [{ id: "m0", ts: 1, from: "student", kind: "confused", text: "" }] } };
      if (!renderToString(<MessagesDetail config={mcfg} role="student" data={old} update={noop} asStudent={N} />).includes("I&#x27;m confused")) say("an I'm confused already in the thread stopped rendering");
      const inbox = renderToString(<MessagesDetail config={mcfg} role="instructor" data={talked} update={noop} />);
      if (!inbox.includes("Inbox") || !inbox.includes(N)) say("Andrew's messages card is not the inbox");
      const tile = renderToString(<MessagesSummary config={mcfg} role="instructor" data={talked} />);
      if (!tile.includes("waiting on your reply")) say("Andrew's tile does not count who is waiting");
      const mine = renderToString(<MessagesSummary config={mcfg} role="student" data={talked} asStudent={N} />);
      if (!mine.includes("What is framing?")) say("the student's tile does not show the last thing said");
    } catch (err) { say("the messages card threw: " + err.message); }
  }

  // Two sittings of one class. Andrew, 2026-09-20: "bc i have two sections of
// comm 3, give me numbers by section ... I will actually need a way for
// students to ONLY see students in their class for the roster." Anything made
// of people belongs to a section; everything else is the class's and single.
{
  const say = (m) => { console.error("  FAIL  sections: " + m); failedEarly++; };
  const two = { code: "COMM 3", storageKey: "sec-test", testStudent: "Pepe LeFritz",
    meets: [{ label: "8:00", start: "08:00", end: "09:05" }, { label: "10:30", start: "10:30", end: "11:35" }] };
  const one = { code: "COMM 118", storageKey: "one-test", meets: { label: "", start: "09:15", end: "10:20" } };
  const roll = [
    { name: "Ada Lovelace", section: "8:00" },
    { name: "Grace Hopper", section: "8:00" },
    { name: "Alan Turing", section: "10:30" },
    { name: "Pepe LeFritz", section: "10:30" },
  ];
  if (!hasSections(two) || hasSections(one)) say("a class with one sitting has sections, or a class with two has none");
  if (sittingLabels(two).join("|") !== "8:00|10:30") say("the sittings are not the labels: " + JSON.stringify(sittingLabels(two)));
  if (sittingLabels(one).length) say("a single sitting with no label is a section");
  if (studentsIn(roll, "8:00").length !== 2) say("the 8:00 room is the wrong size");
  if (sectionFor(roll, "Alan Turing") !== "10:30") say("a student is in the wrong room");
  if (!isTestStudent(two, "Pepe LeFritz") || isTestStudent(two, "Ada Lovelace")) say("the test student is not the one the class names");
  if (realStudents(two, roll).length !== 3) say("the test student is counted in the class");
  // The clock picks the room: inside a sitting, then the next one, then the first.
  const at = (h, m) => new Date(2026, 8, 21, h, m).getTime();
  if (sectionNow(two, at(8, 30)) !== "8:00") say("the clock is not in the 8:00 room at 8:30");
  if (sectionNow(two, at(10, 0)) !== "10:30") say("at 10:00 the next sitting is not the room");
  if (sectionNow(two, at(16, 0)) !== "8:00") say("after both sittings the room is not the first one");
  if (sectionNow(one, at(9, 30)) !== "") say("a class with one sitting has a section in the room");
  // What a student sees of the roster: their own room, and no fake student.
  const data = { students: roll };
  const seen = classmatesOf(two, data, "student", "Ada Lovelace").map(s => s.name);
  if (seen.join("|") !== "Ada Lovelace|Grace Hopper") say("a student sees the wrong roster: " + JSON.stringify(seen));
  if (classmatesOf(two, data, "instructor", "").length !== 4) say("Andrew cannot see the whole class, test student and all");
  // Pepe is a lurker in every class now, named or not. Andrew, 2026-10-06.
  if (classmatesOf(one, data, "student", "Ada Lovelace").length !== 3) say("a class with one sitting hides classmates, or shows a lurker");
  // Marty McFly is the mascot: a student everyone sees, in every room.
  const withMarty = { students: [...roll, { name: "Marty McFly" }, { name: "Jan Itor" }] };
  const room = classmatesOf(two, withMarty, "student", "Alan Turing").map(s => s.name);
  if (!room.includes("Marty McFly") || room.includes("Jan Itor") || room.includes("Pepe LeFritz")) say("the 10:30 room does not see Marty, or sees a lurker: " + JSON.stringify(room));
  if (realStudents(one, withMarty.students).length !== 4) say("Marty is not counted like a student, or a lurker is");
  // The counts he asked for, by room, with the card challenge reading the
  // profile and everything else reading what was turned in.
  const asgs = [
    { id: "ex1", title: "Exercise 1", due: "Sep 25", dueTime: "11:59 PM", weight: 10 },
    { id: "card", title: "Please tell me about yourself", due: "Sep 22", weight: 0, completes: "profile" },
    { id: "inclass", title: "In-Class", due: "Ongoing", weight: 25 },
  ];
  const full = { email: "a@b.c", avatar: "x", about: "x", year: "Junior", hometown: "x", motto: "x", goals: "x", priority: "x", strength: "x" };
  const store = { students: roll, assignments: asgs,
    profiles: { "Ada Lovelace": full, "Pepe LeFritz": full },
    assignmentLog: { ex1: {
      "Ada Lovelace": [{ id: "s1", ts: 1, type: "submission", link: "x" }],
      "Alan Turing": [{ id: "s2", ts: 2, type: "submission", link: "x" }],
      "Pepe LeFritz": [{ id: "s3", ts: 3, type: "submission", link: "x" }],
    } } };
  const ex1 = asgs[0], card = asgs[1];
  if (JSON.stringify(turnedIn(two, store, ex1, "8:00")) !== JSON.stringify({ section: "8:00", in: 1, of: 2 })) {
    say("the 8:00 count is wrong: " + JSON.stringify(turnedIn(two, store, ex1, "8:00"))); }
  if (JSON.stringify(turnedIn(two, store, ex1, "10:30")) !== JSON.stringify({ section: "10:30", in: 1, of: 1 })) {
    say("the 10:30 count counts the test student: " + JSON.stringify(turnedIn(two, store, ex1, "10:30"))); }
  if (turnedIn(two, store, card, "8:00").in !== 1) say("the card challenge does not read the profile");
  const rows = comingUp(two, store, asgs, 4);
  if (rows.map(r => r.id).join("|") !== "card|ex1") say("what is coming up is wrong, or Ongoing is on the list: " + JSON.stringify(rows.map(r => r.id)));
  if (rows[1].counts.map(c => c.section + " " + c.in + "/" + c.of).join(" \u00b7 ") !== "8:00 1/2 \u00b7 10:30 1/1") {
    say("the counts are not by room: " + JSON.stringify(rows[1].counts)); }
  if (comingUp(one, store, asgs, 4)[0].counts.length !== 1 || comingUp(one, store, asgs, 4)[0].counts[0].section !== "") {
    say("a class with one sitting is split by section anyway"); }
}

// A preview writes nothing, unless he says otherwise. Andrew, 2026-09-20: "i
// need to be able to test the messaging with dr ishak. let me post a fake
// message as [a fake student]." Read from the source, because the switch is a
// press and a press is not a render.
{
  const say = (m) => { console.error("  FAIL  preview: " + m); failedEarly++; };
  const src = readFileSync(new URL("../src/engine/ClassApp.jsx", import.meta.url), "utf8");
  if (!src.includes("const write = preview && !saving ? () => {} : update;")) say("a preview no longer decides whether it writes");
  if (!src.includes("Save what I press")) say("the preview bar has no way to start saving");
  if (!src.includes("setSaving(isTestStudent(config, e.target.value))")) say("looking as the test student does not start out saving");
  // A class need not name a fake student. One that does has him on its
  // roster, where View as a student can find him, and nowhere a classmate
  // looks. COMM 2 and COMM 4 are done and name nobody.
  for (const c of ENGINE_LIST) {
    const roll = c.students || [];
    if (!c.testStudent) continue;
    if (!roll.some(st => st.name === c.testStudent)) say(c.code + " names a test student who is not on its roster: " + c.testStudent);
    if (classmatesOf(c, { students: roll }, "student", roll[0]?.name).some(st => st.name === c.testStudent)) {
      say(c.code + " shows the test student to the class"); }
  }
}

// One place to ask, and nothing left pointing at the old one. Andrew,
// 2026-09-20: "remove the whole ask feature for now. it's confusing." The ask
// page is deleted, its route with it, and the room screen's QR code with that.
// A question is asked on the Questions card and nowhere else.
{
  const say = (m) => { console.error("  FAIL  asking: " + m); failedEarly++; };
  const p2 = { path: "/comm3" };
  for (const role of ["student", "instructor"]) {
    if (appsFor(p2, role).some(a => a.id === "ask")) say("the " + role + " menu still leads to the ask page");
  }
  const appSrc = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  if (/\|ask\||\(ask\|/.test(appSrc)) say("the ask page still has a route");
  const room = readFileSync(new URL("../src/engine/ClassroomView.jsx", import.meta.url), "utf8");
  if (room.includes('"/ask"')) say("the room screen still sends a phone to the ask page");
  // Andrew, 2026-09-20: "I don't want the QR code or the ask page on the
  // slides at all." Not one code anywhere on the wall; the board still says
  // its address in words, because a board is answered on a phone.
  if (room.includes("QRCode")) say("a QR code is back on the wall");
  if (!/\/board</.test(room)) say("the discussion board no longer says where to answer");
  const site = readFileSync(new URL("../src/engine/ClassApp.jsx", import.meta.url), "utf8");
  if (site.includes('"/ask"')) say("the class site still links to the ask page");
  const qSrc = readFileSync(new URL("../src/engine/QuestionsCard.jsx", import.meta.url), "utf8");
  if (qSrc.includes('config.path + "/ask"')) say("the questions card still points at the ask page");
  if (!qSrc.includes("Ask this anonymously")) say("the ask box has no anonymous tick");
}

// The tab's icon, per class. Andrew, 2026-09-20: "let's change the favicon for
// this class." There was none to change, so every tab wore the browser's blank
// sheet and a dashboard, a room screen and a class page looked identical in the
// tab strip.
{
  const say = (msg) => { console.error("  FAIL  the tab icon: " + msg); failedEarly++; };
  if (iconWord({ code: "COMM 118" }) !== "118") say("COMM 118's icon does not say 118");
  if (iconWord({ code: "COMM 3" }) !== "3") say("COMM 3's icon does not say 3");
  if (iconWord({ code: "Retreat" }) !== "RE") say("a one-word class comes out blank: " + iconWord({ code: "Retreat" }));
  if (iconWord({ code: "" })) say("a class with no code draws letters from nowhere");
  // The class's own colour, and the number sized to fit the tile.
  ENGINE_LIST.forEach(c => {
    const svg = classIcon(c);
    if (!svg.includes(c.accent)) say(c.code + " does not wear its own colour");
    if (!svg.includes(">" + iconWord(c) + "<")) say(c.code + " has nothing written on it");
    const size = Number((svg.match(/font-size="(\d+)"/) || [])[1]);
    if (iconWord(c).length >= 3 && size > 32) say(c.code + " writes three characters too big for the tile");
    // A tab icon is fetched on every page, so it has to stay small.
    if (iconUrl(svg).length > 2000) say(c.code + "'s icon is " + iconUrl(svg).length + " bytes");
  });
  // Nothing about a class reaches the markup unescaped.
  if (classIcon({ code: "X <script>", accent: "#000" }).includes("<script>")) say("a class code lands in the icon as markup");
  // And every surface that names the tab sets it.
  ["ClassApp", "Dashboard", "ClassroomView", "BoardPage", "GamePage", "GamesPage"].forEach(name => {
    const src = readFileSync(new URL("../src/engine/" + name + ".jsx", import.meta.url), "utf8");
    if (!/setClassFavicon\(config\)/.test(src)) say(name + " names the tab without giving it an icon");
  });
}

// Two six-digit numbers reach a student, and nothing may call them the same
// thing. Andrew, 2026-09-20, on the first mail Resend carried: "why did you
// give me a random code." The PIN is theirs and permanent; the emailed code is
// Supabase's and works once. The sign-in box takes either.
{
  const say = (msg) => { console.error("  FAIL  two codes: " + msg); failedEarly++; };
  const login = readFileSync(new URL("../src/LoginPage.jsx", import.meta.url), "utf8");
  const app = readFileSync(new URL("../src/engine/ClassApp.jsx", import.meta.url), "utf8");
  const sess = readFileSync(new URL("../src/engine/session.js", import.meta.url), "utf8");
  if (!/your PIN or the code from your email/.test(login)) say("the page does not say both numbers work");
  if (!/placeholder="PIN or emailed code"/.test(login)) say("the box still asks for one six-digit code");
  if (!/That\s*\n?\s*code works once; your PIN is the one that keeps working/.test(login.replace(/\s+/g, " "))) {
    say("the page does not say which of the two expires"); }
  if (!/it is not\s*\n?\s*the one-time code an email gives you/.test(app.replace(/\s+/g, " "))) {
    say("Show PIN does not tell them apart"); }
  // Both still get in: the password first, the one-time token second.
  if (!/grant_type=password/.test(sess) || !/\/verify/.test(sess)) say("the box stopped taking one of the two");
}

// The mailer's rate limit, said in words a student can act on. Andrew,
// 2026-09-20: "if all students want to do the email sign in link tomorrow,
// will it work? or are we gonna run into a overdraft issue?" Supabase's
// built-in mailer sends a handful an hour, and a class of thirty asking at
// once is exactly the shape that trips it.
{
  const say = (msg) => { console.error("  FAIL  the mailer: " + msg); failedEarly++; };
  const sess = readFileSync(new URL("../src/engine/session.js", import.meta.url), "utf8");
  const login = readFileSync(new URL("../src/LoginPage.jsx", import.meta.url), "utf8");
  if (!/r\.status === 429/.test(sess)) say("a rate-limited send is not told apart from any other failure");
  if (!/Use your six-digit code instead/.test(sess)) say("the failure does not name the way in that works");
  if (!/rateLimited: true/.test(sess)) say("the page cannot tell what kind of failure it was");
  if (!/leanOnCode/.test(login)) say("the sign-in page says nothing extra when the mail is busy");
  if (!/never expires/.test(login)) say("the page does not say the code keeps working");
}

// A student's own PIN at the right end of the bar. Andrew, 2026-09-20: "please
// share a students pin with them on the front page top right 'show pin'."
//
// The welcome card was checked here too and came off the page on 2026-09-21:
// "also, remove the welcome card."
{
  const say = (msg) => { console.error("  FAIL  the PIN on the bar: " + msg); failedEarly++; };
  const home = readFileSync(new URL("../src/engine/HomeCards.jsx", import.meta.url), "utf8");
  if (/export function WelcomeCard/.test(home)) say("the welcome card is back on the page");
  const app = readFileSync(new URL("../src/engine/ClassApp.jsx", import.meta.url), "utf8");
  if (/<WelcomeCard/.test(app)) say("the class page still draws a welcome card");
  if (!/\{pinOpen \? "Hide PIN" : "Show PIN"\}/.test(app)) say("there is no Show PIN on the bar");
  if (!/You can use this to log in instead of having an email sent to you\./.test(app)) say("the PIN does not say what it is for");
  // It is the student's own, and only while they are signed in as themselves.
  // A preview shows the button with six dots, never somebody's code.
  if (!/const pinShown = preview \? "••••••" : ownCode;/.test(app)) say("the PIN shows for somebody other than its owner");
  if (!/pinShown && view !== "instructor"/.test(app)) say("the PIN button shows on his own bar");
  // And the envelope beside it, on the desktop bar and the phone bar alike.
  // Andrew, 2026-09-24: "a mail envelope that tells them if they have a
  // message from me or not."
  // One bar now, worn on the laptop and the phone alike, so the envelope is
  // on it once.
  if ((app.match(/\{MailButton\}/g) || []).length < 1) say("the envelope is not on the bar");
  if (!/go\("messages"\)/.test(app)) say("the envelope does not open messaging");
  const you = readFileSync(new URL("../src/engine/YouCard.jsx", import.meta.url), "utf8");
  if (!/useMarkThreadSeen\(update, data, asStudent\)/.test(you)) say("opening messaging does not mark the thread read");
}

// The sitting in the room, chosen from the top bar. Andrew, 2026-09-20: "i
// still need to be able to change between comm 3 classes. need a switcher at
// the top for things like around the horn." The Horn board opens over whatever
// page he is on, so the choice cannot live on the dashboard alone.
{
  const say = (msg) => { console.error("  FAIL  the room switcher: " + msg); failedEarly++; };
  const seen = (cfg, role) => {
    const html = renderToString(<TopNav config={cfg} tabs={NAV_CLASS} role={role} />);
    return (html.match(/title="The (\d+:\d+) section is in the room"/g) || []).length;
  };
  if (seen(comm3Cfg, "instructor") !== 2) say("a class with two sittings has no switcher on his bar");
  if (seen(comm3Cfg, "student") !== 0) say("a student is offered the switcher");
  if (seen(comm118Cfg, "instructor") !== 0) say("a class with one sitting has a switcher anyway");
  // One control, and everything else reads it.
  const dash = readFileSync(new URL("../src/engine/Dashboard.jsx", import.meta.url), "utf8");
  const horn = readFileSync(new URL("../src/engine/HornApp.jsx", import.meta.url), "utf8");
  const secs = readFileSync(new URL("../src/engine/sections.js", import.meta.url), "utf8");
  if (/sectionLabels\(config\)\.map/.test(dash)) say("the dashboard still carries its own switcher");
  if (!/useRoomSection\(config\)/.test(dash)) say("the dashboard does not follow the bar");
  if (!/useRoomSection\(config\)/.test(horn)) say("the Horn board does not follow the bar");
  if (!/SECTION_CHANGED/.test(secs) || !/dispatchEvent/.test(secs)) say("a change is not announced to the open screens");
}

// The first time a student signs in. Andrew, 2026-09-20: "i'd love to have
// cards that are like: welcome to class. I'd like to know a little bit about
// you ... I have your name as: but i'd love to know your preferred names ...
// next, we need a photo ... end with thank you! let's go to the site now."
{
  const say = (msg) => { console.error("  FAIL  the welcome cards: " + msg); failedEarly++; };
  const N = "Pepe LeFritz";
  // Asked once: a profile with anything in it, or a deck already stepped
  // through, and the site comes straight up.
  const filled = { email: "p@x.test", avatar: "data:x", about: "x", year: "Junior", hometown: "x",
    motto: "x", goals: "x", priority: "x", strength: "x" };
  if (!needsWelcome({ profiles: {} }, N)) say("a student with an empty profile is not asked");
  // Andrew, 2026-09-20, after typing one letter and being dropped on the site:
  // "nope, no cards." A part-answered card is not an answered one.
  if (!needsWelcome({ profiles: { [N]: { firstName: "Pepe" } } }, N)) say("a student who started and stopped is never asked again");
  if (needsWelcome({ profiles: { [N]: filled } }, N)) say("a student whose card is complete is asked anyway");
  if (needsWelcome({ welcomeSeen: { [N]: 1 } }, N)) say("a student who stepped through is asked again");
  if (needsWelcome({ profiles: {} }, "")) say("nobody in particular is asked");
  if (!markWelcomed({}, N).welcomeSeen[N]) say("stepping through is not recorded");
  try {
    const html = renderToString(<WelcomeDeck config={{ code: "COMM 3", accent: "#7c3aed" }} name={N} profile={{}} update={noop} onDone={noop} />);
    // His cards, in his order: hello, the name, the photo, and the rest.
    if (!html.includes("Welcome to COMM 3")) say("the first card does not welcome them to the class");
    if (!html.includes("d like to know a little bit about you")) say("the first card does not say what it is for");
    if (!/1<!-- --> of <!-- -->8|1 of 8/.test(html)) say("the deck is not eight cards without a PIN");
    const withPin = renderToString(<WelcomeDeck config={{ code: "COMM 3", accent: "#7c3aed" }} name={N} profile={{}} update={noop} onDone={noop} pin="123456" />);
    if (!/1<!-- --> of <!-- -->9|1 of 9/.test(withPin)) say("the PIN card does not join the deck");
    const deckSrc = readFileSync(new URL("../src/engine/WelcomeDeck.jsx", import.meta.url), "utf8");
    if (!/For future sessions, you can log in using this PIN/.test(deckSrc)) say("the PIN card does not say what the PIN is for");
    if (!/what you prefer to go by/.test(deckSrc)) say("the name card still says what they actually go by");
    if (!/biggest strength as a student/.test(deckSrc)) say("the deck does not ask for their strength");
    if (!html.includes("Let&#x27;s go") && !html.includes("Let's go")) say("there is nothing to press on the first card");
    if (html.includes("Welcome to COMM 3") && html.includes("Choose a photo")) say("every card is on the screen at once");
  } catch (err) { say("the deck threw: " + err.message); }
  // The words of the later cards, which are Andrew's.
  const deck = readFileSync(new URL("../src/engine/WelcomeDeck.jsx", import.meta.url), "utf8");
  // A box holds its own words while a student types in it. Andrew, 2026-09-21:
  // "same thing is happening to student when they put in their home town on the
  // cards." Each letter used to write the profile to the class store, and an
  // echo of an earlier save landing mid-word put the box back to what the server
  // held and the caret to the front of it.
  if (/<(input|textarea)[^>]*value=\{p\./.test(deck)) say("a box on a card is driven by the class store again");
  if (!/onBlur=\{save\}/.test(deck)) say("a box never hands its words over");
  if (!/useEffect\(\(\) => save, \[\]\)/.test(deck)) say("leaving a card does not save what was typed on it");
  if (!/<section key=\{card\.key\}/.test(deck)) say("one card's boxes can be the last card's boxes handed new values");
  // And a box opens on what is already in the profile, so a student who comes
  // back to a half-answered card reads their own words rather than an empty box.
  if (!/const \[draft, setDraft\] = useState\(value \|\| ""\)/.test(deck)) say("a box does not open on what was already given")
  if (!/I have your name as/.test(deck)) say("the name card does not say what the roster has");
  if (!/clearly see your face/.test(deck)) say("the photo card does not say why the photo matters");
  if (!/Thank you!/.test(deck)) say("the deck does not thank them");
  if (!/Let&#39;s go to the site now|Let's go to the site now/.test(deck)) say("the deck does not end where he said it ends");
  if (!/Finish this later/.test(deck)) say("a student cannot leave the deck");
  // And the site puts it in front of the site rather than after it.
  const app = readFileSync(new URL("../src/engine/ClassApp.jsx", import.meta.url), "utf8");
  if (!/needsWelcome\(data, seenAs\)/.test(app)) say("the class page never asks whether to welcome them");
  // Asked once and then remembered. Andrew, 2026-09-20: "I tried to type in the
  // card as pepe and it just ended the card deck instead." The gate is "this
  // student has answered nothing", so asking it on every render closed the deck
  // on the first keystroke.
  if (!/deck\.current\.on = true/.test(app)) say("the deck is not latched open");
  if (!/if \(deck\.current\.on\) \{/.test(app)) say("the deck is drawn by asking the question again");
  if (!/deck\.current\.name !== seenAs/.test(app)) say("looking at another student does not start the question over");
  if (app.indexOf("needsWelcome(data, seenAs)") > app.indexOf("const unseen = data !== null")) {
    say("the welcome comes after the grade cards rather than before the site"); }
}

// The name a student goes by. Andrew, 2026-09-20: "i want the ability for
// students to be able to have preferred first name and preferred last name.
// can change from roster." What must not move is who they are: the id is
// slugged from the roster name and keys their points, their answers and their
// grades.
{
  const say = (msg) => { console.error("  FAIL  preferred names: " + msg); failedEarly++; };
  const roster = "Symone Archie-McWhorter";
  if (shownName({}, roster) !== roster) say("a student with no preference lost their name");
  if (shownName({ firstName: "Sym" }, roster) !== "Sym Archie-McWhorter") say("a first name alone does not carry the surname");
  if (shownName({ lastName: "McWhorter" }, roster) !== "Symone McWhorter") say("a surname alone does not carry the first name");
  if (shownName({ firstName: "Sym", lastName: "A-M" }, roster) !== "Sym A-M") say("both together came out wrong");
  if (nameShown({ profiles: { [roster]: { firstName: "Sym" } } }, roster) !== "Sym Archie-McWhorter") say("the store's profile is not read");
  // Sorting follows the name they chose, and the config override still covers
  // a compound surname nobody has overridden themselves.
  if (lastNameOf(roster, {}, { lastName: "McWhorter" }) !== "McWhorter") say("the roster sorts by the old surname");
  if (lastNameOf("Ileana Garcia Huerta", { "Ileana Garcia Huerta": "Garcia Huerta" }) !== "Garcia Huerta") say("the config override stopped working");
  // The id does not move, which is the whole reason this is a display name.
  if (idOf({ name: roster }) !== idOf({ name: roster })) say("the id is not stable");
  // Every surface made of people reads it.
  [["RosterCard", /nameShown\(data, s\.name\)/], ["HornBoard", /shownName\(\(profiles \|\| \{\}\)\[name\], name\)/],
   ["QuestionsCard", /askedBy\(q, profiles\)/]].forEach(([file, re]) => {
    const src = readFileSync(new URL("../src/engine/" + file + ".jsx", import.meta.url), "utf8");
    if (!re.test(src)) say(file + " still shows the registrar's name");
  });
  // And both sides can set it: the student on their card, Andrew on the roster.
  const you = readFileSync(new URL("../src/engine/YouCard.jsx", import.meta.url), "utf8");
  if (!/Preferred first name/.test(you) || !/Preferred last name/.test(you)) say("a student cannot set their own name");
  const rost = readFileSync(new URL("../src/engine/RosterCard.jsx", import.meta.url), "utf8");
  if (!/function PreferredName/.test(rost)) say("the roster cannot change it");
}

// Around the Horn: the seats carry the face and the name the roster does.
// Andrew, 2026-09-20: "you need to make their avatars and names as big as you
// have it on the students roster view."
{
  const say = (msg) => { console.error("  FAIL  the Horn board: " + msg); failedEarly++; };
  const students = [{ id: "pepe", name: "Pepe LeFritz" }, { id: "ada", name: "Ada Lovelace" }];
  try {
    const html = renderToString(<HornBoard students={students} seats={{ "Pepe LeFritz": 0, "Ada Lovelace": 1 }}
      log={[{ student: "Pepe LeFritz", amount: 2, source: "Around the Horn" }]} accent="#7c3aed"
      profiles={{ "Ada Lovelace": { avatar: "data:image/png;base64,iVBORw0KGgo=" } }}
      onSeats={noop} onAward={noop} onClose={noop} />);
    // A seat carries a real face and the whole name, sized to fit eight across
    // and six down. Andrew, 2026-09-20: "grid has to be 8 across", then
    // "around the horn needs to be 8 columns and probably 6 rows, just maybe
    // smaller overall."
    if ((html.match(/width:44px;height:44px/g) || []).length !== 2) say("a seat has no face on it");
    if (!/font-size:13px;font-weight:600[^>]*>Pepe LeFritz/.test(html)) say("a seat does not carry the whole name");
    if (!/repeat\(8, minmax\(0,1fr\)\)/.test(html)) say("the room is not eight across");
    if ((html.match(/min-height:104px/g) || []).length < 40) say("the board is not six rows of eight: " + (html.match(/min-height:104px/g) || []).length);
    // The whole name, not the first word with the rest underneath.
    if (/>Pepe<br/.test(html)) say("a seat still breaks the name in two");
    // A photo where there is one, initials where there is not.
    if (!html.includes("<img")) say("a student's photo does not reach their seat");
    if (!html.includes(">PL<")) say("a student with no photo has no initials either");
  } catch (err) { say("the board threw: " + err.message); }
}

// A question on the class's page. Andrew, 2026-09-20, with the whole shape:
// "if a student is okay not being anonymous, it says asked by Pepe LeFritz in
// italics below the question. When i answer, it says Dr. Ishak:" and "the two
// appreciation buttons are right after, in the same line, of the question and
// the answer."
{
  const say = (msg) => { console.error("  FAIL  a question on the page: " + msg); failedEarly++; };
  const named = { id: "q1", text: "What counts as a source?", who: "Pepe LeFritz", at: 10,
    answer: "Anything you can point at.", answeredAt: 20, thanksQ: ["Sam"], thanksA: [] };
  const quiet = { id: "q2", text: "Is this graded?", who: "Pepe LeFritz", anon: true, at: 30 };
  try {
    const html = renderToString(<QuestionEntry q={named} me="Sam" who="Dr. Ishak" onThank={noop} />).replace(/<!-- -->/g, "");
    const at = (t) => html.indexOf(t);
    if (at("What counts as a source?") < 0 || at("Anything you can point at.") < 0) say("the question or its answer is missing");
    if (at("What counts as a source?") > at("Anything you can point at.")) say("the answer is above the question");
    if (!/font-weight:700[^"]*"[^>]*>What counts as a source\?/.test(html)) say("the question is not bold");
    // Named, in italics, under the question and above the answer.
    if (!/font-style:italic[^"]*"[^>]*>asked by Pepe LeFritz on /.test(html)) say("who asked and when is not in italics under the question");
    if (!/asked on /.test(renderToString(<QuestionEntry q={quiet} me="Sam" who="Dr. Ishak" onThank={noop} />))) say("an anonymous question does not say when it was asked");
    if (at("asked by Pepe LeFritz") > at("Anything you can point at.")) say("who asked is below the answer");
    // The answer says who is answering.
    if (!/>Dr\. Ishak:</.test(html)) say("the answer does not say who wrote it");
    // Both thanks buttons, each on the line of the thing it is about.
    if ((html.match(/aria-label="Appreciate the question"/g) || []).length !== 1) say("the question has no thanks of its own");
    if ((html.match(/aria-label="Appreciate the answer"/g) || []).length !== 1) say("the answer has no thanks of its own");
    if (at('aria-label="Appreciate the question"') > at("asked by Pepe LeFritz")) say("the question's thanks is not on the question's line");
    // Anonymous means no name anywhere, and an unanswered question says so.
    const hush = renderToString(<QuestionEntry q={quiet} me="Sam" who="Dr. Ishak" onThank={noop} />).replace(/<!-- -->/g, "");
    if (hush.includes("Pepe LeFritz")) say("an anonymous question still names who asked it");
    if (!hush.includes("Not answered yet")) say("an unanswered question does not say so");
    if (/>Dr\. Ishak:</.test(hush)) say("an unanswered question has an answer line anyway");
  } catch (err) { say("the entry threw: " + err.message); }
  // Every question is on the page from the moment it is asked; archiving is
  // the one thing that takes it off.
  const items = [named, quiet, { id: "q3", text: "Gone", state: "archived", at: 40 }];
  if (onThePage(items).map(q => q.id).join("|") !== "q1|q2") say("the page is not everything but the archive");
  if (archivedOf(items).map(q => q.id).join("|") !== "q3") say("the archive is wrong");
  if (!isAnswered(named) || isAnswered(quiet)) say("answered and unanswered are not told apart");
  // The three ways to read it.
  const rows = [
    { id: "a", at: 1, answer: "x", answeredAt: 100, thanksQ: ["1", "2"] },
    { id: "b", at: 50, thanksQ: [] },
    { id: "c", at: 10, answer: "y", answeredAt: 200, thanksA: ["1"] },
  ];
  if (sortQuestions(rows, "answered").map(q => q.id).join("") !== "cab") say("recently answered is out of order: " + sortQuestions(rows, "answered").map(q => q.id).join(""));
  if (sortQuestions(rows, "asked").map(q => q.id).join("") !== "bca") say("recently asked is out of order");
  if (sortQuestions(rows, "thanked").map(q => q.id).join("") !== "acb") say("most appreciated is out of order");
  // The box a question is typed into, and the words above it.
  const card = readFileSync(new URL("../src/engine/QuestionsCard.jsx", import.meta.url), "utf8");
  if (!/placeholder="Ask your question here"/.test(card)) say("the ask box does not say Ask your question here");
  if (!/Ask questions here\. Previously answered questions are below\./.test(card)) say("the page does not say what it is for");
  if (!/>Submit</.test(card)) say("there is no Submit beside the box");
  if (/api\.publish|>Publish</.test(card)) say("publishing is back between him and the class");
}

// Thanks, on a question and on its answer. Andrew, 2026-09-20: "please have
// people be able to appreciate a question or appreciate an answer."
{
  const say = (msg) => { console.error("  FAIL  appreciating: " + msg); failedEarly++; };
  const src = readFileSync(new URL("../src/engine/questions.js", import.meta.url), "utf8");
  if (!/const appreciate = useCallback/.test(src)) say("the store cannot record thanks");
  if (!/thanksA" : "thanksQ"/.test(src)) say("a question and its answer are not thanked apart");
  if (!/had\.includes\(name\) \? had\.filter/.test(src)) say("pressing it twice does not take the thanks back");
  const card = readFileSync(new URL("../src/engine/QuestionsCard.jsx", import.meta.url), "utf8");
  if (!/what="question"/.test(card) || !/what="answer"/.test(card)) say("the page cannot thank both");
  if (!/api\.appreciate\(id, part, name\)/.test(card)) say("a student's press does not reach the store");
  // The count is everyone's; who pressed it is nobody's. The page never
  // renders the names.
  if (/thanksQ\.map|thanksA\.map|thanksQ\.join|thanksA\.join/.test(card)) say("the page shows who appreciated something");
  // An answer reaches the class as soon as it is written, so the row says
  // which of the two things it is rather than whether it has been published.
  if (!/The class has this answer/.test(card)) say("an answered question does not say the class has it");
  if (!/Asked, and waiting on you/.test(card)) say("an unanswered question does not say it is waiting");
  if (!/\{config\.path\}\/questions/.test(card)) say("his page does not say where the class reads it");
}

// The class menu holds the classes being taught. Andrew, 2026-09-20:
// "sometimes the dropdown gets too long and i cant see the classes at the
// end", "remove on the week and questions", and "archive everything that is
// not COMM 118 or COMM 3."
{
  const say = (msg) => { console.error("  FAIL  the class menu: " + msg); failedEarly++; };
  const menu = readFileSync(new URL("../src/engine/ClassMenu.jsx", import.meta.url), "utf8");
  const dash = readFileSync(new URL("../src/engine/Dashboard.jsx", import.meta.url), "utf8");
  if (!/c\.status !== "archived"/.test(menu)) say("the switcher still lists classes that are over");
  if (!/Archived classes/.test(menu)) say("there is no way to the archived ones at all");
  if (!/maxHeight: "calc\(100vh - 120px\)"/.test(menu)) say("a menu taller than the window still runs off it");
  if (/panels=\{LIVE_RAIL/.test(dash)) say("On the week and Questions are back in the menu");
  // And the two classes he is teaching are current, plus COMM 222, the demo
  // anyone can look at (2026-10-07), which sits on the front page with them.
  const current = ENGINE_LIST.filter(c => c.status === "current").map(c => c.code).sort();
  if (current.join(", ") !== "COMM 118, COMM 222, COMM 3") say("the current classes are " + current.join(", "));
}

// His side of the questions. Andrew, 2026-09-20: "on my side, as the
// instructor, i choose whether to answer a question, leave it alone, or
// archive it ... when i answer, it appears live."
{
  const say = (msg) => { console.error("  FAIL  answering: " + msg); failedEarly++; };
  const card = readFileSync(new URL("../src/engine/QuestionsCard.jsx", import.meta.url), "utf8");
  const store = readFileSync(new URL("../src/engine/questions.js", import.meta.url), "utf8");
  // Three things he can do, and no fourth.
  // Saved on Save answer and nowhere else. Andrew, 2026-09-24: "always have
  // edit and save buttons, not just have it save randomly."
  if (!/api\.answer\(q\.id, draft\)/.test(card)) say("an answer does not save");
  if (/onBlur=\{\(\) => api\.answer/.test(card)) say("an answer saves on its own again");
  if (!/>\s*Edit answer\s*</.test(card) || !/>\s*Save answer\s*</.test(card)) say("Edit answer and Save answer are not both there");
  if (!/api\.archive\(q\.id\)/.test(card)) say("a question cannot be archived");
  if (!/api\.unarchive\(q\.id\)/.test(card)) say("an archived question cannot come back");
  // His page is the students' page. Andrew, 2026-09-20: "make my UI as the
  // instructor similar to what students see. the difference being that i can
  // answer questions and archive them too."
  if (!/answering=\{<Answering/.test(card)) say("his page does not draw a question the way the class reads it");
  if ((card.match(/SORTS\.map/g) || []).length !== 2) say("one of the two pages cannot be sorted");
  if (/api\.publish/.test(card)) say("there is still a publish press between an answer and the class");
  if (/const publish = useCallback/.test(store)) say("the store still publishes");
  // And the store still knows how to say thanks.
  if (!/const appreciate = useCallback/.test(store)) say("the store cannot record thanks");
  if (!/thanksA" : "thanksQ"/.test(store)) say("a question and its answer are not thanked apart");
  if (!/had\.includes\(name\) \? had\.filter/.test(store)) say("pressing it twice does not take the thanks back");
}

// The top bar lights the tab the address says, on every page the same way,
  // and never wraps. Andrew, 2026-09-17: "can we have some consistency for
  // how the top nav is highlighted? and making sure it doesn't wrap around
  // for two levels."
  {
    const say = (m) => { console.error("  FAIL  top bar: " + m); failedEarly++; };
    const p = cfg0.path;
    const at = (path, search) => activeFor(cfg0, "instructor", path, search);
    const want = {
      [p]: "home", [p + "/"]: "home", [p + "/schedule"]: "schedule", [p + "/challenges"]: "assignments", [p + "/challenges/wc1"]: "assignments",
      [p + "/class"]: "class", [p + "/you"]: "class", [p + "/roster"]: "class", [p + "/messages"]: "class", [p + "/more"]: "more",
      [p + "/dashboard"]: "dashboard", ["/repo"]: "repo", [p + "/games"]: "games", [p + "/rungame"]: "games", ["/grades"]: "grades", ["/grades/" + cfg0.id + "/flow"]: "grades",
      [p + "/today"]: "today",
    };
    Object.entries(want).forEach(([path, id]) => { if (at(path) !== id) say(path + " lights " + JSON.stringify(at(path)) + ", not " + id); });
    if (at(p + "/dashboard", "?app=horn") !== "dashboard") say("the dashboard with the Horn up lights " + JSON.stringify(at(p + "/dashboard", "?app=horn")));
    if (at(p + "/board") !== "") say("a board page lights " + JSON.stringify(at(p + "/board")));
    // The ask page is gone, and a stale link to it lights nothing rather than
    // a tab that no longer leads anywhere.
    if (at(p + "/ask") !== "") say("a link to the old ask page still lights " + JSON.stringify(at(p + "/ask")));
    try {
      // A page that says nothing gets the tab off the address; the smoke
      // globals put the address at /, so a class path is set for the render.
      const was = globalThis.location;
      globalThis.location = { ...was, pathname: "/grades/" + cfg0.id + "/flow", search: "" };
      const bar = renderToString(<TopNav config={cfg0} tabs={NAV_CLASS} active="" />);
      globalThis.location = was;
      const lit = (bar.match(/aria-current="page"[^>]*>([^<]*)</g) || []).map(s => s.replace(/.*>([^<]*)</, "$1"));
      if (lit.join() !== "Grades") say("on Grades the lit tabs are " + JSON.stringify(lit));
      if (/flex-wrap:wrap/.test(bar)) say("the bar still wraps");
      if (!/overflow-x:auto/.test(bar)) say("the tabs do not scroll sideways when the bar is short of room");
    } catch (err) { say("the bar threw: " + err.message); }
  }

  // Around the Horn opens over whatever page is up. Andrew, 2026-09-17: "it
  // should load on top of whatever page i'm on and that's it." The tab is a
  // button, not a link to the dashboard, and the board is mounted by the bar.
  {
    const say = (m) => { console.error("  FAIL  the Horn: " + m); failedEarly++; };
    try {
      const bar = renderToString(<TopNav config={cfg0} tabs={NAV_CLASS} active="" />);
      if (!/<button[^>]*>Around the Horn<\/button>/.test(bar)) say("Around the Horn is not a button in the bar");
      if (bar.includes("app=horn")) say("the bar still links the Horn to the dashboard");
      const closed = renderToString(<HornApp config={cfg0} />);
      if (closed.trim() !== "") say("the Horn draws something while closed: " + closed.slice(0, 80));
      const dash = readFileSync(new URL("../src/engine/Dashboard.jsx", import.meta.url), "utf8");
      if (dash.includes("<HornBoard")) say("the dashboard still mounts a board of its own");
      if (!dash.includes("openHorn()")) say("the dashboard's own button no longer opens the Horn");
    } catch (err) { say("the Horn threw: " + err.message); }
  }

  // The Flow is the day and nothing else. Andrew, 2026-09-20: "on the
  // schedyle otday could go away if we have it in the search at right", and
  // "yeah get entry and exit out." The day's own list is what the drawer
  // shows before anything is typed, and every row of it opens the Flow's menu.
  {
    const say = (m) => { console.error("  FAIL  quiet flow: " + m); failedEarly++; };
    try {
      const sched = [
        { id: "s1", type: "reading", title: "Chapter 8 on the day", url: "https://example.com/8", placed: false },
        { id: "s2", type: "activity", title: "Game on the day", placed: true },
      ];
      const props = { plan: fullPlan, seq, seeds, castNow: noop, dismiss: noop, liveLabel: null, accent: "#123456", onClaim: noop,
        features: ["Headlines"], onFeature: noop, planHref: "/x", onSlidesClaim: noop, onBlockClaim: noop, where: "COMM 1 · Sep 1",
        loose: [], onAddScheduled: noop, onAddItem: noop, onRemoveItem: noop, onMoveItem: noop, onSetSequence: noop, onSetSlotTitle: noop, sequences: [seq],
        schedToday: sched, onCastScheduled: noop, boards: {}, proposals: { pre: { title: "Enter headline", ideas: ["first idea"] }, post: { title: "Exit headline", ideas: ["last idea"] } },
        onSaveBoard: noop, onCastBoard: noop, boardHue: "#7c3aed",
        footTools: <button>+ Section</button> };
      const html = renderToString(<FlowPanel {...props} />).replace(/<!-- -->/g, "");
      ["On the schedule today", "Chapter 8 on the day", "Enter headline", "first idea", "Exit headline", "Show slides", "Hide slides", "Slides and coming up", "Add a section"]
        .forEach(t => { if (html.includes(t)) say("the Flow still shows " + JSON.stringify(t)); });
      const firstSection = Object.values(fullPlan.slots || {}).map(x => x.title).filter(Boolean)[0];
      if (firstSection && !html.includes(firstSection)) say("the Flow lost its sections: " + JSON.stringify(firstSection));
      // A row at rest is its words: the way up to the screen is in its margin,
      // and no row wears a kind button or the old two-part link pill.
      if (!/class="[^"]*doc-put/.test(html)) say("a row has no way up to the screen in its margin");
      if (/class="[^"]*doc-link-open/.test(html)) say("the two-part link pill is back");
      if (!html.includes("+ Section")) say("the foot of the day lost its tools");

      const blocks = [{ id: "bk1", type: "link", title: "Chapter 8 on the day", url: "https://example.com/8" }];
      const rows = [{ b: blocks[0], extra: "" },
        { b: { id: "sched:s2", title: "Game on the day", type: "activity", pseudo: true }, extra: "in the flow" }];
      const quiet = renderToString(<Drawer blocks={blocks} hue={() => "#047857"} dayRows={rows} menuFor={() => []} onPick={noop} />).replace(/<!-- -->/g, "");
      ["On the schedule today", "Chapter 8 on the day", "Game on the day", "in the flow", "Search everything"]
        .forEach(t => { if (!quiet.includes(t)) say("the drawer does not show " + JSON.stringify(t)); });
      if (quiet.includes("+ New") || quiet.includes('role="tablist"')) say("the quiet drawer still has its shelves out");
      const empty = renderToString(<Drawer blocks={blocks} hue={() => "#047857"} dayRows={[]} menuFor={() => []} onPick={noop} />);
      if (empty.includes("On the schedule today")) say("a day with nothing on it still says On the schedule today");
    } catch (err) { say("the Flow threw: " + err.message); }
  }

  // Assignments as cards, in the order they come due, and a page for each one.
  // Andrew, 2026-09-15: graded is solid with the letter, a green circle for
  // turned in, yellow for came back, red for a missed deadline, New until the
  // grade is read, small pieces at half height once in.
  {
    const now = new Date(2026, 8, 20, 12).getTime();
    const acfg = { ...cfg, path: "/comm118", profileTask: null, assignments: [
      { id: "later", title: "Leadership Guide", due: "Nov 20", dueTime: "11:59 PM", weight: 15 },
      { id: "inclass", title: "In-Class", due: "Ongoing", weight: 25, description: "Weekly Game" },
      { id: "missed", title: "Missed piece", due: "Sep 10", dueTime: "11:59 PM", weight: 20 },
      { id: "graded", title: "Graded piece", due: "Sep 12", dueTime: "11:59 PM", weight: 30, instructionsUrl: "https://docs.test/g" },
      { id: "small", title: "Small piece", due: "Sep 14", dueTime: "11:59 PM", weight: 3 },
      { id: "waiting", title: "Waiting piece", due: "Sep 18", dueTime: "11:59 PM", weight: 20 },
    ] };
    const N = "Ada Lovelace";
    let ad = { assignments: acfg.assignments, assignmentLog: {
      graded: { [N]: [{ id: "s1", ts: now - 9e8, type: "submission", link: "https://x.test" }] },
      small: { [N]: [{ id: "s2", ts: now - 5e8, type: "submission", link: "https://x.test" }] },
      waiting: { [N]: [{ id: "s3", ts: now - 1e8, type: "submission", link: "https://x.test" }] },
    } };
    ad = releasePatch(writeCard(placeCard(ad, "graded", N, "b", 10), "graded", N, { comment: "Tighten the ending." }, 11), "graded", now - 1e7);
    const order = inDueOrder(acfg.assignments).map(a => a.id).join(",");
    if (order !== "inclass,missed,graded,small,waiting,later") say("the assignment cards are not ongoing first, then by due date: " + order);
    const realNow = Date.now;
    Date.now = () => now;
    try {
      const unseen = new Set(unseenGrades(acfg, ad, N).map(u => u.aid));
      const st = (id) => statusOf(acfg, ad, acfg.assignments.find(a => a.id === id), N, unseen, now);
      if (st("graded").state !== "graded" || st("graded").letter !== "B" || !st("graded").isNew) say("a released grade is not a graded, New card: " + JSON.stringify(st("graded")));
      if (st("waiting").state !== "turnedIn") say("work turned in reads " + st("waiting").state);
      if (st("missed").state !== "missed") say("a deadline gone by with nothing in reads " + st("missed").state);
      if (st("later").state !== "open") say("work not due yet reads " + st("later").state);
      // Every card is the same shape now: the whole name, the date and the
      // weight, one marker in the corner, and a chevron on anything with
      // nothing turned in.
      const cardsHtml = renderToString(<AssignmentCards config={acfg} data={ad} name={N} go={noop} />).replace(/<!-- -->/g, "");
      ["Leadership Guide", "Nov 20", "15%", "Missed piece", "20%"].forEach(t => { if (!cardsHtml.includes(t)) say("a card does not show " + JSON.stringify(t)); });
      if (/text-overflow:ellipsis/.test(cardsHtml)) say("a card is still cutting a name short");
      const chevrons = (cardsHtml.match(/›/g) || []).length;
      if (chevrons !== 3) say("the chevron is not on exactly the three challenges with nothing turned in: " + chevrons);
      if (st("inclass").state !== "ongoing") say("the ongoing bucket reads " + st("inclass").state);
      const cards = renderToString(<AssignmentCards config={acfg} data={ad} name={N} go={noop} />).replace(/<!-- -->/g, "");
      // Graded is light blue, not black, and the grade is one ordinary line.
      if (!/background:color-mix\(in srgb, #276fce 12%, var\(--surface-card\)\)[^>]*>[\s\S]*?Graded piece/.test(cards)) say("the graded card is not light blue");
      if (/background:var\(--text-primary\)[^>]*>[\s\S]{0,200}Graded piece/.test(cards)) say("the graded card is black again");
      if (!/Your grade: <strong[^>]*>B<\/strong>/.test(cards)) say("the graded card does not say Your grade: B");
      if (/font-size:36px/.test(cards)) say("the grade is drawn big again");
      // Graded stays green; Incomplete is the yellow neutral face; F is a red X.
      const withLetter = (bucket) => {
        const d2 = releasePatch(placeCard(ad, "graded", N, bucket, 20), "graded", now - 5e6);
        return renderToString(<AssignmentCards config={acfg} data={d2} name={N} go={noop} />);
      };
      if (!/aria-label="Graded"[^>]*background:var\(--state-ok\)|background:var\(--state-ok\)[^>]*aria-label="Graded"|aria-label="Graded" style="[^"]*background:var\(--state-ok\)/.test(cards)) say("a graded card's marker is not green");
      if (!withLetter("incomplete").includes('aria-label="Incomplete"')) say("an Incomplete has no marker");
      if (!/aria-label="F"[^>]*>✕/.test(withLetter("f"))) say("an F does not get the red X");
      // Graded as Complete: Complete 100, Not quite 50, Incomplete and Not
      // submitted 0; Not quite is the yellow face and Incomplete is not.
      const byScale = { ...acfg, assignments: acfg.assignments.map(x => x.id === "graded" ? { ...x, scale: "complete" } : x) };
      const scaled = (bucket) => releasePatch(placeCard({ ...ad, assignments: byScale.assignments }, "graded", N, bucket, 20), "graded", now - 5e6);
      const scoreOf = (bucket) => computeGrade(byScale, scaled(bucket), N).rows.find(r => r.id === "graded");
      [["complete", 100, "Complete"], ["notquite", 50, "Not quite"], ["incomplete-c", 0, "Incomplete"], ["notsubmitted", 0, "Not submitted"]].forEach(([b, score, word]) => {
        const r = scoreOf(b);
        if (r.score !== score || r.letter !== word) say(`${word} does not count ${score}: ` + JSON.stringify(r));
      });
      const nq = renderToString(<AssignmentCards config={byScale} data={scaled("notquite")} name={N} go={noop} />);
      if (!/<svg[^>]*aria-label="Not quite"/.test(nq) || !/Your grade: <strong[^>]*>Not quite</.test(nq)) say("Not quite has no yellow face, or no Your grade: Not quite");
      if (/<svg[^>]*aria-label="Incomplete"/.test(renderToString(<AssignmentCards config={byScale} data={scaled("incomplete-c")} name={N} go={noop} />))) say("Incomplete still wears the face that means Not quite");
      if (bucketsFor(byScale.assignments.find(x => x.id === "graded")).map(b => b.label).join("|") !== "Complete|Completed with Revisions|Late but complete|Not quite|Incomplete|Not submitted") say("a Complete challenge has the wrong columns");
      if (bucketsFor({}).length !== 8 || bucketsFor({}).some(b => b.id === "exceptional") || bucketsFor({ id: "s2-memo" }).some(b => b.id === "revisions")) say("a challenge with no scale is not graded in letters");
      const gcfg = { ...cfg, storageKey: "smoke-complete-scale", profileTask: null, assignments: [{ id: "cx", title: "Exercise", due: "Sep 27", weight: 3, scale: "complete" }] };
      warmClassData(gcfg.storageKey, { assignments: gcfg.assignments, students: cfg.students });
      const gv = renderToString(<GradeView config={gcfg} />);
      ['aria-label="Complete"', 'aria-label="Not quite"', 'aria-label="Not submitted"'].forEach(t => { if (!gv.includes(t)) say("Grade view has no column " + t); });
      if (gv.includes('aria-label="Exceptional"')) say("Grade view shows letter columns for a Complete challenge");
      ["Tighten the ending.", ">New<", 'aria-label="Turned in"', 'aria-label="Missed"', 'aria-label="Graded"', "Ongoing", "Small piece", "Waiting piece"].forEach(t => { if (!cards.includes(t)) say("the assignment cards never show " + JSON.stringify(t)); });
      // Andrew, 2026-09-21: "take that approach to teh assignmetns, i'm not a
      // fan of little gray text." One label across the top in the colour of
      // what it says, the name big under it, and the lines that matter in ink.
      if (!/font-size:19px;font-weight:700/.test(cards)) say("a challenge's name is not the biggest thing on its card");
      if (/color:var\(--text-secondary\)/.test(cards)) say("a card still reads in grey");
      if (!cards.includes(">Turned in<")) say("a card does not say it is turned in");
      if (!cards.includes(">Graded<")) say("a card does not say it is graded");
      // The card the page glides to is the next thing due. The window is the
      // card's own markup: a label row, then the name.
      if (!/data-current="1"[^>]*>[\s\S]{0,900}Leadership Guide/.test(cards)) say("the page does not scroll to the next thing due");
      if (/Instructions/.test(cards)) say("a card still says Instructions");
      const pg = renderToString(<AssignmentPage config={acfg} data={ad} update={noop} name={N} id="graded" go={noop} />).replace(/<!-- -->/g, "");
      ["Graded piece", "Your grade: <strong", "Tighten the ending.", "room to sharpen", "Open details", "Before", "After", "Send", "A message, a link, or both"].forEach(t => { if (!pg.includes(t)) say("the assignment page never shows " + JSON.stringify(t)); });
      if (!pg.includes("days early") && !pg.includes("a day early")) say("the assignment page does not say how early the work went in");
      // The conversation: newest first, the grade and the due date from
      // Andrew, the student's own message and link from them, and one box to
      // send with. Andrew, 2026-09-15: "it's like imessage."
      // The move is real: the assignment holds the date the log moved it to.
      const moved = (acfg.assignments || []).map(x => x.id === "graded" ? { ...x, due: "Sep 14" } : x);
      const withDue = { ...ad, assignments: moved, dueLog: { graded: [{ at: now - 8e8, due: "Sep 12", dueTime: "11:59 PM" }, { at: now - 2e8, due: "Sep 14", dueTime: "11:59 PM" }] } };
      const chat = feedOf(acfg, withDue, moved.find(x => x.id === "graded"), N);
      // A date moved somewhere that skips the log still reads the date it holds now.
      const skipped = feedOf(acfg, withDue, { ...moved.find(x => x.id === "graded"), due: "Sep 16" }, N).filter(m => m.kind === "due").map(m => m.text);
      if (!skipped[0].startsWith("Due Wed Sep 16") || !skipped[1].startsWith("Due Sat Sep 12")) say("a due date moved outside the editor still reads the old date: " + skipped.join(" / "));
      const kinds = chat.map(m => m.kind + ":" + m.from).join(",");
      if (kinds !== "grade:instructor,due:instructor,due:instructor,sent:student") say("the conversation is not newest first, or is missing a message: " + kinds);
      if (!chat.find(m => m.kind === "due").text.startsWith("Due Mon Sep 14")) say("a moved due date does not read as its own message");
      const pg2 = renderToString(<AssignmentPage config={acfg} data={withDue} update={noop} name={N} id="graded" go={noop} />).replace(/<!-- -->/g, "");
      if (!/href="https:\/\/x.test"/.test(pg2)) say("a link a student sent is not a link in the conversation");
      if ((pg2.match(/Sep 14/g) || []).length > 2) say("the page is repeating the date all over again");
      if (pg2.includes("Submit a link") || pg2.includes("All challenges")) say("the page still has the old submit box or the second back link");
    } catch (err) { say("the assignment cards threw: " + err.message); }
    Date.now = realNow;
    // What is waiting on Andrew: work turned in and not graded, and messages
    // with no reply after them, counted per challenge.
    {
      const said = (aid, ts, from, text) => ({ ...ad, assignmentLog: { ...ad.assignmentLog, [aid]: { ...ad.assignmentLog[aid],
        [N]: [...(ad.assignmentLog[aid]?.[N] || []), { id: "m" + ts, ts, type: "comment", from, text }] } } });
      const asked = said("waiting", now - 1e6, "student", "Can I hand this in late?");
      const rows = waitingOn(asked, acfg.assignments);
      const row = rows.find(r => r.id === "waiting");
      if (!row || row.toGrade !== 1 || row.messages !== 1) say("what is waiting on a challenge is counted wrong: " + JSON.stringify(rows));
      if (rows.find(r => r.id === "graded")) say("a graded challenge with nothing new is still listed as waiting");
      const answered = { ...asked, assignmentLog: { ...asked.assignmentLog, waiting: { [N]: [...asked.assignmentLog.waiting[N], { id: "r1", ts: now - 5e5, type: "comment", from: "instructor", text: "Yes, by Friday." }] } } };
      if (waitingOn(answered, acfg.assignments).find(r => r.id === "waiting")?.messages) say("a message that was answered is still waiting");
      const tile = renderToString(<AssignmentsSummary config={acfg} data={asked} role="instructor" />).replace(/<!-- -->/g, "");
      ["Waiting piece", "1 to grade", "1 message"].forEach(t => { if (!tile.includes(t)) say("the instructor's Challenges card never shows " + JSON.stringify(t)); });
      // A student's side of the same card, drawn 2026-09-20: the next one by
      // name, when it is due, and how many more the class holds. The count is
      // every other challenge in the class rather than the ones still owed.
      const mine = renderToString(<AssignmentsSummary config={acfg} data={asked} role="student" name={N} />).replace(/<!-- -->/g, "");
      if (!mine.includes("Next")) say("the student's Challenges card does not label the next one");
      // The next one only, since 2026-09-24: "only needs to have the next
      // assigmment."
      if (mine.includes("more challenge")) say("the student's My Work card still counts the rest: " + mine);
      if (waitingCount(asked, acfg.assignments).messages !== 1) say("the messages waiting are counted wrong for the home page");
      // Deleting a message takes it off every screen and every count, and
      // leaves the words in the class record.
      const gone = deletePatch(asked, "waiting", N, "m" + (now - 1e6), N);
      if (waitingOn(gone, acfg.assignments).find(r => r.id === "waiting")?.messages) say("a deleted message is still waiting");
      const kept = gone.assignmentLog.waiting[N].find(e => e.id === "m" + (now - 1e6));
      if (!kept || kept.text !== "Can I hand this in late?" || kept.deleted?.by !== N) say("a deleted message did not stay in the record: " + JSON.stringify(kept));
      if (feedOf(acfg, gone, acfg.assignments.find(x => x.id === "waiting"), N).some(m => m.text === "Can I hand this in late?")) say("a deleted message is still in the conversation");
      // Deleting the work turned in puts the challenge back to not turned in.
      const undone = deletePatch(ad, "waiting", N, "s3", N);
      if (statusOf(acfg, undone, acfg.assignments.find(x => x.id === "waiting"), N, new Set(), now).state === "turnedIn") say("deleting the work still reads as turned in");
    }

    // Apps: yours in More, a student's behind the top-right button.
    const mine = appsFor(acfg, "instructor").map(a => a.label).join(", ");
    if (!/Dashboard/.test(mine) || !/Repository/.test(mine) || !/Games/.test(mine) || !/Around the Horn/.test(mine)) say("your apps are missing one: " + mine);
    if (appsFor(acfg, "student").some(a => /Dashboard|Repository|Grades/.test(a.label))) say("a student's apps include an instructor surface");
  }

  // Grades so far: a tile per assignment, grey until graded, then the letter.
  // An old number out of 100 reads as the same letter the columns would give.
  if (letterOf(92) !== "A" || letterOf(80) !== "B" || letterOf(79.5) !== "C" || letterOf(60) !== "D" || letterOf(59) !== "F" || letterOf(null) !== null) say("letterOf bands are off");
  try {
    const html = renderToString(<GradeParade config={cfg} data={again} name="Ada Lovelace" accent={cfg.accent} />);
    if (!html.includes(">B<")) say("the parade never showed Ada's B");
    if (!html.includes("Exercise 2")) say("the parade dropped the ungraded assignment");
    if (!html.includes("Exercise 1")) say("the parade dropped the graded assignment's title");
    const small = renderToString(<GradeParade config={cfg} data={again} name="Ada Lovelace" accent={cfg.accent} compact />);
    if (!small.includes(">B<") || !small.includes("not graded yet")) say("the compact parade is missing a tile");
  } catch (err) { say("the parade threw: " + err.message); }
  warmClassData(cfg0.storageKey, warmShapes(cfg0, true));
}

// How far a day title reaches.
//
// COMM 118 had a title written on Sep 21 and Sep 23 and none after, and
// dayTitles carried a written title forward until the next written one — so
// week 1's title was the name of all thirty-two days of the term and every
// later week's topic was overridden. Whatever date Andrew opened, the
// dashboard said "What Our Sports Behaviors Can Tell Us About America".
//
// The rule: a carried title stops at a week that names itself. A week with no
// topic still carries, so a title can still run across a boundary on purpose.
{
  const say = (msg) => { console.error("  FAIL  day titles: " + msg); failedEarly++; };
  const weeks = [
    { id: "w1", topic: "Week one", dates: ["Sep 21", "Sep 23", "Sep 25"] },
    { id: "w2", topic: "Week two", dates: ["Sep 28", "Sep 30"] },
    { id: "w3", topic: "", dates: ["Oct 5", "Oct 7"] },
  ];
  const t = dayTitles(weeks, { "Sep 21": { title: "A title I wrote" } });

  if (t["Sep 21"].title !== "A title I wrote") say("the day it was written on lost it");
  if (t["Sep 23"].title !== "A title I wrote") say("it did not carry to the next day of its own week");
  if (t["Sep 25"].title !== "A title I wrote") say("it did not carry to the third day of its own week");
  if (t["Sep 28"].title !== "Week two") say("a week that names itself did not take its name back: got " + JSON.stringify(t["Sep 28"].title));
  if (t["Sep 30"].title !== "Week two") say("the second day of week two lost the week topic");
  if (t["Sep 21"].span !== 3) say("the run should be the three days of week one, got " + t["Sep 21"].span);

  // A week with no topic of its own still carries what came before.
  const u = dayTitles(weeks, { "Sep 28": { title: "Written in week two" } });
  if (u["Oct 5"].title !== "Written in week two") say("a week with no topic should still carry, got " + JSON.stringify(u["Oct 5"].title));

  // And with nothing written anywhere, every day is its own week's topic.
  const v = dayTitles(weeks, {});
  if (v["Sep 21"].title !== "Week one" || v["Sep 28"].title !== "Week two") say("with no titles written, days should read their week topic");
}

// The day's total from its section times.
//
// The full-screen Teach that read the day out one line at a time was here
// too, until 2026-09-20: "drop it." Teach is a mode of the dashboard now, and
// what that view did for the next thing up, the rail does beside the picture.
{
  const say = (msg) => { console.error("  FAIL  teach and totals: " + msg); failedEarly++; };
  const none = () => {}; // smoke render, never pressed
  const slotItems = {
    open: { title: "Open", time: "5-10", items: [{ id: "i1", text: "Start with headlines" }, { id: "n1", text: "Ask about the weekend", depth: 1 }] },
    talk: { title: "Talk", time: "20-25", items: [{ id: "i2", text: "Why we care" }] },
  };
  const props = { sections: [["open", "Open"], ["talk", "Talk"]], slotItems, named: new Set(), firstMovable: 0,
    blockOf: () => null, seedById: () => null, doneSet: new Set(), nextId: "i1", pickedId: null, liveLabel: null,
    castItem: none, castSection: (s, n) => ({ type: "quote", title: n, label: n }), dismiss: none, features: {}, hue: () => "#333",
    slidesOn: true, classHref: "/comm118", onSetSlotTitle: none, onSaveItem: none, onSaveBlock: none, onInsertRow: () => "x",
    onRemoveItem: none, onNest: none, onTick: none, isAssigned: () => false, onToggleAssigned: none, drop: none,
    onSetSlotTime: none, onPlaceSection: none, classMinutes: 65 };
  let html = "";
  try { html = renderToString(<DayDoc {...props} />); } catch (e) { say("the document threw: " + e.message); }
  // The foot says what is left: 65 less 25–35 planned is 30–40 left. Andrew, 2026-09-17: "what i want at the bottom is this: how much time would i have left."
  if (!/30–40(<!-- -->)? min left/.test(html)) say("5-10 and 20-25 planned of 65 does not leave 30–40 min");
  if (!/of (<!-- -->)?65(<!-- -->)?, with (<!-- -->)?25–35(<!-- -->)? planned/.test(html)) say("the foot does not say out of how many minutes, or what is planned");
  if (html.indexOf("min left") < html.lastIndexOf('class="doc-time"')) say("the time left is not at the foot of the day");
  if ((html.match(/class="doc-time"/g) || []).length !== 2) say("a section has no place for its time");
  if ((html.match(/doc-secgrip/g) || []).length !== 2) say("a section has no handle to drag it by");
  // Nothing is left that draws the old full-screen view.
  const docSrc = readFileSync(new URL("../src/engine/DayDoc.jsx", import.meta.url), "utf8");
  if (/function TeachView/.test(docSrc)) say("the full-screen Teach is back in the document");
  if (/add\("Day", "Teach"/.test(docSrc)) say("the slash menu still opens a Teach that is gone");
}

// WHERE THE ROOM IS, on the day. Andrew, 2026-09-22: "i like how there are
// outlines used in the cards on the schedule ... should it outline the section
// i'm currently on?" The schedule puts the class's colour round the week the
// class is in; a section card takes it the same way, and "currently on" is the
// section holding whatever is on the screen.
{
  const say = (msg) => { console.error("  FAIL  where the room is: " + msg); failedEarly++; };
  const none = () => {};
  const slotItems = {
    open: { title: "Open", items: [{ id: "i1", text: "Start with headlines" }] },
    talk: { title: "Talk", items: [{ id: "i2", text: "Why we care" }] },
  };
  const props = { sections: [["open", "Open"], ["talk", "Talk"]], slotItems, named: new Set(), firstMovable: 0,
    blockOf: () => null, seedById: () => null, doneSet: new Set(), nextId: "i1", pickedId: null,
    castItem: none, castSection: (sl, n) => ({ type: "quote", title: n, label: n }), dismiss: none, features: {}, hue: () => "#333",
    slidesOn: false, classHref: "/comm118", onSetSlotTitle: none, onSaveItem: none, onSaveBlock: none, onInsertRow: () => "x",
    onRemoveItem: none, onNest: none, onTick: none, isAssigned: () => false, onToggleAssigned: none, drop: none,
    onSetSlotTime: none, onPlaceSection: none, classMinutes: 65 };
  const marked = (html) => (html.match(/class="doc-sec here/g) || []).length;

  // Nothing on the screen, nothing outlined. A day being planned has a room
  // that is nowhere, and the schedule marks where the class actually is.
  const idle = renderToString(<DayDoc {...props} liveLabel={null} />);
  if (marked(idle) !== 0) say("a day with nothing on the screen outlined a section anyway");

  // A row of the second section goes up, and that card takes the accent.
  const onTalk = renderToString(<DayDoc {...props} liveLabel="Why we care" />);
  if (marked(onTalk) !== 1) say("a row on the screen marked " + marked(onTalk) + " sections, not one");
  if (onTalk.indexOf('class="doc-sec here') < onTalk.indexOf("Start with headlines")) say("the outline landed on the section above the row that is up");

  // A section's own name on the wall is that section too.
  if (marked(renderToString(<DayDoc {...props} liveLabel="Open" />)) !== 1) say("a section's own title card does not mark its section");

  // Something up that is on no row of this day marks nothing.
  if (marked(renderToString(<DayDoc {...props} liveLabel="Something from another day" />)) !== 0) say("a cast from somewhere else outlined a section of this day");

  // The card is the site's card and the outline is the accent, the same two
  // facts the schedule's current week carries.
  const docSrc = readFileSync(new URL("../src/engine/DayDoc.jsx", import.meta.url), "utf8");
  if (!/^\.doc-sec\.here\{border:1\.5px solid var\(--dash-accent\)\}/m.test(docSrc)) say("the outline is not 1.5px of the accent, the way the schedule draws it");
  const schedSrc = readFileSync(new URL("../src/engine/ScheduleCard.jsx", import.meta.url), "utf8");
  if (!/1\.5px solid " \+ config\.accent/.test(schedSrc)) say("the schedule stopped outlining the week the class is in, so the two have drifted");

  // One rule for what is on the screen, read by the card and by the row.
  if ((docSrc.match(/const rowLive = /g) || []).length !== 1) say("there is no single rule for whether a row is up");
  if (/const live = it\.board \? liveLabel ===/.test(docSrc)) say("the row works out on its own whether it is up, so a card and its line can disagree");

  // The list that used to sit above the day is the drawer now, and the
  // component that drew it is gone rather than sitting there uncalled.
  const dashSrc = readFileSync(new URL("../src/engine/Dashboard.jsx", import.meta.url), "utf8");
  if (/function ScheduleToday/.test(dashSrc)) say("ScheduleToday is back, and nothing renders it");
}

// Lines picked out of the day, as Markdown. Andrew, 2026-09-20: "I need to be
// able to select a whole bunch of lines in the dashboard so i can copy them
// elsewhere", and "yeah with markdown." Every line is its own text box, so a
// mouse drag cannot cross them and there was nothing to copy.
{
  const say = (msg) => { console.error("  FAIL  copying lines: " + msg); failedEarly++; };
  const md = docMarkdown([
    { kind: "section", words: "Open" },
    { kind: "item", words: "The Katrina photographs" },
    { kind: "body", words: "Two frames, two captions,\nrun the same week." },
    { kind: "comment", words: "Ask who took each one" },
    { kind: "comment", words: "Then ask who wrote the caption" },
    { kind: "section", words: "Stories" },
    { kind: "item", words: "The Sycamore Gap tree" },
  ]);
  const want = "## Open\n\n**The Katrina photographs**\n  Two frames, two captions, run the same week.\n"
    + "- Ask who took each one\n- Then ask who wrote the caption\n\n## Stories\n\n**The Sycamore Gap tree**\n";
  if (md !== want) say("the Markdown is not what a day reads like:\n" + JSON.stringify(md));
  // Nothing picked, nothing copied, and an empty line is not a blank bullet.
  if (docMarkdown([]) !== "") say("an empty pick copied something");
  if (docMarkdown([{ kind: "comment", words: "   " }]) !== "") say("a blank line copied as a bullet");
  // One row on its own does not start with the blank line that separates it
  // from what came before.
  if (docMarkdown([{ kind: "item", words: "On its own" }]) !== "**On its own**\n") say("one line copied with a gap in front of it");
  // The handles are in the margins, and the strip only turns up with a pick.
  const doc = readFileSync(new URL("../src/engine/DayDoc.jsx", import.meta.url), "utf8");
  if (!/onClick=\{e => pickLine\(it\.id, e\)\}/.test(doc)) say("a row has no way to be picked");
  if (!/onClick=\{e => pickLine\("s:" \+ sec\.slot, e\)\}/.test(doc)) say("a section has no way to be picked");
  if (!/onClick=\{e => pickLine\(c\.it\.id, e\)\}/.test(doc)) say("a note has no way to be picked");
  // The number has to be there when you reach for it. It used to give way to
  // the Put arrow on hover, so picking worked on a section and nowhere else.
  if (/\.doc-row:hover \.doc-num\{display:none\}/.test(doc)) say("an item's number disappears under the pointer again");
  if (!/\.doc-row:hover \.doc-num\{color:/.test(doc)) say("the number does not answer the pointer at all");
  if (!/\["Copy", \(\) => copyKeys/.test(doc)) say("a row's menu cannot copy it");
  if (!/\["Copy section", \(\) => copyKeys/.test(doc)) say("a section's menu cannot copy it");
}

// A day's section order survives the store. Andrew, 2026-09-20: "i keep
// moving a section down on day 1, and it refuses to go down."
//
// The order was the order of the keys in `slots`, and the store is Postgres
// jsonb, which sorts an object's keys by length and then alphabetically. The
// write went out, the row came back sorted, and the day looked exactly as it
// had. The order is a list on the day now.
{
  const say = (msg) => { console.error("  FAIL  section order: " + msg); failedEarly++; };
  // What the store does to an object, reproduced: shortest key first.
  const sorted = (o) => Object.fromEntries(Object.keys(o).sort((a, b) => a.length - b.length || a.localeCompare(b)).map(k => [k, o[k]]));
  const day = { order: ["sec-c", "sec-a", "sec-bb"], slots: sorted({
    "sec-a": { title: "First", items: [] }, "sec-bb": { title: "Second", items: [] }, "sec-c": { title: "Third", items: [] } }) };
  if (Object.keys(day.slots).join("|") !== "sec-a|sec-c|sec-bb") say("the store stand-in does not sort the way jsonb does");
  if (slotOrder(day).join("|") !== "sec-c|sec-a|sec-bb") say("the list is not what the day reads: " + slotOrder(day).join("|"));
  if (Object.keys(orderSlots(day).slots).join("|") !== "sec-c|sec-a|sec-bb") say("the slots are not rebuilt in the day's order");
  // A day written before any of this keeps whatever order it came back in.
  const old = { slots: { "sec-a": { items: [] }, "sec-bb": { items: [] } } };
  if (slotOrder(old).join("|") !== "sec-a|sec-bb") say("a day with no list lost its sections");
  // A section that has gone is not in the order, and one that arrived is.
  const gone = { order: ["sec-c", "sec-x", "sec-a"], slots: { "sec-a": { items: [] }, "sec-c": { items: [] }, "sec-new": { items: [] } } };
  if (slotOrder(gone).join("|") !== "sec-c|sec-a|sec-new") say("the order did not follow the sections: " + slotOrder(gone).join("|"));
  // Every write records the order it left the day in.
  const dash = readFileSync(new URL("../src/engine/Dashboard.jsx", import.meta.url), "utf8");
  if (!/order: Object\.keys\(made\.slots\)/.test(dash)) say("a day is written without saying what order its sections are in");
  if (!/const plan = orderSlots\(/.test(dash)) say("the dashboard reads the day without putting its sections in order");
}

// A shared block's date belongs to the class that placed it. Andrew,
// 2026-09-20: "why does it say there are all these activities on the first day
// of comm 3 if there aren't." Three shared activities carried
// scheduled: ["Sep 21"], and a shared block is every class's, so one stamp put
// Think, pair, share on the first day of a class that had never seen it.
{
  const say = (msg) => { console.error("  FAIL  a block's day: " + msg); failedEarly++; };
  const mine = { id: "b1", title: "A class block", scheduled: ["Sep 21"] };
  const theirs = { id: "b2", title: "A shared activity", type: "activity", scheduled: ["Sep 21"] };
  const placed = { id: "b3", title: "Placed here", scheduled: ["Sep 21"], scheduledIn: { comm3: ["Sep 21"] } };
  // A class's own block keeps answering with the list it always had.
  if (!onClassDay(mine, "Sep 21", "comm3", false)) say("a class block lost its own day");
  // A shared one stamped before any of this says nothing about whose day it is.
  if (onClassDay(theirs, "Sep 21", "comm3", true)) say("a shared block with an old stamp is still on every class's day");
  if (onClassDay(theirs, "Sep 21", "comm118", true)) say("the same shared block is on another class's day too");
  // Once a class places it, it is on that class's day and nobody else's.
  if (!onClassDay(placed, "Sep 21", "comm3", true)) say("a shared block placed by this class is not on its day");
  if (onClassDay(placed, "Sep 21", "comm118", true)) say("a block placed in COMM 3 turned up in COMM 118");
  if (onClassDay(placed, "Sep 23", "comm3", true)) say("a block is on a day it was never placed on");
  // Stamping writes both: the history, and which class the day belongs to.
  let store = { blocks: { b1: { id: "b1", title: "A block", scheduled: [] } } };
  const update = (fn) => { store = fn(store); };
  stampScheduled(update, "b1", "Sep 21", "comm3");
  stampScheduled(update, "b1", "Sep 21", "comm118");
  const after = store.blocks.b1;
  if (JSON.stringify(after.scheduled) !== '["Sep 21"]') say("the history kept the same day twice: " + JSON.stringify(after.scheduled));
  if (JSON.stringify(after.scheduledIn) !== '{"comm3":["Sep 21"],"comm118":["Sep 21"]}') {
    say("the day is not recorded per class: " + JSON.stringify(after.scheduledIn)); }
  // And the drawer reads the scoped one.
  const dash = readFileSync(new URL("../src/engine/Dashboard.jsx", import.meta.url), "utf8");
  if (!/onClassDay\(b, day, config\.id, isShared\(data, b\.id\)\)/.test(dash)) {
    say("the day's own list does not ask whose day it is"); }
  if (/\(b\.scheduled \|\| \[\]\)\.includes\(day\)/.test(dash)) say("the old unscoped read is back");
}

// Teaching, the slides are a run: one wide, with everything written under a
// row beside it. Andrew, 2026-09-20: "it should have slides on one side
// probably only one wide, and the screen on the right side. on top of that, it
// should have ALL my notes from each slide, or whatever is underneath it, to
// the right of the slide so i can see all the notes."
{
  const say = (msg) => { console.error("  FAIL  the run: " + msg); failedEarly++; };
  const none = () => {};
  const slotItems = { open: { title: "Open", time: "10", items: [
    { id: "i1", text: "The Katrina photographs" },
    { id: "n1", text: "Ask who took each one", depth: 1 },
    { id: "n2", text: "Then ask who wrote the caption", depth: 1 },
  ] } };
  const props = { sections: [["open", "Open"]], slotItems, named: new Set(), firstMovable: 0,
    blockOf: () => null, seedById: () => null, doneSet: new Set(), nextId: "i1", pickedId: null, liveLabel: null,
    castItem: none, castSection: (sl, n) => ({ type: "quote", title: n, label: n }), dismiss: none, features: {},
    hue: () => "#333", slidesOn: true, classHref: "/comm118", onSetSlotTitle: none, onSaveItem: none, onSaveBlock: none,
    onInsertRow: () => "x", onRemoveItem: none, onNest: none, onTick: none, isAssigned: () => false,
    onToggleAssigned: none, drop: none, onSetSlotTime: none, onPlaceSection: none, classMinutes: 65 };
  try {
    const run = renderToString(<DayDoc {...props} view="slides" teaching />);
    const plan = renderToString(<DayDoc {...props} view="slides" />);
    if (!/class="deck is-run"/.test(run)) say("teaching does not lay the slides out one wide");
    if (/class="deck is-run"/.test(plan)) say("planning is stuck in the teaching layout");
    // Every note under the row, each on its own line rather than run together
    // and cut off, which is what the caption under a grid card does.
    ["Ask who took each one", "Then ask who wrote the caption"].forEach(n => {
      if (!run.includes(n)) say("the run does not show " + JSON.stringify(n)); });
    // The line itself, beside its slide. Andrew, 2026-09-22: "show me what it
    // says in teh actual line like 'stanford' and the link." The block used to
    // be the notes and nothing else, so a row with no notes had nothing under
    // it but a sentence saying so.
    if (!/class="deck-words">The Katrina photographs/.test(run)) say("the run does not say what the line itself says");
    if (run.includes("Nothing written under this slide")) say("the run still writes a sentence about an absence");
    // The notes are lines, not text: a place to write as well as read.
    if ((run.match(/class="doc-line lv-comment"/g) || []).length !== 2) {
      say("the notes are not editable lines: " + (run.match(/class="doc-line lv-comment"/g) || []).length); }
    if (!run.includes("Add a note")) say("a row with no note has no way to start one");
    if (plan.includes('class="deck-said"')) say("the planning grid took the run's note column");
    // A row with nothing written under it still shows its own words, and does
    // not draw an empty notes area.
    const bare = renderToString(<DayDoc {...props} slotItems={{ open: { title: "Open", items: [{ id: "i9", text: "Stanford" }] } }}
      sections={[["open", "Open"]]} view="slides" teaching />);
    if (!/class="deck-words">Stanford/.test(bare)) say("a row with no notes does not show its own words either");
    if (/class="doc-line lv-comment"/.test(bare)) say("a row with no notes drew a note anyway");
    // The address comes out of the sentence and stays on a chip. Andrew,
    // 2026-09-22: "not loving that it is showign teh whole url and not a link
    // chip." The slide already reads this way, so the caption uses the slide's
    // own rule rather than a second one.
    const linked = renderToString(<DayDoc {...props} sections={[["open", "Open"]]}
      slotItems={{ open: { title: "Open", items: [{ id: "i8", text: "Look at Google News https://news.google.com/home?hl=en-US&gl=US" }] } }}
      view="slides" teaching />);
    if (!/class="deck-words">Look at Google News</.test(linked)) say("the caption did not give up the address");
    if (/deck-words">[^<]*https:/.test(linked)) say("the whole address is still in the sentence");
    if (!linked.includes(">news.google.com<")) say("the address on the line is not a chip");
  } catch (err) { say("the slides threw: " + err.message); }
}

// Plan and Teach: the two modes of the dashboard. Andrew, 2026-09-20:
// "basically i need a planning view (doc and drawer) and a teaching view:
// slides or doc, and live image, and drawer underneath", and "when it's in
// plan mode, start in doc, but let me toggle to slides. and the opposite for
// teach", and "always land in plan."
{
  const say = (msg) => { console.error("  FAIL  modes: " + msg); failedEarly++; };
  const src = readFileSync(new URL("../src/engine/Dashboard.jsx", import.meta.url), "utf8");
  if (!/useState\("plan"\)/.test(src)) say("the dashboard does not open in Plan");
  if (!/\{ plan: "doc", teach: "slides" \}/.test(src)) say("the modes do not start on the view they are for");
  if (!/\[\["plan", "Plan"\], \["teach", "Teach"\]\]/.test(src)) say("Plan and Teach are not on the bar");
  if (!/head=\{teaching \? \(/.test(src)) say("the live picture is not the teaching half of the rail");
  // The rail cannot be hidden any more, and the old teaching switch is gone.
  if (/setRailOpen|toggleRail|const \[focus,/.test(src)) say("the old rail switch or focus mode is still here");
  // What is next, drawn with the notes under it.
  if (!/upNext\?\.payload/.test(src)) say("the rail does not draw the next slide");
  if (!/upNext\.notes\.map/.test(src)) say("the next slide comes with no notes");
  if (!/flatRows\[flatRows\.length - 1\]\.notes\.push/.test(src)) say("a row does not gather the notes written under it");
}

// Time on sections, as ranges, and the day's total.
{
  const say = (msg) => { console.error("  FAIL  section times: " + msg); failedEarly++; };
  const r = (t) => JSON.stringify(parseRange(t));
  if (r("5-10") !== '{"lo":5,"hi":10}') say("5-10 read as " + r("5-10"));
  if (r("5–10 min") !== '{"lo":5,"hi":10}') say("an en dash and 'min' did not read");
  if (r("10") !== '{"lo":10,"hi":10}') say("a single number did not read");
  if (r("10 to 5") !== '{"lo":5,"hi":10}') say("a range written backwards did not read");
  if (parseRange("about ten") !== null) say("words were read as a time");
  const t = sumRanges(["5-10", "10", "", "nonsense", "15-20m"]);
  if (t.lo !== 30 || t.hi !== 40 || t.n !== 3) say("the total came to " + JSON.stringify(t) + ", want 30 to 40 over 3 sections");
  if (rangeLabel({ lo: 30, hi: 40 }) !== "30–40" || rangeLabel({ lo: 20, hi: 20 }) !== "20") say("the total is written wrong");
  // A section's time survives the reader every write goes through.
  if (normSlotT({ title: "Open", time: "5-10", items: [] }).time !== "5-10") say("reading a section drops its time, so the next write erases it");
}

// Sections move, split, and come from templates.
{
  const say = (msg) => { console.error("  FAIL  sections and templates: " + msg); failedEarly++; };
  const slots = { a: { title: "A", items: [{ id: "1" }] }, b: { title: "B", items: [] }, c: { title: "C", items: [] } };
  if (Object.keys(placeSection(slots, "c", "a")).join() !== "c,a,b") say("a section dragged above another did not land there");
  if (Object.keys(placeSection(slots, "a", null)).join() !== "b,c,a") say("a section dragged to the end did not land there");
  const day = { a: { title: "Open", items: [{ id: "x" }, { id: "y", text: "Discussion" }, { id: "z" }, { id: "z1", depth: 1 }] } };
  const split = splitSection(day, "a", "y", "Discussion", "sec-new");
  if (Object.keys(split.slots).join() !== "a,sec-new") say("the new section is not straight after the one it split");
  if (split.slots.a.items.map(i => i.id).join() !== "x") say("rows before the line did not stay");
  if (split.slots["sec-new"].title !== "Discussion" || split.slots["sec-new"].items.map(i => i.id).join() !== "z,z1") say("rows after the line did not move into the new section");
  const tpl = { sections: templateOf({ slots: { a: { title: "Game day", time: "5-10", items: [{ id: "old", blockId: "g1", depth: 0 }, { id: "n", text: "Rules", depth: 1 }] } } }) };
  if (JSON.stringify(tpl.sections[0].items[0]) !== '{"blockId":"g1"}') say("a template kept more than what a row points at: " + JSON.stringify(tpl.sections[0].items[0]));
  let n = 0;
  const applied = applyTemplate({ keep: { title: "Already here", items: [] } }, tpl, () => "id" + (++n));
  const keys = Object.keys(applied);
  if (keys[0] !== "keep") say("applying a template replaced what the day had");
  const added = applied[keys[1]];
  if (!added || added.title !== "Game day" || added.time !== "5-10") say("the template's section did not arrive with its name and time");
  if (added && added.items.some(i => i.id === "old")) say("a template row kept an id from the day it came from");
}

// An item and its notes move together.
//
// Moving an item's row alone left its notes behind, where they became notes on
// whatever item came before.
{
  const say = (msg) => { console.error("  FAIL  moving an item: " + msg); failedEarly++; };
  const list = [
    { id: "a" }, { id: "a1", depth: 1 }, { id: "a2", depth: 1 },
    { id: "b" }, { id: "b1", depth: 1 },
    { id: "c" },
  ];
  const ids = (xs) => xs.map(x => x.id).join(",");
  const { group, rest } = takeGroup(list, "a");
  if (ids(group) !== "a,a1,a2") say("lifting an item did not bring its notes: " + ids(group));
  if (ids(placeGroup(rest, group, null)) !== "b,b1,c,a,a1,a2") say("dropping at the end went wrong");
  if (ids(placeGroup(rest, group, "c")) !== "b,b1,a,a1,a2,c") say("dropping before an item went wrong");
  // Dropped onto another item's note, the group goes after that item's notes, not in among them.
  if (ids(placeGroup(rest, group, "b1")) !== "b,b1,a,a1,a2,c") say("an item dropped among another item's notes split them up");
  // A note moves alone.
  const one = takeGroup(list, "a1");
  if (ids(one.group) !== "a1") say("lifting a note took more than the note");
  if (ids(placeGroup(one.rest, one.group, "b1")) !== "a,a2,b,a1,b1,c") say("a note should land exactly before the note it was dropped on");
}

// What a section with no name is called.
//
// It used to be three different things at once: the words "Untitled section"
// on a section Andrew made, the raw storage key on a slot an old sequence left
// behind (so a Freeform day showed the word "opener" as if it were a title),
// and the sequence's own word on a sequence slot. Now: a sequence slot keeps
// the sequence's word, and everything else is Section N, counting down the day.
{
  const say = (msg) => { console.error("  FAIL  section names: " + msg); failedEarly++; };
  const cfg = { defaultSequenceId: "seq", sequences: [{ id: "seq", name: "A sequence", slots: [{ slot: "opener" }, { slot: "problem" }] }] };

  // Sequences are gone. A day that stored one reads like any other: its slot
  // has no word of its own any more, and the empty "problem" slot the sequence
  // declared does not draw.
  const onSeq = sectionsOf(cfg, { sequenceId: "seq", slots: {
    opener: { items: [{ id: "a" }] },
    "sec-1": { items: [{ id: "b" }] },
    "sec-2": { title: "Fishbowl", items: [{ id: "c" }] },
  } });
  const seqMap = Object.fromEntries(onSeq);
  if (seqMap.opener === "opener") say("a slot is still showing the sequence's word, which is gone");
  if (!/^Section \d+$/.test(seqMap.opener || "")) say("a slot that held rows should be Section N, got " + JSON.stringify(seqMap.opener));
  if ("problem" in seqMap) say("an empty slot the sequence declared is still drawing");
  if (seqMap["sec-2"] !== "Fishbowl") say("a section with a real title lost it");
  if (seqMap["sec-1"] !== "Section 1") say("a nameless section should count down the whole day, got " + JSON.stringify(seqMap["sec-1"]));

  // Freeform: no sequence slots at all, so the leftovers number 1, 2, 3.
  const free = sectionsOf(cfg, { sequenceId: "__freeform", slots: {
    opener: { items: [{ id: "a" }] },
    two: { title: "Introduction", items: [{ id: "b" }] },
    three: { items: [{ id: "c" }] },
  } });
  const freeMap = Object.fromEntries(free);
  if (freeMap.two !== "Introduction") say("a written title was overwritten by a number");
  if (freeMap.opener === "opener") say("a Freeform day is still showing the raw slot key as a title");
  if (!/^Section \d+$/.test(freeMap.opener || "")) say("a leftover slot should be Section N, got " + JSON.stringify(freeMap.opener));
  if (!/^Section \d+$/.test(freeMap.three || "")) say("a second leftover slot should be Section N, got " + JSON.stringify(freeMap.three));
  if (freeMap.opener === freeMap.three) say("two nameless sections were given the same number");

  // A title that is only whitespace is not a title.
  const blank = Object.fromEntries(sectionsOf(cfg, { sequenceId: "__freeform", slots: { x: { title: "   ", items: [{ id: "a" }] } } }));
  if (blank.x !== "Section 1") say("a whitespace title should be treated as no title, got " + JSON.stringify(blank.x));
}

// The drawer's three shelves, against every kind that actually exists.
//
// Media / Activities / Notes only works if every kind lands on exactly one
// shelf. A kind that lands on none is a block that cannot be found from the
// dashboard at all, which is the failure nobody would notice until they went
// looking for a podcast during class.
{
  const say = (msg) => { console.error("  FAIL  drawer shelves: " + msg); failedEarly++; };
  const kinds = ["note", "link", "story", "activity", "question", "assignment", "board", "set",
    "video", "podcast", "book-chapter", "quote", "book", "post", "image", "study", "broadcast", "slides", "other"];
  kinds.forEach(k => {
    const hits = SHELVES.filter(s => s.holds(k)).map(s => s.id);
    if (hits.length !== 1) say(`"${k}" lands on ${hits.length} shelves (${hits.join(", ") || "none"}), want exactly 1`);
  });
  // And the ones with an obvious home are in it.
  const where = (k) => shelfOf(k);
  [["link", "media"], ["video", "media"], ["podcast", "media"], ["book-chapter", "media"],
   ["study", "media"], ["broadcast", "media"], ["slides", "media"], ["image", "media"],
   ["activity", "activities"], ["board", "activities"],
   ["note", "notes"], ["story", "notes"]].forEach(([k, want]) => {
    if (where(k) !== want) say(`"${k}" should be on ${want}, is on ${where(k)}`);
  });
  // Every shelf can make something, and what it makes belongs to it.
  SHELVES.forEach(s => {
    if (!s.make) say(s.id + " has nothing New can make");
    else if (shelfOf(s.make) !== s.id) say(`New on ${s.id} makes a "${s.make}", which files to ${shelfOf(s.make)}`);
  });
}

// The whole block under its row, and the day's notes under the day.
//
// A row was only the header of its block. A note's content, a photo and a
// game's questions were a click away in the drawer.
{
  const say = (m) => { console.error("  FAIL  block in the day: " + m); failedEarly++; };
  const none = () => {}; // smoke render, never pressed
  const draw = (el) => { try { return renderToString(el); } catch (e) { say("threw: " + e.message); return ""; } };

  const note = { id: "n1", type: "note", title: "All the summer's big sports stories",
    body: "Start with the Olympics, then https://example.com/story" };
  let html = draw(<Castable kind="Note" title={note.title} block={note} onSaveBody={none} onCast={none} onTick={none} />);
  if (!html.includes("Start with the Olympics")) say("a note's content is not on the day");
  if (!html.includes('href="https://example.com/story"')) say("a web address in the content is not a link");
  if (!html.includes("editable")) say("a note's content cannot be edited on the day");

  const photo = { id: "p1", type: "note", title: "Theo", media: { kind: "image", src: "https://example.com/theo.jpg" } };
  html = draw(<Castable kind="Note" title="Theo" block={photo} onCast={none} onTick={none} />);
  if (!html.includes('src="https://example.com/theo.jpg"')) say("a photo on a block is not shown");

  const game = { id: "g1", type: "set", title: "Weekly Game", children: ["q1", "q2"] };
  const kids = [{ id: "q1", type: "question", title: "One?" }, { id: "q2", type: "question", title: "Two?" }];
  html = draw(<Castable kind="Set" title="Weekly Game" block={game} kids={kids} onCast={none} onTick={none} />);
  if (!html.includes("Show 2 questions")) say("a game does not offer its questions");

  const board = { id: "bd", type: "board", title: "Exit", body: "x".repeat(900) };
  html = draw(<Castable kind="Board" title="Exit" block={board} onCast={none} onTick={none} />);
  if (!html.includes("Show all")) say("long content does not fold");
  if (html.includes("flow-body folded editable")) say("a board's posts are editable from the day");

  const spring = { ...fullPlan, spring: { date: "Apr 6", mine: "Gianna picture", students: "I'm off to Austin" } };
  html = draw(<FlowPanel plan={spring} seq={seq} seeds={seeds} castNow={none} dismiss={none} liveLabel={null}
    accent="#333" onClaim={none} features={[]} onFeature={none} planHref="/x" onSlidesClaim={none} onBlockClaim={none}
    where="COMM 1 · Sep 1" loose={[]} onAddScheduled={none} onAddItem={none} onRemoveItem={none}
    onMoveItem={none} onSetSequence={none} onSetSlotTitle={none} sequences={[seq]} onSaveDayNote={none} onSaveSpring={none} />);
  if (!html.includes("Gianna picture")) say("the Spring 2026 note is not under the day");
  if (!html.includes("off to Austin")) say("the Spring 2026 note for students is not under the day");
  if (!html.includes("a day note")) say("the day note is not under the day");
}

// The students' schedule: a week, broken into its days, each with a heading,
// the day's title and what is on it.
//
// Items were listed in the order they were added, so a reading put on Monday
// after the term was built sat under Friday's, and nothing said where a
// reading came from. Then they were one list under a week with a "Wed Sep 23"
// column. Andrew, 2026-09-20: "each week should have individual days with
// readings, a topic, and assignments due, so that means include sundays if
// there is something due on sundays. make the headings clear." 
{
  const say = (m) => { console.error("  FAIL  student schedule: " + m); failedEarly++; };
  const week = { id: "w1", topic: "Week one", dates: ["Sep 21", "Sep 23", "Sep 25"], items: [
    { id: "a", type: "reading", title: "Friday reading", url: "https://www.theatlantic.com/x", date: "Fri" },
    { id: "b", type: "reading", title: "Wednesday reading", url: "https://www.nytimes.com/y", date: "Wed" },
    { id: "c", type: "reading", title: "Monday reading", libId: "blk", date: "Mon" },
  ] };
  const blockOf = (id) => (id === "blk" ? { id: "blk", source: "Billings, Communication and Sport" } : null);
  let html = "";
  try {
    html = renderToString(<ScheduleDetail config={{ accent: "#333", scheduleWeeks: [] }} role="student"
      data={{ schedule: [week] }} blockOf={blockOf} />);
  } catch (e) { say("threw: " + e.message); }
  if (html) {
    const at = (t) => html.indexOf(t);
    if (!(at("Monday reading") < at("Wednesday reading") && at("Wednesday reading") < at("Friday reading"))) say("readings are not in day order");
    if (!html.includes("theatlantic.com")) say("a link's site is not shown as its source");
    // Andrew, 2026-09-21: "the schedule view for students is still too
    // cluttered ... why is the title of the day not as prominent as a reading."
    // The day's title is the heading, the date above it is a label, and each
    // reading is a card on the sunk surface.
    // Andrew, 2026-09-21: "i think each day needs its own card in a way. and
    // dont put 'nothing set for this day'."
    if ((html.match(/id="day-[a-z0-9-]*" style="background:var\(--surface-card\)/g) || []).length !== 3)
      say("the days are not cards of their own");
    if (html.includes("Nothing set for this day")) say("a day with nothing on it still says so");
    if (!/background:var\(--surface-sunk\);border-radius:12px/.test(html)) say("a reading is not a card on its own ground");
    if (/font-size:16px;color:var\(--text-primary\)">Monday reading/.test(html)) say("a reading is still as loud as the day");
    if (!html.includes("Billings, Communication and Sport")) say("a block's written source is not shown");
    // The heading says the day in full, and the class days are all there
    // even when nothing is set for one.
    ["Monday, September 21", "Wednesday, September 23", "Friday, September 25"].forEach(t => {
      if (!html.includes(t)) say("no heading for " + JSON.stringify(t)); });
    if (html.indexOf("Monday, September 21") > html.indexOf("Monday reading")) say("the day's heading is under its readings");
    if (!html.includes('id="day-sep-23"')) say("a day of the week has no anchor to link to");
    if ((html.match(/id="day-/g) || []).length !== 3) say("the anchors are not one per day: " + JSON.stringify(html.match(/id="day-[a-z0-9-]*"/g)));
    if (html.includes("Wed Sep 23")) say("a row still carries the date its heading already says");
  }

  // A deadline on a day the class does not meet. COMM 3's exercises are due on
  // Sundays, and the item sat under Friday reading "Due Sunday, Sep 27: ...",
  // because a week only knew its class dates.
  const due = { ...week, items: [{ id: "d", type: "assignment", title: "Framing exercise due", date: "Sun", asgId: "ex1" }] };
  let dueHtml = "";
  try {
    dueHtml = renderToString(<ScheduleDetail config={{ accent: "#333", path: "/comm3", scheduleWeeks: [] }} role="student"
      data={{ schedule: [due] }} blockOf={() => null} />);
  } catch (e) { say("a deadline threw: " + e.message); }
  // The Sunday is a day of the week now, headed and marked as no class,
  // because COMM 3's exercises are due on Sundays.
  if (dueHtml && !dueHtml.includes("Sunday, September 27")) say("a Sunday deadline has no day of its own");
  if (dueHtml && dueHtml.indexOf("Sunday, September 27") < dueHtml.indexOf("Friday, September 25")) say("the Sunday is not after the Friday");
  if (dueHtml && !dueHtml.includes("No class")) say("a day the class does not meet is not marked");
  if (dueHtml && (dueHtml.match(/id="day-/g) || []).length !== 4) say("the Sunday did not join the week's days");
  if (dueHtml && !dueHtml.includes('href="/comm3/challenges/ex1"')) say("a deadline does not open its assignment");
  // A day says what it is about, the same title the dashboard carries and the
  // same rule: written on a day, it covers the days after it until the next.
  {
    const titled = renderToString(<ScheduleDetail config={{ accent: "#333", scheduleWeeks: [] }} role="student"
      data={{ schedule: [week], dayPlans: { "Sep 23": { title: "Same event, different stories" } } }} blockOf={() => null} />);
    if (!titled.includes("Same event, different stories")) say("a day does not carry its title");
    if (titled.indexOf("Same event, different stories") < titled.indexOf("Wednesday, September 23")) say("the title is above the day it belongs to");
    // The title is the loudest thing in the day. "why is the title of the day
    // not as prominent as a reading. come on man."
    if (!/font-size:19px;font-weight:700[^>]*>Same event/.test(titled)) say("the day's title is not the heading of the day");
    // A day nobody has named falls back to the week's topic, and the week's
    // topic is the heading over the cards, so an unnamed day says the date and
    // nothing else rather than the same words three times down the week.
    const topic = renderToString(<ScheduleDetail config={{ accent: "#333", scheduleWeeks: [] }} blockOf={() => null}
      data={{ schedule: [{ ...week, topic: "Sport as spectacle" }] }} />);
    if ((topic.match(/Sport as spectacle/g) || []).length !== 1) say("an unnamed day repeats the week's topic");
  }
  // The instructor reads the schedule students read. Andrew, 2026-09-21: "i
  // want you to make my schedule view the same as their schedule view. if i
  // want to make changes, I'll do it in dashboard." The week composer that
  // used to open here is gone, so the page is the same page for both.
  {
    const mine = renderToString(<ScheduleDetail config={{ accent: "#333", scheduleWeeks: [] }} role="instructor"
      data={{ schedule: [week] }} blockOf={blockOf} update={noop} />);
    if (mine !== html) say("the instructor's schedule is not the students' schedule");
    if (/Add week|Planning/.test(mine)) say("the schedule still offers to be edited");
  }
  if (dateInWeek({ dates: ["Dec 7", "Dec 9"] }, "Fri") !== "Dec 11") say("the Friday of a two-day finals week is not Dec 11");
  // The badge names the weekday and the time. Dates carry no year and are read
  // as 2026, so this only means something while Dec 31 is more than a week off.
  if (Date.now() < new Date(2026, 11, 20).getTime() && dueText("Dec 31", "11:59 PM") !== "Due Thu Dec 31, 11:59 PM")
    say("an assignment's due badge does not say the weekday and the time: " + dueText("Dec 31", "11:59 PM"));
  if (dueText("Ongoing", "") !== "Ongoing") say("an ongoing assignment does not say Ongoing");
  // Thursday noon, due Friday night: tomorrow, not two days.
  {
    const was = Date.now;
    Date.now = () => new Date(2026, 9, 8, 12, 0).getTime();
    const t = dueText("Oct 9", "11:59 PM"), same = dueText("Oct 8", "11:59 PM"), gone = dueText("Oct 7", "11:59 PM");
    Date.now = was;
    if (t !== "Due tomorrow, 11:59 PM") say("Thursday noon, something due Friday night reads " + JSON.stringify(t));
    if (same !== "Due today, 11:59 PM") say("something due tonight reads " + JSON.stringify(same));
    if (gone !== "1 day past due") say("something due yesterday reads " + JSON.stringify(gone));
  }
}

// The comment box keeps the caret where the typing is.
//
// Andrew, 2026-09-21: "when i type in assignment details, the cursor keeps
// going to the beginning." The box is contentEditable and was handed its HTML
// on every render, so each draft save came back through the store and React
// replaced what was inside the node, putting the caret at the top of the box
// mid-sentence. Checked from the source, because the failure is a live caret in
// a real browser and the mistake is one line of JSX.
{
  const say = (m) => { console.error("  FAIL  comment box: " + m); failedEarly++; };
  const { readFileSync: readCard } = await import("node:fs");
  const src = readCard(new URL("../src/engine/AssignmentsCard.jsx", import.meta.url), "utf8");
  const editor = src.slice(src.indexOf("function RichEditor"));
  const body = editor.slice(0, editor.indexOf("\nfunction "));
  if (/dangerouslySetInnerHTML/.test(body)) say("the box is handed its HTML on every render again");
  if (!/editorRef\.current\.innerHTML = initialHtml/.test(body)) say("the box is never seeded with the draft it left off on");
  if (!/\}, \[\]\)/.test(body)) say("the seed runs on more than the first render");
  // A component made inside another component is a new type every render, and
  // React answers a new type by throwing the subtree away and building it
  // again. The log sits above the box being typed in.
  if (/function AssignmentLog[\s\S]{0,400}?const Wrap = \(/.test(src)) say("the log still makes a new row component on every render");
}

// One page's save cannot take another page's work with it.
//
// Andrew, 2026-09-21: "students are adding pictures and then it's going away.
// do we have the problem with people doing it at the same time?" Every save is
// the whole class as one page holds it, so two students onboarding in the same
// minute each wrote a class the other one was not in, and the second write won.
// Every save merges against the server now: what the page changed is the
// page's, and everything else is the server's.
{
  const say = (m) => { console.error("  FAIL  merging a save: " + m); failedEarly++; };
  // Two students, two photos, one minute. This is the bug he reported.
  {
    const base = { profiles: { ada: { hometown: "Fresno" } } };
    const mine = { ...base, profiles: { ...base.profiles, pepe: { avatar: "data:pepe" } } };
    const server = { ...base, profiles: { ...base.profiles, sym: { avatar: "data:sym" } } };
    const out = mergeClass(base, mine, server);
    if (!out.profiles.pepe?.avatar) say("the photo this page added did not land");
    if (!out.profiles.sym?.avatar) say("the photo the other student added was wiped out");
    if (out.profiles.ada?.hometown !== "Fresno") say("a profile nobody touched was lost");
  }
  // Two writes to one student, on different fields. A student uploads a photo
  // on their phone while their laptop still has the card open.
  {
    const base = { profiles: { ada: { hometown: "" } } };
    const mine = { ...base, profiles: { ada: { hometown: "Fresno" } } };
    const server = { ...base, profiles: { ada: { hometown: "", avatar: "data:ada" } } };
    const out = mergeClass(base, mine, server);
    if (out.profiles.ada.hometown !== "Fresno") say("the field this page typed did not land");
    if (!out.profiles.ada.avatar) say("the field the other screen wrote was wiped out");
  }
  // A branch this page never opened is the server's, whole. The day plan I
  // wrote on the dashboard while a student's phone sat open is the case that
  // costs the most.
  {
    const base = { dayPlans: { "Sep 23": { title: "One" } }, profiles: {} };
    const mine = { ...base, profiles: { pepe: { avatar: "data:x" } } };
    const server = { ...base, dayPlans: { "Sep 23": { title: "Rewritten while they typed" } } };
    const out = mergeClass(base, mine, server);
    if (out.dayPlans["Sep 23"].title !== "Rewritten while they typed") say("a page wrote over a day plan it never touched");
    if (!out.profiles.pepe) say("its own write did not land");
  }
  // Taking something out still takes it out, and a key only the server has
  // stays where it is.
  {
    const base = { pins: { a: 1, b: 2 } };
    const mine = { pins: { a: 1 } };
    const server = { pins: { a: 1, b: 2 }, requests: [{ id: "r1" }] };
    const out = mergeClass(base, mine, server);
    if ("b" in out.pins) say("a thing this page deleted came back");
    if (!out.requests) say("something only the server had was dropped");
  }
  // A page that changed nothing is handed the server, whole.
  {
    const base = { profiles: { ada: {} } };
    const server = { profiles: { ada: { avatar: "data:ada" } }, away: { "Sep 23": { pepe: true } } };
    const out = mergeClass(base, base, server);
    if (JSON.stringify(out) !== JSON.stringify(server)) say("a save that changed nothing still wrote something of its own");
  }
  // A list of rows merges by id. Two students posting under one prompt in the
  // same second is the case Andrew asked about after the photos.
  {
    const was = [{ id: "p1", text: "first" }];
    const mine = [...was, { id: "p2", text: "mine" }];
    const theirs = [...was, { id: "p3", text: "theirs" }];
    const out = mergeList(was, mine, theirs);
    if (out.length !== 3) say("two people posting at once lost a post: " + JSON.stringify(out.map(p => p.id)));
    if (out.map(p => p.id).join() !== "p1,p3,p2") say("the posts are not in the order they arrived: " + out.map(p => p.id).join());
  }
  // A row this page changed is this page's; a row it did not is the server's;
  // a row either side took out stays out.
  {
    const was = [{ id: "a", n: 1 }, { id: "b", n: 1 }, { id: "c", n: 1 }];
    const mine = [{ id: "a", n: 2 }, { id: "b", n: 1 }];
    const theirs = [{ id: "a", n: 1 }, { id: "b", n: 9 }, { id: "c", n: 1 }];
    const out = mergeList(was, mine, theirs);
    if (out.find(r => r.id === "a")?.n !== 2) say("a row this page changed was rolled back");
    if (out.find(r => r.id === "b")?.n !== 9) say("a row the other page changed was rolled back");
    if (out.find(r => r.id === "c")) say("a row this page deleted came back");
  }
  // Two screens on one row, different fields. The merge goes into the row.
  {
    const was = [{ id: "a", score: null, comment: "" }];
    const mine = [{ id: "a", score: 90, comment: "" }];
    const theirs = [{ id: "a", score: null, comment: "nice work" }];
    const out = mergeList(was, mine, theirs);
    if (out[0].score !== 90 || out[0].comment !== "nice work") say("two screens on one row lost half of it: " + JSON.stringify(out[0]));
  }
  // A page that moved rows about meant to, so its order is the one that keeps.
  {
    const was = [{ id: "a" }, { id: "b" }, { id: "c" }];
    const mine = [{ id: "c" }, { id: "a" }, { id: "b" }];
    const out = mergeList(was, mine, was);
    if (out.map(r => r.id).join() !== "c,a,b") say("a row dragged into place went back where it was");
  }
  // A line typed into the middle of a section stays in the middle once the
  // save comes back, and a row the other side added lands after the row it
  // was put after.
  {
    const was = { rows: [{ id: "a" }, { id: "b" }] };
    const mine = { rows: [{ id: "a" }, { id: "n" }, { id: "b" }] };
    const out = mergeClass(was, mine, was);
    if (out.rows.map(r => r.id).join() !== "a,n,b") say("a line typed into the middle went to the bottom: " + out.rows.map(r => r.id).join());
    const server = { rows: [{ id: "a" }, { id: "t" }, { id: "b" }] };
    const both = mergeClass(was, mine, server);
    const ids = both.rows.map(r => r.id);
    if (ids[0] !== "a" || ids[3] !== "b" || !ids.includes("n") || !ids.includes("t")) say("two lines typed into the middle from two machines did not both stay: " + ids.join());
    const theirsMoved = { rows: [{ id: "b" }, { id: "a" }] };
    const moved = mergeClass(was, mine, theirsMoved);
    if (moved.rows.map(r => r.id).join() !== "b,a,n") say("a row the other side moved went back, or the new line was lost: " + moved.rows.map(r => r.id).join());
  }
  // A list of plain values is a leaf, because in a list of values the order is
  // the meaning. The options under a question are the case that would break.
  {
    const was = { q: { id: "q1", options: ["This", "That", "The other"] } };
    const mine = { q: { id: "q1", options: ["This", "Something else", "The other"] } };
    const out = mergeClass(was, mine, was);
    if (out.q.options.join("|") !== "This|Something else|The other") say("a list of answers was shuffled by the merge: " + out.q.options.join("|"));
  }
  // Rows without ids are a leaf as well, and a list this page never touched is
  // the server's.
  {
    const base = { students: [{ id: "a" }], seats: [["a", "b"]], log: [{ id: "L1" }] };
    const mine = { ...base, students: [{ id: "a" }, { id: "b" }], seats: [["b", "a"]] };
    const server = { ...base, log: [{ id: "L1" }, { id: "L2" }] };
    const out = mergeClass(base, mine, server);
    if (out.students.length !== 2) say("the roster this page pasted did not land");
    if (out.seats[0].join() !== "b,a") say("a list with no ids in it was merged rather than taken whole");
    if (out.log.length !== 2) say("a list this page never touched was rolled back");
  }
  // A board post lands beside the posts that arrived while it was being typed.
  {
    const was = { boards: { b1: { id: "b1", posts: [] } } };
    const mine = { boards: { b1: { id: "b1", posts: [{ id: "m1", who: "Ada" }] } } };
    const server = { boards: { b1: { id: "b1", posts: [{ id: "s1", who: "Pepe" }, { id: "s2", who: "Sym" }] } } };
    const out = mergeClass(was, mine, server);
    if (out.boards.b1.posts.length !== 3) say("a board lost a post: " + JSON.stringify(out.boards.b1.posts.map(p => p.id)));
  }
  // The marks the room makes, through the same rule the attendance write uses.
  {
    const base = { away: {} };
    const mine = { away: { "Sep 23": { ada: true } } };
    const server = { away: { "Sep 23": { alan: true } } };
    const out = mergeClass(base, mine, server);
    if (!out.away["Sep 23"].ada || !out.away["Sep 23"].alan) say("two people marking the same day lost one of the marks");
  }
  // Merging twice changes nothing the first merge did not already settle.
  {
    const base = { profiles: {} };
    const mine = { profiles: { pepe: { avatar: "data:x" } } };
    const server = { profiles: { sym: { avatar: "data:y" } } };
    const once = mergeClass(base, mine, server);
    const twice = mergeClass(base, mine, once);
    if (JSON.stringify(once) !== JSON.stringify(twice)) say("saving the same state twice does not settle");
  }
  // And the save path itself asks the server before it writes.
  {
    const { readFileSync: readStore } = await import("node:fs");
    const src = readStore(new URL("../src/engine/store.js", import.meta.url), "utf8");
    if (!/saveAgainstServer\(key, p\.basis, v\)/.test(src)) say("a save no longer measures against what the server holds");
    // A day's work went missing on a laptop and nothing said so. Three things
    // hold that line: the words are kept in this browser until a save lands, a
    // save that fails is tried again, and what was held is merged back in the
    // next time the class opens here.
    if (!/keepPending\(key, next, p\.basis\)/.test(src)) say("work is no longer held in this browser until it saves");
    if (!/p\.queued\.unshift\(v\)/.test(src)) say("a save that fails is dropped instead of tried again");
    if (!/saveAgainstServer\(key, held\.base, held\.data\)/.test(src)) say("held work is no longer merged back in on load");
    if (!/dropPending\(key\)/.test(src)) say("the held copy is never cleared, so it would come back for ever");
    const boardSrc = readStore(new URL("../src/engine/boards.js", import.meta.url), "utf8");
    if (!/saveAgainstServer\(key, \{ boards: basis\.current \}/.test(boardSrc)) say("a board post is written without merging");
    if (/Promise\.resolve\(saveClass\(k, v\)\)/.test(src)) say("the plain overwrite is back in the save path");
  }
  // The photographs, which is most of what a class weighs, live one row over.
  {
    const say = (m) => { console.error("  FAIL  photographs: " + m); failedEarly++; };
    const face = "data:image/jpeg;base64,abc";
    const moved = withPhotos({ profiles: { Ann: { avatar: PHOTO_MARK, year: "Senior" } } }, { Ann: face });
    if (moved.profiles.Ann.avatar !== face) say("a picture in the photographs row does not reach the profile");
    if (moved.profiles.Ann.year !== "Senior") say("putting the picture back lost the rest of the card");
    // A class nobody has moved over yet still has its pictures on the profiles.
    const old = { profiles: { Ann: { avatar: face } } };
    if (withPhotos(old, {}) !== old) say("a class that was never moved over is rebuilt for nothing");
    if (withPhotos(old, { Ann: "data:image/jpeg;base64,zzz" }).profiles.Ann.avatar !== face)
      say("the photographs row overrode a picture the class still holds");
    // And writing a card sends the picture to the one and the words to the other.
    let wrote = null; let kept = null;
    saveProfile({ update: (fn) => { kept = fn({ profiles: {} }); }, setPhoto: (n, v) => { wrote = [n, v]; }, name: "Ann", profile: { avatar: face, year: "Senior" } });
    if (!wrote || wrote[1] !== face) say("the picture was not written to the photographs row");
    if (kept.profiles.Ann.avatar !== PHOTO_MARK) say("the class row kept the picture, which is the whole weight");
    if (kept.profiles.Ann.year !== "Senior") say("the rest of the card did not reach the class");
    if (!profileComplete({ ...kept.profiles.Ann, email: "a@b.c", about: "x", hometown: "x", motto: "x", goals: "x", priority: "x", strength: "x" }))
      say("a card whose picture moved reads as unfinished");
  }
}

// The day says what the game is called.
//
// Andrew, 2026-09-21: "so why is the game called Week 1, and why can't i change
// the name. for COMM 118 for Wednesdya." The game in the games list was called
// Week 1, the row copied that name when the game was dragged onto the day, and
// the row would not let him type. What students read comes off the row, so
// renaming the game left the day still saying Week 1 to the class.
{
  const say = (m) => { console.error("  FAIL  naming a game: " + m); failedEarly++; };
  const cfg = { accent: "#333", path: "/comm118", scheduleWeeks: [] };
  const draw = (flowItem) => renderToString(<ScheduleDetail config={cfg} blockOf={() => null}
    data={{ schedule: [{ id: "w1", dates: ["Sep 21", "Sep 23", "Sep 25"], items: [] }],
      dayPlans: { "Sep 23": { slots: { opener: { items: [flowItem] } } } } }} />);
  const named = draw({ id: "f1", gameId: "g-uuid", text: "Sports and spectacle" });
  if (!named.includes("Sports and spectacle")) say("the name written on the day is not what the class reads");
  // Emptied, it is still a game that happens in the room.
  const blank = draw({ id: "f1", gameId: "g-uuid", text: "" });
  if (!blank.includes("Game")) say("a game with its name taken off vanished from the schedule");
  // And the day plan lets him type it. Read from the source, because the doc is
  // a keyboard surface and what is being checked is that a row is not read only.
  {
    const { readFileSync: readDoc } = await import("node:fs");
    const doc = readDoc(new URL("../src/engine/DayDoc.jsx", import.meta.url), "utf8");
    if (/readOnly=\{!!\(seed \|\| it\.feature \|\| it\.gameId\)\}/.test(doc)) say("a game row is read only again");
    if (!/it\.gameId \? \(it\.text \|\| gameOf\(it\.gameId\)\?\.title\)/.test(doc)) say("the game's own title wins over the name written on the day");
    if (/!line\.it\.feature && !line\.it\.gameId\) onSaveItem/.test(doc)) say("typing on a game row is thrown away");
  }
}

// The front page, made shorter.
//
// Andrew, 2026-09-21: "i want the hero card to be half the height. it's too
// tall. and then for me, if i don't have a note for students, make it
// collapsed. also, remove the welcome card. for pinned links, make it
// collapsed unless i open it and do smoehting with it."
{
  const say = (m) => { console.error("  FAIL  the front page: " + m); failedEarly++; };
  const cfg = { accent: "#333", path: "/comm3", code: "COMM 3", scheduleWeeks: [],
    meets: [{ label: "", start: "09:15", end: "10:20" }], location: "Vari 133" };
  const day = { schedule: [{ id: "w1", topic: "Sport as spectacle", dates: ["Sep 21", "Sep 23", "Sep 25"], items: [] }],
    dayPlans: { "Sep 21": { title: "Same event, different stories" } } };
  const hero = (extra) => renderToString(<NextClassHero config={cfg} data={day} blockOf={() => null}
    section="" onOpen={noop} seat={{}} {...extra} />).replace(/<!-- -->/g, "");
  // What the card says, and what it stopped saying. Andrew, 2026-09-21:
  // "remove the time and location for class from the hero. also, if there are
  // more than 3 readings, just put readings, not 12 readings."
  {
    const html = hero({});
    if (/9:15 to 10:20|Vari 133/.test(html)) say("the time and the room are still on the card");
    // A number a student can hold in their head is worth saying. Twelve is not.
    const many = (n) => renderToString(<NextClassHero config={cfg} blockOf={() => null} section="" onOpen={noop} seat={{}}
      data={{ schedule: [{ id: "w1", dates: ["Sep 21"], items: Array.from({ length: n }, (_, i) => ({ id: "r" + i, type: "reading", title: "R" + i, date: "Mon" })) }] }} />).replace(/<!-- -->/g, "");
    if (!many(1).includes("1 reading") || many(1).includes("1 readings")) say("one reading does not read as one");
    if (!many(3).includes("3 readings")) say("three readings are not counted");
    if (!many(12).includes("Readings") || many(12).includes("12 readings")) say("twelve readings are still counted out");
  }
  // Nothing else came off the card.
  {
    const html = hero({});
    ["Next class", "Monday, September 21", "Same event, different stories", "Full schedule"].forEach(t => {
      if (!html.includes(t)) say("the card lost " + JSON.stringify(t)); });
    // The label is on the line the date is on, and the two ways on share a row.
    if (/Next class<\/span><\/div>/.test(html)) say("the label is still on a row of its own");
    if (!/padding:16px/.test(html)) say("the card still carries its old padding");
    if (/font-size:30px|font-size:26px/.test(html)) say("the day's title is still the old size");
  }
  // His note, folded away, and the label is the switch both ways. Andrew,
  // 2026-09-21: "how can i recollapse the note, both after filling in or not
  // filling in?"
  {
    const quiet = hero({ instructor: true, update: noop });
    if (quiet.includes("<textarea")) say("an empty note still takes a box on the card");
    if (!quiet.includes("Note to students")) say("there is no way to write a note");
    // And the way in looks like something to press. Andrew, 2026-09-21: "hey
    // how come i cant change teh note on the front page now." It was drawn in
    // the same small caps as the label above it, so it read as a caption. The
    // way in is the pill beside the label now: Write a note, or Edit.
    {
      const chunk = quiet.slice(quiet.indexOf("Note to students"), quiet.indexOf("Write a note"));
      if (!/border-radius:999px/.test(chunk) || !/border:1px solid/.test(chunk)) say("the way into the note is drawn as a label rather than a button");
    }
    // Written, and shut: the words, the way the class reads them, and no box.
    const written = { ...day, dayPlans: { "Sep 21": { ...day.dayPlans["Sep 21"], studentNote: "Bring the photo." } } };
    const loud = renderToString(<NextClassHero config={cfg} data={written} blockOf={() => null}
      section="" onOpen={noop} seat={{}} instructor update={noop} />);
    if (!loud.includes("Bring the photo.")) say("a note he has written is not on his card");
    if (loud.includes("<textarea")) say("a written note opens the box before he asks for it");
    if (!loud.includes("Note to students")) say("there is no way back into a note he has written");
    // Edit, Save and Cancel, and nothing saves on its own. Andrew,
    // 2026-09-24: "i added a note for students, adn then the note goes away.
    // come on. this is ahppening too much you need to put edit and save
    // buttons on the note to students, card for students, etc."
    if (!quiet.includes("Write a note")) say("an empty note has no way in");
    if (!loud.includes(">Edit<")) say("a written note has no Edit");
    const home = readFileSync(new URL("../src/engine/HomeCards.jsx", import.meta.url), "utf8");
    const noteSrc = home.slice(home.indexOf("function NoteEditor("), home.indexOf("export function NextClassHero("));
    if (/onBlur/.test(noteSrc)) say("the note still saves when the box is left");
    if (!/pill\("Save", save, true\)/.test(noteSrc) || !/pill\("Cancel", cancel\)/.test(noteSrc)) say("the note box has no Save and Cancel");
    if (!/const edit = \(\) => \{ setDraft\(value \|\| ""\)/.test(noteSrc)) say("Edit does not open the box on what is saved at that moment");
    if (!/<SaveWord /.test(noteSrc)) say("Save says nothing back");
    // The word back, from the store's own account of the save.
    const { saveWord } = await import("../src/engine/SaveWord.jsx");
    if (saveWord({ busy: true }).text !== "Saving...") say("a save on its way does not say so");
    if (saveWord({ busy: false }).text !== "Saved") say("a landed save does not say Saved");
    if (!saveWord({ trouble: true }).bad || !/Not saved/.test(saveWord({ trouble: true }).text)) say("a save that has not landed reads as fine");
    if (!saveWord({}, false).bad || !/Offline/.test(saveWord({}, false).text)) say("offline reads as fine");
    const stuck = renderToString(<NextClassHero config={cfg} data={written} blockOf={() => null}
      section="" onOpen={noop} seat={{}} instructor update={noop} saving={{ trouble: true }} />);
    if (stuck.includes("Not saved")) say("the note reports on a save before Save has been pressed");
  }
  // The pins are the card. The boxes and the Unpin buttons wait behind the word.
  {
    const pins = { pins: [{ id: "p1", title: "The syllabus", url: "https://example.test/s" }] };
    const mine = renderToString(<PinnedLinks data={pins} update={noop} instructor seat={{}} />);
    if (!mine.includes("The syllabus")) say("his own pins are not on his page");
    if (mine.includes("<input")) say("the pin boxes are open before he asks for them");
    if (mine.includes("Unpin")) say("the Unpin buttons are up before he asks for them");
    if (!mine.includes("Pinned")) say("there is no way to open the pins");
    const theirs = renderToString(<PinnedLinks data={pins} update={noop} seat={{}} />);
    if (!theirs.includes("The syllabus")) say("students cannot see a pinned link");
    if (theirs.includes("<input")) say("students are offered the pin boxes");
    // A class with nothing pinned is one line for him and no card for them.
    if (renderToString(<PinnedLinks data={{}} update={noop} seat={{}} />)) say("an empty pin card still takes room on their page");
    if (!renderToString(<PinnedLinks data={{}} update={noop} instructor seat={{}} />).includes("Pinned")) say("he cannot pin the first link");
  }
}

// The roster, two across.
//
// Andrew, 2026-09-21: "let's give the roster treatment a 3 across, centered
// avatar, name in bold, year adn home town below, motto below that."
{
  const say = (m) => { console.error("  FAIL  the roster: " + m); failedEarly++; };
  const cfg = { accent: "#333", code: "COMM 3", students: [
    { name: "Ada Lovelace" }, { name: "Grace Hopper" }, { name: "Alan Turing" }, { name: "Pepe LeFritz" },
  ] };
  const data = { students: cfg.students, profiles: {
    "Ada Lovelace": { year: "Junior", hometown: "Fresno", motto: "Measure twice" },
    "Grace Hopper": { hometown: "Sacramento" },
  } };
  const html = renderToString(<RosterDetail config={cfg} role="student" data={data} update={noop} name="Pepe LeFritz" />);
  if (!/grid-template-columns:repeat\(2, ?minmax\(0, ?1fr\)\)/.test(html)) say("the roster is not two across");
  // And his own, which is a different surface. Andrew, 2026-09-21: "roster is
  // still not three across. maybe it is for students, but not for me."
  {
    const mine = renderToString(<RosterDetail config={cfg} role="instructor" data={data} update={noop} name="" />);
    if (!/grid-template-columns:repeat\(2, ?minmax\(0, ?1fr\)\)/.test(mine)) say("his own roster is not two across");
    if (!mine.includes("Junior · Fresno")) say("his cards do not carry the year and the hometown");
    if (!mine.includes("Measure twice")) say("his cards do not carry the motto");
    if (!mine.includes("Search students")) say("he lost the search box");
    if (!mine.includes("Roster and logins")) say("he lost the way to the roster and the logins");
    // A student who has answered nothing says so, on his side only.
    if (!mine.includes("Profile not filled in yet")) say("he cannot see who has not filled anything in");
    if (html.includes("Profile not filled in yet")) say("students are told who has not filled anything in");
  }
  ["Ada Lovelace", "Grace Hopper", "Alan Turing"].forEach(n => {
    if (!html.includes(n)) say(n + " is not on the roster"); });
  if (!html.includes("Junior · Fresno")) say("the year and the hometown are not on the card");
  if (!html.includes("Measure twice")) say("the motto is not on the card");
  // Andrew, 2026-09-21: "motto should be in italics."
  if (!/font-style:italic[^>]*>Measure twice/.test(html)) say("the motto is not in italics");
  if (!/font-weight:700[^>]*>Ada Lovelace|Ada Lovelace/.test(html)) say("the name is not in bold");
  // A student who has answered nothing is a face and a name, with no empty
  // lines under it.
  const turing = html.slice(html.indexOf("Alan Turing"));
  if (/· <\/div>|>·</.test(turing)) say("a student with nothing filled in carries an empty line");
  // The card stacks: avatar, then name, then where they are from, then the motto.
  const ada = html.slice(html.indexOf("Ada Lovelace") - 400, html.indexOf("Measure twice"));
  if (ada.indexOf("Ada Lovelace") > ada.indexOf("Junior · Fresno")) say("the name is under the year and the hometown");
  if (!/align-items:center/.test(ada)) say("the card is not centred");
}

// The inbox is the class, read like mail.
//
// Andrew, 2026-09-21: "also my inbox still has the 10 test students, not he
// current students. fix that, and make it look like an email inbox. should
// have all students, but sort by most recent message, and bold messages that
// are noew."
{
  const say = (m) => { console.error("  FAIL  the inbox: " + m); failedEarly++; };
  // A class config ships with placeholder names so a new class has a page to
  // look at. The roster he pastes lands in the store, and that is the class.
  const cfg = { accent: "#333", code: "COMM 3", students: [{ name: "Placeholder One" }, { name: "Placeholder Two" }] };
  const real = [{ name: "Ada Lovelace" }, { name: "Grace Hopper" }, { name: "Alan Turing" }];
  if (rosterOf(cfg, { students: real }).length !== 3) say("the class is not the roster in the store");
  if (rosterOf(cfg, { students: [] }).length !== 2) say("a class nobody has pasted yet has no names at all");
  if (rosterOf(cfg, {}).map(s => s.name).join() !== "Placeholder One,Placeholder Two") say("a class with no store falls back to nothing");
  const t0 = Date.parse("2026-09-20T17:00:00Z");
  const data = { students: real, threads: {
    "Ada Lovelace": [{ id: "m1", ts: t0, from: "student", kind: "note", text: "Can I turn it in late?" }],
    "Alan Turing": [{ id: "m2", ts: t0 + 60000, from: "student", kind: "note", text: "Which room are we in?" },
      { id: "m3", ts: t0 + 120000, from: "instructor", kind: "note", text: "Vari 133." }],
  } };
  const html = renderToString(<MessagesDetail config={cfg} role="instructor" data={data} update={noop} />);
  if (html.includes("Placeholder One")) say("the inbox still lists the names the config ships with");
  ["Ada Lovelace", "Grace Hopper", "Alan Turing"].forEach(n => {
    if (!html.includes(n)) say(n + " is not in the inbox"); });
  // Newest thread first, then the ones nobody has written to, by last name.
  const at = (t) => html.indexOf(t);
  if (!(at("Alan Turing") < at("Ada Lovelace") && at("Ada Lovelace") < at("Grace Hopper")))
    say("the inbox is not sorted by the most recent message");
  // Bold is a student still waiting on an answer. Turing has been answered.
  // One row is one button, so the row is the chunk that holds the name.
  const row = (n) => (html.split("<button").find(chunk => chunk.includes(n)) || "");
  // The name's own weight, not the initials in the circle, which are always
  // heavy.
  const weightOf = (n) => (row(n).match(/font-size:16px;font-weight:(\d+)/) || [])[1];
  if (weightOf("Ada Lovelace") !== "700") say("a student waiting on a reply is not bold: " + weightOf("Ada Lovelace"));
  if (weightOf("Alan Turing") === "700") say("a thread he has answered is still bold");
  if (weightOf("Grace Hopper") === "700") say("a student who has never written is bold");
  if (!html.includes("Can I turn it in late?")) say("the inbox does not preview the message");
  if (!html.includes("No messages yet")) say("a student with no thread has no line of their own");
  // And the tile on the front page counts the same class.
  const tile = renderToString(<div>{MessagesSummary({ config: cfg, role: "instructor", data })}</div>);
  if (!tile.includes("1")) say("the card does not count who is waiting: " + tile);
}

// A card the class reads before the site.
//
// Andrew, 2026-09-21: "i want to create a card that will be there next time
// students log in", with his own words on it, and "get rid of it after 11:30
// tomorrow morning."
{
  const say = (m) => { console.error("  FAIL  the notice: " + m); failedEarly++; };
  const words = "I'd love to see you in office hours.";
  const until = Date.parse("2026-09-22T18:30:00Z");   // 11:30 in California
  const before = until - 3600000, after = until + 60000;
  const set = setNotice({ students: [] }, words, until);
  if (!set.notice?.id) say("a notice written is not a notice stored");
  if (set.notice.text !== words) say("the words were changed on the way in");
  // Every student, until they have read it.
  if (!noticeFor(set, "Ada Lovelace", before)) say("a student is not shown the card");
  const read = markNoticeRead(set, "Ada Lovelace");
  if (noticeFor(read, "Ada Lovelace", before)) say("a student who read it is shown it again");
  if (!noticeFor(read, "Alan Turing", before)) say("one student reading it took it off everybody else");
  // And it stops on its own.
  if (noticeFor(set, "Ada Lovelace", after)) say("the card is still up after the time he set");
  if (!noticeLive(set, before) || noticeLive(set, after)) say("a card with a deadline does not keep to it");
  // New words are a new card, so the class reads it again.
  const next = setNotice(read, words + " Vari 206.", until);
  if (!noticeFor(next, "Ada Lovelace", before)) say("a student who read the last card does not see the new one");
  // Taken down, there is nothing to show and nothing left in the store.
  const down = setNotice(next, "", 0);
  if (down.notice || noticeFor(down, "Alan Turing", before)) say("a card taken down is still up");
  // The card itself, and his side of it.
  const cfg = { accent: "#333", code: "COMM 118", instructor: { name: "Dr. Ishak", photo: "data:image/png;base64,iVBORw0KGgo=" } };
  const card = renderToString(<NoticeCard config={cfg} text={words} onDone={noop} />);
  if (!card.includes("love to see you in office hours")) say("the card does not carry his words");
  if (!card.includes("COMM 118")) say("the card does not say which class it is for");
  // Andrew, 2026-09-21: "where there's a message from me, can you say: A
  // message from Dr. Ishak, and put my vatar?"
  if (!card.includes("A message from Dr. Ishak")) say("the card does not say who it is from");
  if (!card.includes("<img")) say("his face is not on the card");
  if (card.indexOf("A message from Dr. Ishak") > card.indexOf("love to see you")) say("who it is from is under the words rather than over them");
  const noFace = renderToString(<NoticeCard config={{ accent: "#333", code: "COMM 118" }} text={words} onDone={noop} />);
  if (noFace.includes("<img")) say("a class with no photo of him draws one anyway");
  if (!card.includes("Go to the site")) say("there is nothing to press on the card");
  // Andrew, 2026-09-21: "the go to the site button is too close to the bottom.
  // can we put it right under the text?"
  if (/margin-top:auto/.test(card)) say("the button is still pushed to the foot of the screen");
  const mine = renderToString(<NoticeWriter data={set} update={noop} seat={{}} />);
  if (!mine.includes("Card for students")) say("he has no way to the card");
  if (!mine.includes("love to see you in office hours")) say("he cannot see what the card says");
  if (mine.includes("<textarea")) say("the box is open before he asks for it");
  // Opened with Edit on what is saved at that moment, not seeded once before
  // the class has loaded, which opened an empty box over a card that was there.
  if (!mine.includes(">Edit<")) say("a written card has no Edit");
  const blank = renderToString(<NoticeWriter data={{}} update={noop} seat={{}} />);
  if (!blank.includes("Write a card")) say("an empty card has no way in");
  const nsrc = readFileSync(new URL("../src/engine/NoticeCard.jsx", import.meta.url), "utf8");
  if (!/const edit = \(\) => \{ setDraft\(now\?\.text \|\| ""\)/.test(nsrc)) say("Edit does not open the card on what is saved at that moment");
  if (!/pill\("Cancel", cancel\)/.test(nsrc)) say("the card has no Cancel");
  if (!/<SaveWord /.test(nsrc)) say("Save on the card says nothing back");
}

// Switching classes keeps the page.
//
// Andrew, 2026-09-21: "when i switch between classes, it sends me to dashboard.
// always send me to the same page i'm on between classes."
{
  const say = (m) => { console.error("  FAIL  switching classes: " + m); failedEarly++; };
  const cases = [
    ["/comm118/dashboard", "/comm118", "/dashboard"],
    ["/comm118/grade", "/comm118", "/grade"],
    ["/comm118/board", "/comm118", "/board"],
    // A day, a challenge or a student belongs to the class it is in.
    ["/comm118/dashboard/oct-7", "/comm118", "/dashboard"],
    ["/comm118/schedule/sep-23", "/comm118", "/schedule"],
    ["/comm118/challenges/wc1", "/comm118", "/challenges"],
    // The home page of a class is the home page of the other one.
    ["/comm118", "/comm118", ""],
    ["/comm118/", "/comm118", ""],
    // Somewhere that is not inside this class at all falls back to its home.
    ["/plan", "/comm118", ""],
    ["/comm1188/dashboard", "/comm118", ""],
  ];
  cases.forEach(([path, base, want]) => {
    const got = pageOf(path, base);
    if (got !== want) say(JSON.stringify(path) + " goes to " + JSON.stringify(got) + " rather than " + JSON.stringify(want));
  });
  const menu = readFileSync(new URL("../src/engine/ClassMenu.jsx", import.meta.url), "utf8");
  if (/go\(c\.path \+ "\/dashboard"\)/.test(menu)) say("the switcher sends him to the dashboard again");
  if (!/go\(c\.path \+ samePage\(\)\)/.test(menu)) say("the switcher does not carry the page across");
}

// Three readings, then the box.
//
// Andrew, 2026-09-21: "if there's more than 3 readings in a day, put the 3
// readings adn then and exapnad all readings box." COMM 118 sets six and seven
// on a day, and a day that long pushes the next day off the screen.
{
  const say = (m) => { console.error("  FAIL  a long reading day: " + m); failedEarly++; };
  const mk = (n, type) => Array.from({ length: n }, (_, i) => ({ id: type + i, type, title: type + " " + (i + 1), date: "Mon" }));
  const cfg = { accent: "#333", path: "/comm3", scheduleWeeks: [] };
  const draw = (items) => renderToString(<ScheduleDetail config={cfg} blockOf={() => null}
    data={{ schedule: [{ id: "w1", dates: ["Sep 21", "Sep 23", "Sep 25"], items }] }} />);
  // Seven readings: three of them, and the box.
  {
    const html = draw(mk(7, "reading"));
    const shown = (html.match(/Reading<\/span>/g) || []).length;
    if (shown !== 3) say("a day of seven readings shows " + shown + " of them");
    if (!html.includes("Expand all readings")) say("there is no way to see the rest");
    if (html.includes("reading 4")) say("a folded reading is in the page anyway");
  }
  // Three is not more than three, so nothing folds and there is no box.
  {
    const html = draw(mk(3, "reading"));
    if ((html.match(/Reading<\/span>/g) || []).length !== 3) say("a day of three readings does not show all three");
    if (html.includes("Expand all readings")) say("a day of three readings offers to expand");
  }
  // A challenge is due whether the list is open or not, so it is never folded
  // away and never counted. The games on a day come off the day plan rather
  // than the week, which is why this one is written there.
  {
    const items = [...mk(4, "reading"), { id: "a1", type: "assignment", title: "Interview due", date: "Mon" }];
    const html = renderToString(<ScheduleDetail config={cfg} blockOf={() => null}
      data={{ schedule: [{ id: "w1", dates: ["Sep 21", "Sep 23", "Sep 25"], items }],
        dayPlans: { "Sep 21": { slots: { opener: { items: [{ id: "f1", feature: "Game" }] } } } } }} />);
    if (!html.includes("Interview due")) say("a deadline was folded away with the readings");
    if (!html.includes("Game")) say("the game was folded away with the readings");
    if ((html.match(/Reading<\/span>/g) || []).length !== 3) say("the readings did not fold down to three");
  }
  // Two readings and two challenges is four rows and nothing to expand.
  {
    const html = draw([...mk(2, "reading"), { id: "a1", type: "assignment", title: "One due", date: "Mon" },
      { id: "a2", type: "assignment", title: "Two due", date: "Mon" }]);
    if (html.includes("Expand all readings")) say("challenges were counted as readings");
  }
}

// Saying you will not be there.
//
// Andrew, 2026-09-21: "create a checkbox on the schedule next to each day for
// the students. it should start checked. it should say 'I'll be there' next to
// it. students can uncheck it, and when they do, on my page as instructor, it
// shows who will not be in attendance." And: "i see the names in the schedule.
// every day. no reason, split my list by sitting."
{
  const say = (m) => { console.error("  FAIL  attendance: " + m); failedEarly++; };
  const cfg = { accent: "#333", path: "/comm3", scheduleWeeks: [],
    meets: [{ label: "8:00", start: "08:00", end: "09:05" }, { label: "10:30", start: "10:30", end: "11:35" }],
    students: [
      { name: "Ada Lovelace", section: "8:00" },
      { name: "Grace Hopper", section: "8:00" },
      { name: "Alan Turing", section: "10:30" },
    ] };
  const week = { id: "w1", topic: "Week one", dates: ["Sep 21", "Sep 23", "Sep 25"], items: [] };
  const base = { schedule: [week], students: cfg.students };

  // The store holds the exceptions, because everybody starts here.
  const one = setAway(base, "Sep 23", "ada-lovelace", true);
  if (!isAway(one, "Sep 23", "ada-lovelace")) say("a student who unchecked the box is not marked");
  if (isAway(one, "Sep 23", "alan-turing")) say("a student who touched nothing is marked");
  if (isAway(one, "Sep 21", "ada-lovelace")) say("a mark on one day landed on another");
  const back = setAway(one, "Sep 23", "ada-lovelace", false);
  if (JSON.stringify(back.away) !== "{}") say("checking the box again leaves something behind: " + JSON.stringify(back.away));

  // Two phones in one minute. Each holds the class as it was before the other
  // marked, and the write that lands second must not take the first mark with
  // it. This is the bug that ate a room's answers, in a different map.
  const ada = setAway(base, "Sep 23", "ada-lovelace", true);
  const turing = setAway(base, "Sep 23", "alan-turing", true);
  const both = mergeAway(turing, base, ada);
  if (!isAway(both, "Sep 23", "ada-lovelace")) say("the second write dropped the first student's mark");
  if (!isAway(both, "Sep 23", "alan-turing")) say("the second write dropped its own mark");
  // Taking a mark back is a change too, and it survives the same merge.
  const undo = mergeAway(setAway(ada, "Sep 23", "ada-lovelace", false), ada, both);
  if (isAway(undo, "Sep 23", "ada-lovelace")) say("checking the box again did not clear the mark");
  if (!isAway(undo, "Sep 23", "alan-turing")) say("one student checking the box cleared another student's mark");
  // Everything the mark did not touch belongs to whoever did touch it. A day
  // plan written on the dashboard while a phone sat open is the case that
  // matters, because the phone's copy of the class is a minute old.
  const taught = { ...ada, dayPlans: { "Sep 23": { title: "Same event, different stories" } } };
  const after = mergeAway(turing, base, taught);
  if (after.dayPlans?.["Sep 23"]?.title !== "Same event, different stories") say("a mark wrote over a day plan it never touched");
  if (!isAway(after, "Sep 23", "ada-lovelace")) say("a mark on the server was lost by a page that had not seen it");

  // The names, in the sittings they belong to.
  const out = setAway(setAway(base, "Sep 23", "ada-lovelace", true), "Sep 23", "alan-turing", true);
  const groups = awayBySitting(cfg, out, "Sep 23");
  if (groups.map(g => g.label).join("|") !== "8:00|10:30") say("the list is not split by sitting: " + JSON.stringify(groups.map(g => g.label)));
  if (groups[0].rows.map(r => r.name).join(", ") !== "Ada Lovelace") say("the 8:00 list is wrong: " + JSON.stringify(groups[0].rows));
  if (awayBySitting(cfg, base, "Sep 23").length) say("a day nobody is missing has a list");
  // A class that meets once has nothing to tell apart, so there is one group
  // and no label on it.
  const single = awayBySitting({ ...cfg, meets: [{ label: "9:15", start: "09:15", end: "10:20" }] }, out, "Sep 23");
  if (single.length !== 1 || single[0].label !== "") say("a class with one sitting still split its list");

  // The box on the schedule, checked until a student says otherwise.
  const asStudent = renderToString(<ScheduleDetail config={cfg} data={base} blockOf={() => null} me="Ada Lovelace" mark={noop} />);
  if (!/I(&#x27;|')ll be there/.test(asStudent)) say("a student is not asked whether they will be there");
  if ((asStudent.match(/type="checkbox"/g) || []).length !== 3) say("the three class days do not each carry a box");
  if ((asStudent.match(/checked=""/g) || []).length !== 3) say("the box does not start checked");
  // On the day's own line, beside the date. Andrew, 2026-09-21: "attendance
  // click button needs to be in the same line as the class date, except on the
  // hero." So the box comes between that day's heading and whatever is set for
  // the day, and there is nothing between the heading and the box but the row
  // they share.
  {
    const at = (t) => asStudent.indexOf(t);
    if (!(at("Monday, September 21") < at("type=\"checkbox\"") && at("type=\"checkbox\"") < at("Wednesday, September 23")))
      say("the box is not on the line the day heading is on");
    const between = asStudent.slice(at("Monday, September 21"), at("type=\"checkbox\""));
    if ((between.match(/<div/g) || []).length) say("the box is under the day heading rather than beside it");
  }
  const asMarked = renderToString(<ScheduleDetail config={cfg} data={out} blockOf={() => null} me="Ada Lovelace" mark={noop} />);
  if ((asMarked.match(/checked=""/g) || []).length !== 2) say("the day a student said they would miss is still ticked");
  if (asMarked.includes("Alan Turing")) say("a student can read who else will be away");
  // A day the class does not meet in the room takes no answer.
  const off = { ...base, dayPlans: { "Sep 23": { noMeeting: true } } };
  const asOff = renderToString(<ScheduleDetail config={cfg} data={off} blockOf={() => null} me="Ada Lovelace" mark={noop} />);
  if ((asOff.match(/type="checkbox"/g) || []).length !== 2) say("a day with no in-person meeting still asks who is coming");
  // A page being read by nobody in particular, which is what /features is.
  if (renderToString(<ScheduleDetail config={cfg} data={base} blockOf={() => null} />).includes("type=\"checkbox\"")) say("a page with no student in it drew a box");

  // My side of the same days.
  const asMe = renderToString(<ScheduleDetail config={cfg} data={out} blockOf={() => null} instructor />);
  if (asMe.includes("type=\"checkbox\"")) say("the instructor is asked whether he will be there");
  if (!asMe.includes("Will not be in attendance")) say("the schedule does not say who will be away");
  if (asMe.indexOf("Ada Lovelace") > asMe.indexOf("Alan Turing")) say("the sittings are out of order");
  if (asMe.indexOf("10:30") < asMe.indexOf("Ada Lovelace")) say("a name is under the wrong sitting");
  if (renderToString(<ScheduleDetail config={cfg} data={base} blockOf={() => null} instructor />).includes("Will not be in attendance"))
    say("a day nobody is missing still carries the line");

  // And on the card both of us open first.
  {
    const hero = renderToString(<NextClassHero config={cfg} data={base} blockOf={() => null} section="" onOpen={noop} seat={{}} me="Ada Lovelace" mark={noop} />);
    if (!/I(&#x27;|')ll be there/.test(hero)) say("the next class card does not ask a student whether they will be there");
    const heroMine = renderToString(<NextClassHero config={cfg} data={setAway(base, "Sep 21", "ada-lovelace", true)} blockOf={() => null} section="" onOpen={noop} seat={{}} instructor update={noop} />);
    if (!heroMine.includes("Ada Lovelace")) say("the next class card does not say who will be away");
    if (heroMine.includes("type=\"checkbox\"")) say("the next class card asks the instructor whether he will be there");
  }

  // The write itself. A read that comes back with nothing is a failed read as
  // often as it is an empty class, and there is no telling them apart, so a
  // class this page holds data for is never written on top of.
  {
    const real = window.storage;
    warmClassData("smoke-away", base);
    let wrote = null;
    window.storage = { get: async () => null, set: async (k, v) => { wrote = v; return { key: k }; } };
    const refused = await saveMerged("smoke-away", prev => setAway(prev, "Sep 23", "ada-lovelace", true), mergeAway);
    if (refused || wrote) say("a read that failed still wrote the whole class");
    const server = { ...base, away: { "Sep 23": { "alan-turing": true } }, dayPlans: { "Sep 23": { title: "Written while the phone sat open" } } };
    window.storage = { get: async () => ({ value: JSON.stringify(server) }), set: async (k, v) => { wrote = v; return { key: k }; } };
    const saved = await saveMerged("smoke-away", prev => setAway(prev, "Sep 23", "ada-lovelace", true), mergeAway);
    if (!saved) say("the write did not land");
    else {
      if (!isAway(saved, "Sep 23", "ada-lovelace")) say("the write did not carry its own mark");
      if (!isAway(saved, "Sep 23", "alan-turing")) say("the write dropped the mark the server held");
      if (saved.dayPlans?.["Sep 23"]?.title !== "Written while the phone sat open") say("the write went over a day plan it never touched");
    }
    window.storage = real;
  }

  // The same write on a class split into two rows. The roster is on the plan
  // row, and saying you will not be there used to empty the plan row in this
  // browser, which put the student off the class.
  {
    const real = window.storage;
    const key = "smoke-away-split";
    classKeys.add(key);
    const plan = { students: [{ name: "Ada Lovelace" }], schedule: base.schedule || [] };
    const rest = { away: {} };
    warmClassData(key, { ...plan, ...rest });
    window.storage = { get: async () => ({ value: JSON.stringify(rest) }), set: async (k) => ({ key: k }) };
    const saved = await saveMerged(key, prev => setAway(prev, "Sep 23", "ada-lovelace", true), mergeAway);
    if (!saved) say("the write on a split class did not land");
    const view = mergedView(key);
    if (!view || !(view.students || []).length) say("saying you will not be there took the roster off the class");
    else if (!isAway(view, "Sep 23", "ada-lovelace")) say("the split class does not hold the mark");
    window.storage = real;
    classKeys.delete(key);
  }
}

// Two hooks on one class, and the echo of a save landing between two lines.
//
// Andrew, 2026-09-27: "the dashboard keeps not saving what i write on it."
// The bar's Horn read the class the dashboard was typing into, took the echo
// of the dashboard's own save, and put that older state where the next
// keystroke would build on it. The pipeline is one per class now, so a state
// the server sends back is taken only when nothing is on its way and it is
// not one this page sent.
{
  const say = (m) => { console.error("  FAIL  one pipeline: " + m); failedEarly++; };
  const real = window.storage;
  const key = "smoke-pipe";
  let server = { note: "", lines: { a: "one" } };
  const holds = [];
  const writes = [];
  window.storage = {
    get: async () => ({ value: JSON.stringify(server) }),
    set: (k, v) => new Promise(resolve => holds.push(() => { server = JSON.parse(v); writes.push(server); resolve({ key: k }); })),
    onUpdate: () => () => {},
  };
  const tick = () => new Promise(r => setTimeout(r, 0));
  const release = async () => { await tick(); await tick(); const h = holds.shift(); if (h) h(); await tick(); await tick(); };
  try {
    takeServer(key, server);
    // Line one is typed and its save goes out. Line two is typed while that
    // save is in the air.
    const s1 = pushUpdate(key, prev => ({ ...prev, lines: { ...prev.lines, b: "discuss themes" } }));
    const s2 = pushUpdate(key, prev => ({ ...prev, lines: { ...prev.lines, c: "discuss assignment" } }));
    if (!inFlight(key)) say("nothing is in flight with a save out and a state waiting");
    // The server reads back what it had, on a focus or an echo, while the
    // save is still out. The other hook used to take this.
    if (takeServer(key, { note: "", lines: { a: "one" } })) say("an older state was taken while a save was in flight");
    let next = pushUpdate(key, prev => prev);
    if (next.lines.c !== "discuss assignment") say("the second line was lost to a re-read during the save");
    await release();
    if (!writes[0] || writes[0].lines.b !== "discuss themes") say("the first save did not carry the first line");
    // The echo of the first save arrives once it has landed, while the second
    // is out.
    if (takeServer(key, s1)) say("the echo of the first save was taken while the second was out");
    await release();
    if (!writes[1] || writes[1].lines.c !== "discuss assignment") say("the second save did not carry the second line");
    if (inFlight(key)) say("something is still in flight after every save landed");
    // A late echo of the first save, after everything landed, is nothing new.
    if (takeServer(key, s1)) say("a late echo of an older save was taken");
    next = pushUpdate(key, prev => prev);
    if (next.lines.c !== "discuss assignment") say("a late echo of an older save took the second line off the page");
    await release();
    // Somebody else's write is taken.
    const theirs = { ...server, away: { "Sep 30": { "ada-lovelace": true } } };
    if (!takeServer(key, theirs)) say("a write from another machine was not taken");
    next = pushUpdate(key, prev => prev);
    if (!next.away?.["Sep 30"]?.["ada-lovelace"]) say("a write from another machine did not reach the page");
    if (next.lines.c !== "discuss assignment") say("taking another machine's write dropped a line the server holds");
    await release();
    if (s2.lines.c !== "discuss assignment") say("the state handed back is not the state built");
  } finally {
    window.storage = real;
  }
}

// A read that fails is nothing, not an empty class.
//
// Andrew, 2026-09-28: "it keeps not saving my headlines." A phone that could
// not reach the server came up with an empty class, seeded itself from
// config, and the merge wrote the seed's day title, section names and rows
// back over his. The shim tells a failed read from a missing row now, a
// failed read loads as null, and nothing is written on top of a class that
// could not be read.
{
  const say = (m) => { console.error("  FAIL  a failed read: " + m); failedEarly++; };
  const real = window.storage;
  const key = "smoke-noread";
  try {
    window.storage = { get: async () => undefined, set: async () => ({ key }), onUpdate: () => () => {} };
    if ((await loadClass(key)) !== null) say("a failed read did not load as null");
    window.storage = { get: async () => null, set: async () => ({ key }), onUpdate: () => () => {} };
    const none = await loadClass(key);
    if (!none || Object.keys(none).length) say("a missing row did not load as an empty class");
    // Saving while the server cannot be read: nothing goes out, and the
    // words are still held.
    let wrote = 0;
    window.storage = { get: async () => undefined, set: async (k, v) => { wrote++; return { key: k }; }, onUpdate: () => () => {} };
    if ((await saveAgainstServer(key, {}, { seedVersion: 3 })) !== null) say("a save went out on top of a class that could not be read");
    if (wrote) say("a failed read still wrote the whole class");
    takeServer(key, { title: "mine", rows: [{ id: "a" }] });
    const next = pushUpdate(key, prev => ({ ...prev, title: "typed" }));
    await new Promise(r => setTimeout(r, 30));
    if (wrote) say("the pipeline wrote while the server could not be read");
    if (!inFlight(key)) say("the save was dropped rather than tried again");
    if (next.title !== "typed") say("the typed word was lost");
    // The server comes back, and the retry lands what was typed.
    let server = { title: "mine", rows: [{ id: "a" }], away: { x: true } };
    window.storage = { get: async () => ({ value: JSON.stringify(server) }), set: async (k, v) => { server = JSON.parse(v); wrote++; return { key: k }; }, onUpdate: () => () => {} };
    await new Promise(r => setTimeout(r, 1200));
    if (server.title !== "typed") say("the retried save did not carry the typed word: " + JSON.stringify(server));
    if (!server.away) say("the retried save wrote over what the server held meanwhile");
    if (inFlight(key)) say("something is still in flight after the retry landed");
  } finally {
    window.storage = real;
  }
  // The class site seeds only a class it has read.
  const app = readFileSync(new URL("../src/engine/ClassApp.jsx", import.meta.url), "utf8");
  if (!/if \(!stored \|\| !data \|\| !config\.seedVersion\) return;/.test(app)) say("the seed effect no longer waits for the class to be read");
}

// Two rows behind one class. SPLIT.md.
//
// The lesson plan lives on `<key>-plan`, which only an instructor writes,
// and the class row is what students write. Every surface still sees one
// object. A save goes to the row whose keys changed, and the class row keeps
// the copies of plan keys it held from before the migration.
{
  const say = (m) => { console.error("  FAIL  two rows: " + m); failedEarly++; };
  const real = window.storage;
  const key = "smoke-split", planKey = key + "-plan";
  classKeys.add(key);
  const server = {
    [key]: { profiles: { ada: { hometown: "Fresno" } }, away: {}, dayPlans: { "Sep 30": { title: "stale copy" } }, seedVersion: 3 },
    [planKey]: null,
  };
  const writes = [];
  window.storage = {
    get: async (k) => (server[k] ? { value: JSON.stringify(server[k]) } : null),
    set: async (k, v) => { server[k] = JSON.parse(v); writes.push(k); return { key: k }; },
    onUpdate: () => () => {},
  };
  const settle = () => new Promise(r => setTimeout(r, 60));
  try {
    asPlanWriter(() => true);
    // Read: one object, plan keys over class keys, and the class row's copy
    // when the plan row has nothing.
    const got = await loadClass(key);
    if (got.dayPlans?.["Sep 30"]?.title !== "stale copy") say("a plan key the plan row lacks did not fall back to the class row");
    takeServer(key, server[key]);
    takeServer(planKey, {});
    if (mergedView(key)?.profiles?.ada?.hometown !== "Fresno") say("the merged view lost a class key");
    // Write: a plan key and a class key in one edit go to two rows.
    pushUpdate(key, prev => ({ ...prev, dayPlans: { ...prev.dayPlans, "Sep 30": { title: "edited" } }, away: { "Sep 30": { ada: true } } }));
    await settle();
    if (!server[planKey] || server[planKey].dayPlans?.["Sep 30"]?.title !== "edited") say("the edit to a plan key did not land on the plan row");
    if (server[planKey] && !("seedVersion" in server[planKey])) say("the first plan write did not carry every plan key across");
    if (server[planKey] && "profiles" in server[planKey]) say("a class key was written to the plan row");
    if (!server[key].away?.["Sep 30"]?.ada) say("the edit to a class key did not land on the class row");
    if (server[key].dayPlans?.["Sep 30"]?.title !== "stale copy") say("writing the class row touched its copy of a plan key: " + JSON.stringify(server[key].dayPlans));
    if (mergedView(key).dayPlans["Sep 30"].title !== "edited") say("the merged view does not prefer the plan row");
    // A class key alone writes one row.
    writes.length = 0;
    pushUpdate(key, prev => ({ ...prev, away: {} }));
    await settle();
    if (writes.includes(planKey)) say("a class-only edit wrote the plan row");
    if (!writes.includes(key)) say("a class-only edit did not write the class row");
    // A plan key alone writes one row.
    writes.length = 0;
    pushUpdate(key, prev => ({ ...prev, scratch: { "Sep 30": "note" } }));
    await settle();
    if (writes.includes(key)) say("a plan-only edit wrote the class row");
    if (!writes.includes(planKey)) say("a plan-only edit did not write the plan row");
    // Not the instructor: a plan write is dropped, a class write still goes.
    asPlanWriter(() => false);
    writes.length = 0;
    const warn = console.warn; console.warn = () => {};
    pushUpdate(key, prev => ({ ...prev, dayPlans: {}, threads: { ada: [{ id: "m1" }] } }));
    await settle();
    console.warn = warn;
    if (writes.includes(planKey)) say("a page that is not the instructor's wrote the plan row");
    if (!server[key].threads?.ada) say("a student's own write was dropped with the plan write");
    if (!Object.keys(server[planKey].dayPlans || {}).length) say("a dropped plan write still changed the plan row");
    // The database refusing a plan write is a drop, not a retry.
    asPlanWriter(() => true);
    window.storage.set = async (k, v) => { if (k === planKey) return false; server[k] = JSON.parse(v); return { key: k }; };
    pushUpdate(key, prev => ({ ...prev, scratch: { "Sep 30": "again" } }));
    await settle();
    if (inFlight(planKey)) say("a refused plan write is being retried");
    // Every key the seed writes is a plan key.
    for (const k of ["schedule", "library", "dayPlans", "seedVersion"]) if (!PLAN_KEYS.has(k)) say("the seed writes " + k + ", which is not a plan key");
  } finally {
    window.storage = real;
    asPlanWriter(null);
    classKeys.delete(key);
  }
  // The class site seeds only from an instructor's page.
  const app = readFileSync(new URL("../src/engine/ClassApp.jsx", import.meta.url), "utf8");
  if (!/if \(!mayWritePlan\(\)\) return;/.test(app)) say("the seed effect no longer checks who is at the keyboard");
}

// What students see on a week: games and Headlines from the day plans, and the
// week's readings and assignments. The week's own activity rows, copied in from
// Spring, never followed the day, so they are not shown.
{
  const say = (m) => { console.error("  FAIL  student schedule items: " + m); failedEarly++; };
  const week = { id: "w1", dates: ["Sep 21", "Sep 23", "Sep 25"], items: [
    { id: "a1", type: "activity", title: "Fishbowl", date: "Wed" },
    { id: "a2", type: "activity", title: "Game", date: "Wed" },
    { id: "r1", type: "reading", title: "A reading", date: "Mon" },
    { id: "s1", type: "assignment", title: "Interview due", date: "Fri" },
  ] };
  const blocks = {
    g: { id: "g", type: "set", title: "Weekly Game, week 1", children: ["q"] },
    q: { id: "q", type: "question", title: "Q", tags: ["weekly game"] },
    sv: { id: "sv", type: "set", title: "Eating habits", children: ["q2"] },
    q2: { id: "q2", type: "question", title: "Q2", tags: ["survey"] },
  };
  const plans = {
    "Sep 21": { slots: { open: { title: "Open", items: [{ id: "x1", feature: "Headlines" }, { id: "x2", text: "A note" }] } } },
    "Sep 23": { slots: { mid: { title: "Mid", items: [{ id: "x3", blockId: "g" }, { id: "x4", blockId: "sv" }] } } },
    "Sep 25": { slots: { end: { title: "End", items: [{ id: "x5", feature: "Around the Horn" }, { id: "x6", feature: "Game" }] } } },
  };
  const got = studentItems(week, plans, (id) => blocks[id]).map(it => (it.date || "") + " " + it.title);
  const want = ["Mon A reading", "Fri Interview due", "Mon Headlines", "Wed Weekly Game, week 1", "Fri Game"];
  if (JSON.stringify(got.slice().sort()) !== JSON.stringify(want.slice().sort())) say("got " + JSON.stringify(got) + ", want " + JSON.stringify(want));
}

// The day as a document, with each block's slide beside it.
//
// A slide is one of the slide templates, chosen by the row's kind, drawn by the
// same component on the wall and in the column. So every kind has to land on
// its template, carry only words it was given, and draw without throwing, on
// both grounds.
{
  const say = (m) => { console.error("  FAIL  slides: " + m); failedEarly++; };
  const none = () => {}; // smoke render, never pressed
  const cfg = { path: "/comm118" };
  const I = { id: "i" };
  const assignments = [{ title: "Interview Assignment", due: "Oct 9", dueTime: "11:59 PM", instructionsUrl: "https://docs.google.com/d/1" }];
  const cases2 = [
    ["item", { item: I, block: { type: "note", title: "Tiger", body: "(while wearing a helmet)" }, title: "Tiger" }, "item"],
    ["headline wins", { item: I, block: { type: "note", title: "Tiger", headline: "Tiger changed golf." }, title: "Tiger", claim: "Tiger changed golf." }, "item"],
    ["article", { item: I, block: { type: "link", title: "Story", url: "https://www.theatlantic.com/x" }, title: "Story" }, "article"],
    ["photo", { item: I, block: { type: "note", title: "Theo", media: { kind: "image", src: "https://e.com/t.jpg" } }, title: "Theo" }, "image"],
    ["clip", { item: I, block: { type: "note", title: "Clip", media: { kind: "video", src: "https://e.com/c.mp4" } }, title: "Clip" }, "media"],
    ["memo", { item: I, block: { type: "note", title: "Memo", media: { kind: "audio", src: "https://e.com/m.m4a" } }, title: "Memo" }, "media"],
    ["image url", { item: I, block: { type: "image", title: "Chart", url: "https://e.com/chart.png" }, title: "Chart" }, "image"],
    ["activity row", { item: { id: "i", feature: "Around the Horn" }, title: "Around the Horn" }, "activity"],
    ["headlines", { item: { id: "i", feature: "Headlines" }, title: "Headlines" }, "headlines"],
    ["typed row", { item: { id: "i", text: "Start with headlines" }, title: "Start with headlines" }, "item"],
    ["game", { item: I, block: { type: "set", title: "Weekly Game, week 1", children: ["a", "b", "c"] }, title: "Weekly Game, week 1" }, "game"],
    ["question", { item: I, block: { type: "question", title: "Why?", q: { options: ["One", "Two", "Three"], correct: 1 } }, title: "Why?" }, "question"],
    ["board", { item: I, block: { type: "board", title: "Why care?", body: "Alec Berger: Sports matter. More here.\nJack L: They teach.\nSam C: Community!" }, title: "Why care?" }, "board"],
    ["assignment", { item: I, block: { type: "assignment", title: "Interview Assignment" }, title: "Interview Assignment", assignments }, "assignment"],
    ["quote", { item: I, block: { type: "quote", title: "Attention, not will.", body: "Simone Weil", url: "https://x.com/q" }, title: "Attention, not will." }, "quote"],
    ["podcast", { item: I, block: { type: "podcast", title: "A show", url: "https://www.nytimes.com/p" }, title: "A show" }, "podcast"],
    ["chapter", { item: I, block: { type: "book-chapter", title: "Communication and Sport, Chapter 8: Sport and Mythology", body: "Billings" }, title: "Communication and Sport, Chapter 8: Sport and Mythology" }, "chapter"],
    ["video", { item: I, block: { type: "link", title: "A clip", url: "https://www.youtube.com/watch?v=x" }, title: "A clip" }, "video"],
  ];
  cases2.forEach(([name, input, want]) => {
    const cast = slideOf(input);
    if (!cast) { say(name + " has no slide"); return; }
    const got = cast.type === "slide" ? cast.template : cast.type;
    if (got !== want) say(name + " makes a " + got + " slide, want " + want);
    for (const ground of ["paper", "slate"]) {
      try { renderToString(<Slide cast={cast} config={cfg} ground={ground} />); } catch (e) { say(name + " slide threw on " + ground + ": " + e.message); }
    }
  });
  const sl = (i) => slideOf(cases2[i][1]);
  if (sl(1).label !== "Tiger changed golf.") say("the slide does not go up under its headline");
  if (sl(10).count !== 3) say("a game's ticket does not count its questions");
  if (sl(12).posts.join("|") !== "Sports matter.|They teach.|Community!") say("a board's posts keep their names, or more than a first sentence: " + JSON.stringify(sl(12).posts));
  if (sl(13).due !== "Oct 9" || sl(13).dueTime !== "11:59 PM") say("an assignment does not carry its due date from the class");
  if (sl(13).url !== "https://docs.google.com/d/1") say("an assignment does not link to its instructions");
  if (sl(16).chapter !== "Chapter 8" || sl(16).chapterName !== "Sport and Mythology" || sl(16).book !== "Communication and Sport") say("a chapter's title is not split into book and chapter");
  // A line with a link on it is the article, and the address is not on the
  // slide: the words lose it, the site stands for it, and a line that was
  // only an address leaves the headline to the page's own.
  // What is written under a line is notes, not a slide. A lecture's worth of
  // bullets on a block used to print on the wall in small type; the words are
  // read beside the slide in Teach instead. A quote and a chapter keep theirs.
  {
    const lecture = { id: "n1" };
    const long = "Homo narrans: humans are storytellers first\nWe don't judge messages mainly by logic.\n  Narrative probability: does the story hang together?";
    const note = slideOf({ item: lecture, block: { type: "note", title: "Fisher's Narrative Paradigm", body: long }, title: "Fisher's Narrative Paradigm" });
    if (note.sub) say("a note's body is still printed on the slide: " + JSON.stringify(note.sub).slice(0, 60));
    if (note.title !== "Fisher's Narrative Paradigm") say("the slide lost the headline it should be showing");
    const art = slideOf({ item: lecture, block: { type: "link", title: "Entman 1993", body: long, url: "https://doi.org/10.1111/x" }, title: "Entman 1993" });
    if (art.sub) say("an article's slide is still carrying the body");
    if (slideOf(cases2[14][1]).sub !== "Simone Weil") say("a quote lost the words that are the whole slide");
  }
  // A picture typed into a line that has words of its own goes up beside them;
  // a line that is only a picture is still the whole photograph, and a block
  // that IS a picture keeps the wall.
  {
    const both = slideOf({ item: { id: "p1", text: "Obama's tan suit https://e.com/suit.jpg" }, title: "Obama's tan suit https://e.com/suit.jpg" });
    if (both.template !== "picture") say("a picture beside a headline makes a " + both.template + " slide, want picture");
    if (both.title !== "Obama's tan suit") say("the picture slide lost the headline: " + JSON.stringify(both.title));
    if (both.image !== "https://e.com/suit.jpg") say("the picture slide has no picture");
    const alone = slideOf({ item: { id: "p2", text: "https://e.com/suit.jpg" }, title: "https://e.com/suit.jpg" });
    if (alone.template !== "image") say("a line that is only a picture makes a " + alone.template + " slide, want image");
    for (const ground of ["paper", "slate"]) renderToString(<Slide cast={both} config={cfg} ground={ground} />);
  }
  const linked = slideOf({ item: { id: "l1", text: "Read this before class https://www.nytimes.com/2026/09/22/sports/x.html" }, title: "Read this before class https://www.nytimes.com/2026/09/22/sports/x.html" });
  if (linked.template !== "article") say("a line with a link makes a " + linked.template + " slide, want article");
  if (linked.title !== "Read this before class") say("the address is still in the slide's words: " + JSON.stringify(linked.title));
  if (linked.label !== "Read this before class https://www.nytimes.com/2026/09/22/sports/x.html") say("the slide's label lost the address, so the row cannot read as live");
  if (!linked.fromLine || linked.site !== "nytimes.com") say("a line's link is not marked as the line's, or the site is off: " + linked.site);
  const bare = slideOf({ item: { id: "l2", text: "https://www.nytimes.com/2026/09/22/sports/x.html" }, title: "https://www.nytimes.com/2026/09/22/sports/x.html" });
  if (bare.title !== "" || bare.template !== "article") say("a line that is only an address keeps it as the headline");
  const lh = renderToString(<RoomSlide slide={linked} ground="paper" />);
  if (lh.replace(/<[^>]+>/g, " ").includes("nytimes.com/2026")) say("the whole address is drawn on the slide");
  if (!lh.includes("Read this before class") || !lh.includes(">nytimes.com<")) say("the linked line's slide lost its words or its site");
  const chipped = slideOf({ item: { id: "l3", text: "The Popovich piece", links: [{ id: "k", label: "grantland.com", url: "https://grantland.com/x" }] }, title: "The Popovich piece" });
  if (chipped.template !== "article" || !chipped.fromLine) say("a line's link chip does not make the article slide");
  const blocked = slideOf({ item: I, block: { type: "link", title: "A story", url: "https://e.com/s" }, title: "A story" });
  if (blocked.fromLine) say("a block's link is marked as the line's");
  // Notes are on a slide only when the row asks.
  if (sl(0).notes) say("notes arrived on a slide nobody asked for");
  const withNotes = slideOf({ ...cases2[0][1], notes: ["Daejon Love", "The World Cup"] });
  const nh = renderToString(<RoomSlide slide={withNotes} ground="paper" />);
  if (!nh.includes("Daejon Love") || !nh.includes("The World Cup")) say("notes asked for are not on the slide");
  // Nothing in the corners, and a link on the words that name the thing.
  const ah = renderToString(<RoomSlide slide={sl(2)} ground="slate" />);
  if (!ah.includes('href="https://www.theatlantic.com/x"')) say("an article's slide has no link to the article");
  // A row can settle an article's look: clipping, or picture beside the headline.
  const lookOf = (look) => slideOf({ ...cases2[2][1], item: { id: "i", slideLook: look } });
  if (lookOf("clipping").look !== "clipping") say("an article row's chosen look does not reach its slide");
  const asClip = renderToString(<RoomSlide slide={lookOf("clipping")} ground="paper" />);
  const asPic = renderToString(<RoomSlide slide={lookOf("picture")} ground="paper" />);
  if (asClip.includes("grid-template-columns:700px") || !asPic.includes("grid-template-columns:700px")) say("clipping and picture draw the same article slide");
  const all = cases2.map((c, i) => (sl(i)?.type === "slide" ? renderToString(<RoomSlide slide={sl(i)} ground="paper" />) : "")).join("");
  for (const word of [">activity<", ">article<", ">note<", ">item<", ">question<", ">link<"]) {
    if (all.toLowerCase().includes(word)) say("a slide carries a kind label: " + word);
  }
  const clip = renderToString(<Slide cast={sl(4)} config={cfg} />);
  if (/autoplay/i.test(clip)) say("a clip plays in its slide");

  // The day plan: a slide beside a block, none beside a note under it, and no arrow where the slide is the button.
  const day = { sequenceId: "s", slots: { opener: { title: "Open", items: [
    { id: "r1", text: "Start with headlines" },
    { id: "r2", text: "A note under it, see https://www.theatlantic.com/sports/story", depth: 1 },
  ] } } };
  const html = renderToString(<FlowPanel plan={day} seq={seq} seeds={[]} castNow={none} dismiss={none} liveLabel={null}
    accent="#333" onClaim={none} features={[]} onFeature={none} planHref="/x" onSlidesClaim={none} onBlockClaim={none}
    where="COMM 1 · Sep 1" loose={[]} onAddScheduled={none} onAddItem={none} onRemoveItem={none}
    onMoveItem={none} onSetSequence={none} onSetSlotTitle={none} sequences={[seq]} classHref="/comm118" />);
  // Doc is the day as words: no slide sits beside a line.
  if (/class="slide slide-press/.test(html)) say("the Doc view still draws slides beside its lines");
  // Slides is the same day as its slides. Andrew, 2026-09-20: "google doc and
  // slide view, but it's the same material."
  const flowAs = (plan) => renderToString(<FlowPanel plan={plan} seq={seq} seeds={[]} castNow={none} dismiss={none} liveLabel={null}
    accent="#333" onClaim={none} features={[]} onFeature={none} planHref="/x" onSlidesClaim={none} onBlockClaim={none}
    where="COMM 1 · Sep 1" loose={[]} onAddScheduled={none} onAddItem={none} onRemoveItem={none}
    onMoveItem={none} onSetSequence={none} onSetSlotTitle={none} sequences={[seq]} classHref="/comm118" view="slides" />);
  const deck = flowAs(day);
  const slides = (deck.match(/class="slide slide-press/g) || []).length;
  // One for the section, one for the item, none for the comment under the item.
  if (slides !== 2) say(slides + " slides on a day with one section, one item and one comment under it, want 2");
  if (!deck.includes("A note under it")) say("an item's notes do not read under its slide");
  if ((deck.match(/aria-label="Next design"/g) || []).length !== 2) say("not every slide has its brush under it");
  if (!deck.includes('aria-label="Next design for the section"')) say("a section's slides cannot be stepped together");
  if (deck.includes("doc-line")) say("the Slides view still draws the document");
  // The day is a document: every line a text box, at one of three levels.
  if (!html.includes("lv-section")) say("the section is not a line you can type into");
  if ((html.match(/doc-line lv-item/g) || []).length !== 1) say("the item is not a line you can type into");
  // The note holds a web address, so until the cursor goes into it the note is
  // shown as text with a link you can press.
  if ((html.match(/doc-line doc-linetext lv-comment/g) || []).length !== 1) say("a note holding a link is not shown as text you can click into");
  if (!/class="doc-inlink" href="https:\/\/www.theatlantic.com\/sports\/story"/.test(html)) say("the web address in a note is not a link you can press");
  // A plain item wears no kind word; its kind is chosen from the row's menu.
  if (html.includes('title="Choose kind"')) say("the kind button is back on every row");
  // A note given a slide gets one, stacked with its item's.
  const withNoteSlide = { ...day, slots: { opener: { ...day.slots.opener, items: day.slots.opener.items.map(r => (r.id === "r2" ? { ...r, slide: true } : r)) } } };
  const html2 = flowAs(withNoteSlide);
  const slides2 = (html2.match(/class="slide slide-press/g) || []).length;
  if (slides2 !== 3) say(slides2 + " slides once the note was given one, want 3");
  if (/flow-sec-n|flow-tally|flow-secmove/.test(html)) say("the section still carries its numeral, tally or move arrows");
  // A comment can be picked up, and a web address in a line is a link that goes on the room screen.
  if (!html.includes("doc-grip")) say("a comment has no handle to drag it by");
  // The address typed into the note is a link inside the note's own words now,
  // and pressing it offers the room screen; the pill beside a line is for a
  // block's own link, so the same address is not shown twice.
  if (/doc-link-go[^>]*>theatlantic.com</.test(html)) say("a web address typed into a note shows twice, in the words and as a pill");
  if (!html.includes('href="https://www.theatlantic.com/sports/story"')) say("the link cannot be opened in a tab");
  if (html.includes("Put this row on the room screen")) say("the arrow is still there beside a slide");
  // What the brush writes reaches the slide: the other ground, and the two made looks.
  const worn = (look, input = cases2[0][1]) => slideOf({ ...input, item: { id: "i", slideLook: look } });
  if (worn("paper").ground !== "paper") say("a slide cannot be put on the other ground");
  if (worn("note").template !== "note" || worn("card").template !== "card") say("an item cannot be a sticky note or an index card");
  if (worn("note", cases2[2][1]).template !== "article") say("an article turned into a sticky note");
  for (const look of ["note", "card"]) {
    const made = renderToString(<RoomSlide slide={worn(look)} ground="slate" />);
    if (!made.includes("Tiger")) say("a " + look + " slide lost its words");
  }
}

// Activities by kind, with a game's questions inside the game.
//
// Ninety-six questions listed one by one buried the ten teaching moves and the
// boards. A question in a game is drawn inside the game; a question in no game
// stays on the shelf, so none can go missing.
{
  const say = (m) => { console.error("  FAIL  activities shelf: " + m); failedEarly++; };
  const blocks = [
    { id: "a1", type: "activity", title: "Fishbowl move" },
    { id: "bd", type: "board", title: "Exit board" },
    { id: "g1", type: "set", title: "Weekly Game, week 1", children: ["q1", "q2", "q3"] },
    { id: "q1", type: "question", title: "Tucked question one" },
    { id: "q2", type: "question", title: "Tucked question two" },
    { id: "q3", type: "question", title: "Tucked question three" },
    { id: "q9", type: "question", title: "Loose question" },
  ];
  let html = "";
  try {
    html = renderToString(<Drawer blocks={blocks} hue={() => "#047857"} startShelf="activities"
      features={[]} onPick={() => {}} onNew={() => {}} blockOf={() => null} />); // smoke render, never clicked
  } catch (e) { say("threw: " + e.message); }
  if (html) {
    if (html.includes("Tucked question")) say("a question inside a game is listed on the shelf");
    if (!html.includes("Loose question")) say("a question in no game went missing");
    if (!html.includes("3 questions")) say("the game does not say how many questions it holds");
    const heads = (html.match(/class="draw-grouphead"/g) || []).length;
    if (heads !== 4) say(heads + " kind headings, want 4 (activity, question, board, set)");
    if (html.indexOf("Fishbowl move") > html.indexOf("Weekly Game")) say("kinds are out of order");
  }
}

// The whole term, both ways of reading it.
//
// It is a popup over the day, so nothing else on the dashboard renders it and
// it would otherwise go untested until it threw in front of a class. Both
// views get a real eleven-week shape with a built day, an empty day, a
// nameless section and an assignment due.
{
  const say = (msg) => { console.error("  FAIL  the whole term: " + msg); failedEarly++; };
  const weeks = [
    // Two readings and a game, hung on the Wednesday the way the real term
    // hangs them, so the map can count what is on a day.
    { id: "w1", topic: "Week one", dates: ["Sep 21", "Sep 23", "Sep 25"], items: [
      { id: "i1", type: "reading", date: "Wed", title: "A reading" },
      { id: "i2", type: "reading", date: "Wed", title: "Another reading" },
      { id: "i3", type: "activity", date: "Wed", title: "Game" },
    ] },
    { id: "w2", topic: "", dates: ["Sep 28", "Sep 30"], items: [] },
  ];
  const plans = { "Sep 21": { sequenceId: "__freeform", done: ["r1"], slots: {
    "sec-a": { title: "Introduction", items: [
      { id: "r1", text: "Wear a 49ers helmet" },
      { id: "r2", blockId: "b1" },
    ] },
    "sec-b": { items: [{ id: "r3", text: "A row in a nameless section" }] },
  } },
  // A day the room does not meet on, which the map draws in its own colour.
  "Sep 25": { noMeeting: true } };
  const block = { id: "b1", type: "link", title: "Are You Not Entertained?", url: "https://www.theatlantic.com/x", headline: "" };
  const props = { config: cfg0, weeks, plans, assignments: [{ due: "Sep 30", title: "Interview Assignment" }],
    day: "Sep 21", onPick: noop, onClose: noop, onWeekTopic: noop, onDayTitle: noop, onDayKind: noop,
    blockOf: (id) => (id === "b1" ? block : null) };

  // The shapes a day plan actually comes in, including the two that threw.
  //
  // A day can have a plan and NO slots — a sequence picked and nothing put in
  // it — so the stored plan is `{ sequenceId }` and nothing else. sectionsOf
  // still answers with that sequence's own slots, because the shape of the day
  // is real even when it is empty, so the outline asked an object that did not
  // exist for its "opener" and took the whole panel down with it. Andrew hit
  // this the first time he opened the quarter on a real term.
  {
    const rough = {
      "Sep 21": { sequenceId: "__freeform", slots: { "sec-a": { title: "Introduction", items: [{ id: "r1" }] } } },
      "Sep 23": { sequenceId: "motivated" },                 // a plan with no slots at all
      "Sep 25": {},                                          // a plan with nothing in it
      "Sep 28": { sequenceId: "motivated", slots: {} },       // slots present but empty
      "Sep 30": { slots: { opener: null } },                  // a slot key holding nothing
    };
    const weeks2 = [
      { id: "w1", topic: "Week one", dates: ["Sep 21", "Sep 23", "Sep 25"], items: [] },
      { id: "w2", topic: "Week two", dates: ["Sep 28", "Sep 30"], items: [] },
    ];
    for (const view of ["outline", "map"]) {
      try {
        renderToString(<TermOutline {...props} weeks={weeks2} plans={rough} startView={view} />);
      } catch (err) {
        say(`${view}: a day plan with no slots threw — ` + err.message);
      }
    }
  }

  for (const view of ["outline", "map"]) {
    try {
      const raw = renderToString(<TermOutline {...props} startView={view} />);
      // A sentence built from several expressions comes back with comment
      // markers between them — "1<!-- --> of <!-- -->3 done" — so a plain
      // includes() for the sentence fails on markup that is perfectly correct.
      const html = raw.replace(/<!-- -->/g, "");
      if (!html.includes(cfg0.name)) say(`${view}: the panel does not name the class`);
      if (!html.includes("Sep 21")) say(`${view}: today is missing`);
      if (view === "outline") {
        if (!html.includes("Introduction")) say("outline: a named section is missing");
        // The nameless one still has to say something, and it must be the same
        // words the day itself uses for it.
        if (!/Section \d+/.test(html)) say("outline: a nameless section shows nothing at all");
        // One day of the five has rows on it, and one of its three is done.
        if (!html.includes("1 of 3 done")) say("outline: the day does not say how far through it is");
        if (!html.includes("1 of 5 days built")) say("outline: the header count is wrong");
        if (!html.includes("Interview Assignment due")) say("outline: an assignment due date never shows");
        // A Sunday deadline is inside its week even though the class never meets on a Sunday.
        const sunday = renderToString(<TermOutline {...props} startView={view}
          assignments={[{ due: "Sep 27", title: "Framing exercise" }]} />).replace(/<!-- -->/g, "");
        if (!sunday.includes("Framing exercise due")) say("outline: a deadline on a day with no class never shows");
        if (!html.includes("3 on the week")) say("outline: what a week is carrying is not counted");
        // An open day is the day, row for row — section headers alone were a
        // summary of a summary, and the Map is where a day is a count.
        if (!html.includes("Wear a 49ers helmet")) say("outline: an open day is not showing its rows");
        if (!html.includes("Are You Not Entertained?")) say("outline: a row backed by a block shows nothing");
        if (!html.includes("theatlantic.com")) say("outline: a row does not say where it came from");
        if (!html.includes("A row in a nameless section")) say("outline: a nameless section hides its rows");
        // Every day is nameable, not just every week.
        if (!/term-dtitle/.test(html)) say("outline: a day cannot be named");
        if ((html.match(/term-dtitle/g) || []).length < 3) say("outline: not every day of the open week can be named");
        // The same hands as the day plan: drag a row, and add one.
        if (!/draggable/.test(html)) say("outline: rows cannot be dragged");
        if (!html.includes("+ Add to Introduction")) say("outline: a section offers no way to add to it");
        if ((html.match(/term-addrow/g) || []).length < 2) say("outline: not every section can be added to");
      }
      // And the Map stays a count: it must NOT print the rows.
      if (view === "map") {
        if (html.includes("Wear a 49ers helmet")) {
          say("map: rows leaked into the map, which is meant to be section titles only");
        }
        // But it must say what each day is CALLED. A map of dates is not a map.
        if (!html.includes("term-celltitle")) say("map: no day carries its title");
        if (!html.includes("Week one")) say("map: a day is not showing the title it inherits");
        // The sections came out of the map. What is left is how much of the
        // day exists: slides, readings, and whether there is a game.
        if (html.includes("Introduction") || /Section \d+/.test(html)) say("map: the sections are back");
        if (!/\d+ slides?/.test(html)) say("map: a built day does not say how many slides it holds");
        if (!/\d+ readings?/.test(html)) say("map: the readings on a day are not counted");
        if (!html.includes("Game")) say("map: a day with a game does not say so");
        // Every day can be named as a class, a day with no in-person meeting,
        // or a sit-down, and the cell carries the kind so colour can follow.
        if (!html.includes("term-cellkind")) say("map: a day cannot be told what kind of day it is");
        if (!html.includes('data-kind="off"')) say("map: a day with no in-person meeting is not marked");
        const sat = renderToString(<TermOutline {...props} startView="map"
          plans={{ ...props.plans, "Sep 23": { ...(props.plans["Sep 23"] || {}), kind: "sitdown" } }} />);
        if (!sat.includes('data-kind="sitdown"')) say("map: a sit-down is not marked");
        // A deadline off a class day lands on the next class day, with its own
        // date on it, rather than falling off the map.
        const sunday = renderToString(<TermOutline {...props} startView="map"
          assignments={[{ due: "Sep 27", title: "Framing exercise" }]} />).replace(/<!-- -->/g, "");
        if (!sunday.includes("Framing exercise due Sep 27")) say("map: a deadline on a day with no class never shows");
        // And one on a class day says nothing extra.
        const onDay = renderToString(<TermOutline {...props} startView="map"
          assignments={[{ due: "Sep 23", title: "Framing exercise" }]} />).replace(/<!-- -->/g, "");
        if (!onDay.includes("Framing exercise due<")) say("map: a deadline on a class day is not plain");
      }
      if (view === "map" && !html.includes("empty")) say("map: an empty day is not marked as one");
    } catch (err) {
      say(view + ": " + err.message);
    }
  }
}

// How you add a note to a section.
//
// The box to type one was a TAB called "Add", inside a panel opened by a button
// called "+ Add", and with blocks on the shelf the panel opened on the library
// list instead — so the answer to "how do I add a note" was a list of sixty-one
// readings somebody else wrote. Andrew asked how to do it, which is the only
// evidence that matters.
{
  const say = (m) => { console.error("  FAIL  adding a note: " + m); failedEarly++; };
  const src = readFileSync(new URL("../src/engine/Dashboard.jsx", import.meta.url), "utf8");
  const start = src.indexOf("function AddToFlow(");
  const fn = src.slice(start, src.indexOf("\n}", src.indexOf("// Move and remove, on the row itself", start)));
  if (start < 0) say("AddToFlow is gone");

  // Nothing is selected to begin with, so no list can hide the box.
  if (/useState\(blocks\?\.length \? "lib"/.test(fn)) say("the panel opens on the library again, burying the box");
  if (!/const \[mode, setMode\] = useState\(""\)/.test(fn)) say("the panel opens with a list chosen rather than none");
  // The box is not behind a mode.
  const boxAt = fn.indexOf("Type an item, or paste a link");
  if (boxAt < 0) say("the box lost its placeholder, so nothing says what it takes");
  const firstMode = fn.indexOf('mode === "');
  if (boxAt < 0 || (firstMode >= 0 && boxAt > firstMode)) {
    say("the box is behind a mode check again, so it is a tab rather than the first thing in the panel");
  }
  // And no tab is called the same thing as the button that opens the panel.
  if (/tab\("note", "Add"\)/.test(fn)) say('a tab is called "Add" again, like the button that opened it');
}

// Moving a row between sections, which the outline can do across days.
//
// The same-day case is the one that eats a row: remove from one slot and add to
// another, both on the same plan object, and reading the destination off the
// ORIGINAL plan throws the removal away — the row lands in the new section and
// is still sitting in the old one, or vanishes from both. So the arithmetic is
// tested here rather than discovered on a term Andrew has built.
{
  const say = (m) => { console.error("  FAIL  moving a row: " + m); failedEarly++; };
  const seed = () => ({
    dayPlans: {
      "Sep 21": { slots: { a: { items: [{ id: "r1" }, { id: "r2" }] }, b: { items: [{ id: "r3" }] } } },
      "Sep 23": { slots: { c: { items: [] } } },
    },
  });
  // The same mover the outline is given, lifted out so it can be run alone.
  const move = (prev, fromDate, fromSlot, itemId, toDate, toSlot) => {
    if (fromDate === toDate && fromSlot === toSlot) return prev;
    const plans = { ...(prev.dayPlans || {}) };
    const src = { ...(plans[fromDate] || {}) };
    const srcSlot = normSlotT((src.slots || {})[fromSlot]);
    const row = (srcSlot.items || []).find(x => x.id === itemId);
    if (!row) return prev;
    plans[fromDate] = { ...src, slots: { ...(src.slots || {}), [fromSlot]: { ...srcSlot, items: srcSlot.items.filter(x => x.id !== itemId) } } };
    const dstBase = fromDate === toDate ? plans[toDate] : { ...(plans[toDate] || {}) };
    const dstSlot = normSlotT((dstBase.slots || {})[toSlot]);
    plans[toDate] = { ...dstBase, slots: { ...(dstBase.slots || {}), [toSlot]: { ...dstSlot, items: [...(dstSlot.items || []), row] } } };
    return { ...prev, dayPlans: plans };
  };
  const ids = (st, date, slot) => (((st.dayPlans[date] || {}).slots || {})[slot]?.items || []).map(x => x.id);

  // Same day, one section to another.
  let st = move(seed(), "Sep 21", "a", "r1", "Sep 21", "b");
  if (ids(st, "Sep 21", "a").join() !== "r2") say("same day: the row did not leave the section it came from, got " + ids(st, "Sep 21", "a").join());
  if (ids(st, "Sep 21", "b").join() !== "r3,r1") say("same day: the row did not land where it was dropped, got " + ids(st, "Sep 21", "b").join());

  // Across days.
  st = move(seed(), "Sep 21", "b", "r3", "Sep 23", "c");
  if (ids(st, "Sep 21", "b").length) say("across days: the row is still on the day it left");
  if (ids(st, "Sep 23", "c").join() !== "r3") say("across days: the row never arrived, got " + ids(st, "Sep 23", "c").join());

  // Nothing is lost or duplicated, whichever way it goes.
  const all = (s) => Object.values(s.dayPlans).flatMap(p => Object.values(p.slots || {})).flatMap(x => (x.items || []).map(i => i.id)).sort().join();
  if (all(st) !== "r1,r2,r3") say("across days: the set of rows changed, got " + all(st));
  // A drop on the section it already sits in changes nothing.
  const same = move(seed(), "Sep 21", "a", "r1", "Sep 21", "a");
  if (all(same) !== "r1,r2,r3") say("a drop on its own section lost a row");
}

// Moving a section up and down the day.
//
// The day hides a slot that is neither one Andrew made nor holding anything —
// a leftover `opener` from a sequence the day no longer runs. Those keys are
// still in the stored order, so stepping one place through the RAW key list
// could swap a section past a slot that is not drawn, and the page would come
// back looking identical. A button that sometimes does nothing is a button you
// stop trusting, which is exactly what Andrew reported.
{
  const say = (m) => { console.error("  FAIL  moving a section: " + m); failedEarly++; };
  const isSec = (k) => k.startsWith("sec-");
  // The same mover the dashboard uses, lifted out so it can be run alone.
  const move = (slots, slot, delta) => {
    const shown = (k) => isSec(k) || (normSlotT(slots[k]).items || []).length;
    const all = Object.keys(slots);
    const vis = all.filter(shown);
    const at = vis.indexOf(slot);
    const to = at + delta;
    if (at < 0 || to < 0 || to >= vis.length) return slots;
    const other = vis[to];
    const ai = all.indexOf(slot), bi = all.indexOf(other);
    [all[ai], all[bi]] = [all[bi], all[ai]];
    const next = {};
    all.forEach(k => { next[k] = slots[k]; });
    return next;
  };
  const drawn = (slots) => Object.keys(slots).filter(k => isSec(k) || (normSlotT(slots[k]).items || []).length);

  // A hidden empty `opener` sits between the two sections Andrew can see.
  const seed = () => ({
    "sec-a": { title: "Introduction", items: [{ id: "x" }] },
    opener: { items: [] },                                   // drawn: no
    "sec-b": { title: "The weekly game", items: [{ id: "y" }] },
  });

  let s = move(seed(), "sec-a", 1);
  if (drawn(s).join() !== "sec-b,sec-a") {
    say("down past a hidden slot did nothing on screen, got " + drawn(s).join());
  }
  s = move(seed(), "sec-b", -1);
  if (drawn(s).join() !== "sec-b,sec-a") {
    say("up past a hidden slot did nothing on screen, got " + drawn(s).join());
  }
  // The hidden slot stays where it was rather than being shuffled about.
  if (!Object.keys(s).includes("opener")) say("the hidden slot was dropped");
  // The ends do not wrap.
  if (drawn(move(seed(), "sec-a", -1)).join() !== "sec-a,sec-b") say("the first section moved up off the top");
  if (drawn(move(seed(), "sec-b", 1)).join() !== "sec-a,sec-b") say("the last section moved down off the end");
  // Nothing is lost either way.
  if (Object.keys(move(seed(), "sec-a", 1)).sort().join() !== "opener,sec-a,sec-b") say("a slot went missing in the move");
}

// One menu on a right-click, not two.
//
// A row already had a context menu on its wrapper — a small one at the cursor
// offering Remove — and a second was added inside the row itself. Right-click
// fired both, and Andrew got two dropdowns. Only one handler may sit on the
// path from a row to the page.
{
  const say = (m) => { console.error("  FAIL  right-click: " + m); failedEarly++; };
  const src = readFileSync(new URL("../src/engine/Dashboard.jsx", import.meta.url), "utf8");
  const hits = (src.match(/onContextMenu=/g) || []).length;
  // One on the row, one on a section's name, and one inside a menu's own veil
  // to dismiss it. Any more and two of them are on the same element's path.
  if (hits > 3) say(hits + " context-menu handlers, which is more than the row, the section name and a veil");
  if (/function RowMenu\(/.test(src)) say("the second row menu is back");
  if (!/onContextMenu=\{e => \{ e\.preventDefault\(\); toggleMenu\(\); \}\}/.test(src)) {
    say("the row no longer opens its menu on right-click");
  }
  // And the menu's Edit has to reach the thing that opens the editor.
  // onEdit is the same open, plus bringing the rail back so the editor can be seen.
  if (!/onEdit \|\| onSelect \? \(\s*\n\s*<button className="dash-focus" onClick=\{\(\) => \{ setMenu\(false\); \(onEdit \|\| onSelect\)\(\); \}\}/.test(src)) {
    say("Edit this no longer calls the handler that opens a row");
  }
  // The rail cannot be shut any more, so Edit has nothing to reopen: it opens
  // the row and the editor is already on the screen.
  if (!/const editPicked = \(p\) => setPicked\(p\);/.test(src)) {
    say("Edit this no longer opens the row the editor reads");
  }
}

// The drawer's fields keep what you type.
//
// Field was declared inside the editor, which made it a new component on every
// render: each redraw of the dashboard threw the inputs away, with whatever had
// been typed and not yet saved.
{
  const say = (m) => { console.error("  FAIL  drawer fields: " + m); failedEarly++; };
  const src = readFileSync(new URL("../src/engine/Drawer.jsx", import.meta.url), "utf8");
  if (!/^function Field\(/m.test(src)) say("Field is no longer declared at the top of the module");
  if (/^\s+const Field = /m.test(src)) say("a Field is declared inside a component again");
}

// Games on the room screen: each Put on screen view becomes a slide, and no
// student's name reaches the wall.
{
  const say = (m) => { console.error("  FAIL  game slides: " + m); failedEarly++; };
  const game = {
    deck: { id: "d", title: "Week 1", teams: "none", time_limit_min: 20, opened_at: "2026-09-14T10:00:00Z" },
    cards: [
      { id: "c1", type: "question", position: 0, config: { text: "What did Gregg Popovich do that earned the Spurs a $250K fine?", answer: "choice", options: ["He complained about the schedule", "He had his four best players skip the game"] } },
      { id: "c2", type: "question", position: 1, config: { text: "What does Lacrosse mean?", answer: "typed" } },
    ],
    keys: { c1: [1], c2: ["The stick"] },
    accepts: [],
    responses: [
      { card_id: "c1", viewer_id: "ada@scu.edu", answer: { value: 1 }, review: false },
      { card_id: "c1", viewer_id: "ben@scu.edu", answer: { value: 0 }, review: true },
      { card_id: "c2", viewer_id: "ada@scu.edu", answer: { value: "the stick" } },
      { card_id: "c2", viewer_id: "ben@scu.edu", answer: { value: "Lake cross" }, review: true },
    ],
    progress: [{ viewer_id: "ada@scu.edu", completed_at: "2026-09-14T10:05:00Z" }, { viewer_id: "ben@scu.edu", completed_at: null }],
    teams: [],
  };
  const views = [{ view: "during" }, { view: "spread" }, { view: "questions" }, { view: "question", cardId: "c1" }, { view: "question", cardId: "c2" }];
  const want = { during: "gameDuring", spread: "gameSpread", questions: "gameQuestions", question: "gameQuestion" };
  for (const v of views) {
    const payload = castFor(v, game, 30);
    if (payload.template !== want[v.view]) say(v.view + " makes " + payload.template);
    for (const ground of ["paper", "slate"]) {
      try {
        const html = renderToString(<RoomSlide slide={payload} ground={ground} />);
        if (/ada@|ben@/.test(html)) say(v.view + " puts a student on the wall");
      } catch (e) { say(v.view + " threw on " + ground + ": " + e.message); }
    }
  }
  const during = castFor({ view: "during" }, game, 30);
  if (during.submitted !== 1 || during.of !== 30) say("during counts " + during.submitted + " of " + during.of);
  const q1 = castFor({ view: "question", cardId: "c1" }, game);
  if (JSON.stringify(q1.counts) !== "[1,1]" || JSON.stringify(q1.reviewBy) !== "[1,0]") say("a question does not carry picked and Please review per answer");
  const q2 = castFor({ view: "question", cardId: "c2" }, game);
  if (!q2.groups?.some(g => g.right && g.picked === 1)) say("a free-form question does not group its answers");
  const all = renderToString(<RoomSlide slide={castFor({ view: "questions" }, game)} ground="slate" />);
  if (!/All questions/.test(all) || !/Right/.test(all)) say("All questions lost its heading or axis");
  const spread = renderToString(<RoomSlide slide={castFor({ view: "spread" }, game)} ground="slate" />);
  if (!/Students/.test(spread) || !/Score/.test(spread)) say("the spread lost its axis labels");
  cases.push(["games page", <GamesPage config={comm999} />]);
}

// A day plan row that holds a game from the game panel: it wears the game's
// name, its slide is the game's ticket, and students see it on the schedule.
{
  const say = (m) => { console.error("  FAIL  game rows: " + m); failedEarly++; };
  const games = [{ id: "g1", title: "Weekly Game, week 1", questions: 10 }];
  const row = { id: "r1", gameId: "g1", text: "Weekly Game, week 1" };
  const slide = slideOf({ item: row, title: "Weekly Game, week 1", games });
  if (slide?.template !== "game" || slide.count !== 10) say("a game row's slide is " + slide?.template + " with " + slide?.count + " questions");
  const day = { slots: { opener: { title: "Open", items: [row] } } };
  const html = renderToString(<FlowPanel plan={day} seq={seq} seeds={[]} castNow={() => {}} dismiss={() => {}} liveLabel={null}
    accent="#333" onClaim={() => {}} features={[]} onFeature={() => {}} planHref="/x" onSlidesClaim={() => {}} onBlockClaim={() => {}}
    where="COMM 1 · Sep 23" loose={[]} onAddScheduled={() => {}} onAddItem={() => {}} onRemoveItem={() => {}}
    onMoveItem={() => {}} onSetSequence={() => {}} onSetSlotTitle={() => {}} sequences={[seq]} classHref="/comm118"
    games={games} gamesHref="/comm118/games" />);
  if (!html.includes("Weekly Game, week 1")) say("the row does not show the game's name");
  if (!html.includes('href="/comm118/games#game=g1"')) say("the row's kind does not open the game in Games");
  const items = studentItems({ dates: ["Sep 23"], items: [] }, { "Sep 23": day }, () => null);
  if (!items.some(i => i.title === "Weekly Game, week 1")) say("students do not see the game on the schedule");
}

// Each day is an address. /comm3/dashboard/oct-7 is that day; week-3-wed is
// the same day spelled so that a link survives the quarter; anything else
// is nothing, and the dashboard falls back to today.
{
  const say = (m) => { console.error("  FAIL  day address: " + m); failedEarly++; };
  const weeks = [
    { id: "w1", dates: ["Sep 21", "Sep 23", "Sep 25"] },
    { id: "w2", dates: ["Sep 28", "Sep 30", "Oct 2"] },
    { id: "w3", dates: ["Oct 5", "Oct 7", "Oct 9"] },
  ];
  if (daySlug("Oct 7") !== "oct-7") say("Oct 7 does not spell oct-7: " + daySlug("Oct 7"));
  if (dayFromSlug("oct-7", weeks) !== "Oct 7") say("oct-7 does not resolve to Oct 7");
  if (dayFromSlug("OCT-7", weeks) !== "Oct 7") say("the address is case-sensitive");
  if (dayFromSlug("week-3-wed", weeks) !== "Oct 7") say("week-3-wed does not resolve to the third Wednesday: " + dayFromSlug("week-3-wed", weeks));
  if (dayFromSlug("week-3", weeks) !== "Oct 5") say("week-3 does not resolve to that week's first day");
  if (dayFromSlug("week-9", weeks) !== null) say("a week the term does not have resolves to something");
  if (dayFromSlug("jun-9", weeks) !== null) say("last quarter's date resolves to something");
  if (dayFromSlug("", weeks) !== null) say("an empty address resolves to something");
  const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
  if (!/dashboard\)\\\/\(\[a-z0-9-\]\+\)/.test(app)) say("the app does not route /dashboard/<day>");
  if (!/daySlug=\{live\[3\]/.test(app)) say("the app does not hand the day to the dashboard");
}

// Moving a section to another day: the menu lists the places on the day
// picked, and never offers the section a place before itself.
{
  const say = (m) => { console.error("  FAIL  move a section: " + m); failedEarly++; };
  const days = [{ date: "Sep 30" }, { date: "Oct 2", topic: "Workshop" }];
  const sectionsOn = (date) => (date === "Oct 2" ? [["sec-plan", "Lesson plan"], ["sec-x", "Section 2"]] : [["sec-a", "Stories"], ["sec-b", "Lesson plan"]]);
  const plain = (el) => renderToString(el).replace(/<!--.*?-->/g, "");
  const html = plain(<MoveSectionMenu name="Stories" slot="sec-a" days={days} today="Sep 30" accent="#000" sectionsOn={sectionsOn} onPlace={noop} onClose={noop} />);
  if (!html.includes("Move Stories to")) say("the menu does not say what it is moving");
  if (!html.includes("Before Lesson plan") || !html.includes("Before Section 2")) say("the menu does not list the places on the next class");
  if (!html.includes("At the end")) say("the menu has no end of the day");
  const same = plain(<MoveSectionMenu name="Stories" slot="sec-a" days={[days[0]]} today="Sep 30" accent="#000" sectionsOn={sectionsOn} onPlace={noop} onClose={noop} />);
  if (same.includes("Before Stories")) say("a section is offered a place before itself");
  if (!same.includes("Before Lesson plan")) say("this day's other section is not a place to land");
}

// Everyone's Worktopia answers, by question, with names and without.
{
  const file = (viewer, name, extra = {}) => ({ viewer, submitted_at: "2026-10-06T18:00:00Z", answers: {
    name, "accept:a": "YES", "accept:b": "NO",
    "title:a": "Agent", "skills:a": "Negotiation", "human:a": "Trust", "why:a": "Because", "duties:a": "Deals", "value:a": "Money",
    "title:b": "Scout", "title:c": "Analyst",
    industry: "Streaming eats everything.", fading: "Beat writers.", rising: "Creators.",
    coworkers: "Ben B, Cy C", meeting: "WED", thursday: "YES", stars: "\u2605\u2605\u2605\u2605", review: "Beeped a lot.", ...extra } });
  const files = [file("ann@x.edu", "Ann A"), file("ben@x.edu", "Ben B", { coworkers: "None", meeting: "FRI", thursday: "NO", stars: "\u2605\u2605" }), { viewer: "cy@x.edu", submitted_at: null, answers: { name: "Cy C", "accept:a": "NO", "title:a": "Coach" } }];
  const who = (f) => f.answers.name;
  cases.push(["Worktopia answers, named", <AnswersGroup title="The class" files={files} who={who} named roster />, "Took 1 before declining"]);
  cases.push(["Worktopia answers, named, co-workers tallied", <AnswersGroup title="The class" files={files} who={who} named roster />, "Ben B"]);
  cases.push(["Worktopia answers, anonymous", <AnswersGroup title="The class" files={files.slice(0, 2).map(f => ({ ...f, viewer: undefined }))} who={() => ""} named={false} roster />, "Streaming eats everything."]);
  cases.push(["Worktopia answers, nobody yet", <AnswersGroup title="Visitors on the public page" files={[]} who={() => ""} named roster={false} />, "Nobody has started."]);
}

// Sit-Down 1: the student's page, before and after the prep is due, and the
// instructor's view of every table. The names are the real six tables, since
// the page is written around them; the links are made up.
{
  const say = (m) => { console.error("  FAIL  sit-down: " + m); failedEarly++; };
  const { SitdownBody } = await import("../src/engine/SitdownPage.jsx");
  const { SITDOWN, released, sessionOf, tableOf, roleFor, promptFor, sitdownAssignment, linkOf, withLink, looksLikeLink, sessionName } = await import("../src/engine/worktopia/sitdown.js");
  const { plainWords, WORDS } = await import("../src/engine/worktopia/sitdownWords.js");
  const copy = plainWords();
  const scfg = { ...cfg0, id: "comm118", path: "/comm118", code: "COMM 118", storageKey: "smoke-sitdown", assignments: [] };
  const before = SITDOWN.prepDue - 3600000, after = SITDOWN.release + 3600000;
  if (released(before) || !released(after)) say("the release does not sit at the deadline");
  // Who is where. Emma goes by Emma and is Vianna on the roster.
  if (sessionOf("Vianna Alvarez")?.key !== "fri-945" || sessionName("Vianna Alvarez") !== "Emma Alvarez") say("Vianna is not Emma at the Friday 9:45 table");
  const wed = tableOf(sessionOf("Luke Baird"), {});
  if (wed.length !== 4 || wed[0].role?.role !== "Sports bar owner") say("the Wednesday 9:15 table does not open on the bar owner");
  if (roleFor("Luke Baird", { "Luke Baird": "b" })?.role !== "Baseball announcer") say("a saved letter does not change the role");
  if (!promptFor(wed[0], wed[1]).line) say("no prompt between the bar owner and stadium real estate");
  if (!promptFor({ role: { field: "coach" } }, { role: { field: "coach" } }).same) say("two coaches are not read as the same field");
  // The link, kept on the class row and on the assignment when one points here.
  const asgs = [{ id: "sd1", title: "Sit-Down 1 prep", instructionsUrl: "https://classes.andrewishak.com/comm118/sitdown" }];
  if (sitdownAssignment(asgs)?.id !== "sd1" || sitdownAssignment([{ id: "x", instructionsUrl: "/comm118/worksheets/worktopia" }])) say("the assignment that points here is not found, or another one is");
  if (!looksLikeLink("https://docs.google.com/document/d/abc/edit") || looksLikeLink("my doc")) say("a link is not told from words");
  let d = { assignments: asgs, students: [{ name: "Luke Baird", email: "luke@x.edu" }], sitdownRoles: {} };
  d = withLink(d, "Luke Baird", "https://docs.google.com/document/d/luke", asgs[0], before - 1000, "e1");
  if (d.sitdownLinks?.["Luke Baird"]?.link !== "https://docs.google.com/document/d/luke") say("the link is not on the class row");
  if (d.assignmentLog?.sd1?.["Luke Baird"]?.[0]?.type !== "submission") say("the link is not a submission on the assignment");
  if (linkOf(d, "Luke Baird", asgs[0])?.link !== "https://docs.google.com/document/d/luke") say("the link does not read back");
  const fromWork = { ...d, sitdownLinks: {}, assignmentLog: { sd1: { "Charles Kosinski": [{ id: "w1", ts: 5, type: "submission", link: "https://x.test/charles" }] } } };
  if (linkOf(fromWork, "Charles Kosinski", asgs[0])?.link !== "https://x.test/charles") say("a link turned in on My Work does not show here");
  if (linkOf({ ...d, sitdownLinks: {} }, "Luke Baird", null)) say("with no assignment and no row, a link appears from nowhere");
  const html = (el) => renderToString(el);
  // A student, before the deadline: the table, the prompts, the box, no links.
  const page = (name, now, data = d) => html(<SitdownBody config={scfg} data={data} update={() => {}} viewer={{ name }} copy={copy} now={now} />);
  const luke = page("Luke Baird", before);
  for (const want of ["Wednesday, October 21, 9:15 AM", SITDOWN.room, "Charles Kosinski", "Head of stadium real estate", "Meeting director", "Guidelines", "recorded on audio", "Turn in your Scouting Report", "/comm118/sitdown/prep", "show up here on Tuesday, October 20", "Open your document", "Change the link"]) {
    if (!luke.includes(want)) say("Luke's page before the deadline lacks " + JSON.stringify(want));
  }
  if (luke.includes("You and Charles")) say("the hints are on the sit-down page rather than the prep page");
  // Oct 15, late: three matching buttons under the steps, one per part of
  // the page; "group", never "table", in front of a student; the illness
  // line is gone; his sentence about the questions is in.
  for (const want of ['href="#turnin"', 'href="#docs"', 'href="#when"', 'id="turnin"', 'id="docs"', 'id="when"', "Step 1: Turn in your Scouting Report", "Step 2: Read your group", "Step 3: Your sit-down", "most of them will be provided by you, the students"]) {
    if (!luke.replace(/&#x27;/g, "'").includes(want)) say("Luke's page lacks " + JSON.stringify(want));
  }
  if (luke.includes("seriously ill")) say("the illness line is still on the page");
  if (/\b(at|your|the) table\b/i.test(luke.replace(/&#x27;/g, "'"))) say("a student still reads the word table");
  // The prep page: the questions, a hint per table-mate with the two faces,
  // the bold line that says disagree, and the INQUIRE link.
  const prepOf = (name, data = d, extra = {}) => html(<SitdownBody config={scfg} data={data} update={() => {}} viewer={name ? { name } : { instructor: true }} copy={copy} page="prep" now={before} {...extra} />);
  const lukePrep = prepOf("Luke Baird");
  for (const want of ["Page one: your job", "What's your job?", "You and Charles", "You and Catherine", "You and Sophia", "A hint from your instructor", "You might want to consider this:", "Here's one thought:", "Something to consider:", "If you see the relationship differently", "Can I use AI?", "INQUIRE", "drewi.sh/teaching/human-centered-education", "Back to the Sit-Down page"]) {
    if (!lukePrep.replace(/&#x27;/g, "'").includes(want)) say("Luke's prep page lacks " + JSON.stringify(want));
  }
  if (/\btable\b/i.test(lukePrep.replace(/&#x27;/g, "'"))) say("a student still reads the word table on the prep page");
  if (lukePrep.includes("Your questions")) say("the Your questions section is still on the prep page");
  if (lukePrep.includes("one way I could see")) say("the hedge line is still under the hints");
  if (!prepOf(null, d, { instructor: true }).includes("Each student sees a hint here")) say("the instructor's prep page does not say where the hints go");
  // The door on the student's home: the way in. Luke with his report in,
  // Charles without, Pepe off the tables, a class with no sit-down, and the
  // week after the last sit-down.
  const { SitdownDoor } = await import("../src/engine/portal/StudentHome.jsx");
  const door = (name, data = d, extra = {}) => html(<SitdownDoor config={scfg} data={data} name={name} now={before} {...extra} />);
  if (!door("Luke Baird").includes("Your Scouting Report is in") || !door("Luke Baird").includes("/comm118/sitdown") || !door("Luke Baird").includes("Wednesday, October 21, 9:15 AM")) say("Luke's door does not say his report is in, or where he sits");
  if (!door("Charles Kosinski").includes("Scouting Report due")) say("Charles's door does not carry the deadline");
  if (!door("Pepe LeFritz").includes("Your group and time are on the page")) say("a student off the tables has no door");
  if (door("Luke Baird", d, { config: { ...scfg, id: "comm3" } }) !== "") say("a class with no sit-down draws the door");
  if (door("Luke Baird", d, { now: new Date(2026, 9, 24, 12).getTime() }) !== "") say("the door is still up after the last sit-down");
  if (!readFileSync(new URL("../src/engine/portal/StudentHome.jsx", import.meta.url), "utf8").includes("<SitdownDoor config")) say("the student home does not draw the door");
  if (!prepOf("Pepe LeFritz").includes("no hints to show")) say("a student off the tables is not told there are no hints");
  // Charles has not turned in; Luke sees that, and no link.
  if (!page("Luke Baird", before).includes("Not turned in yet")) say("a table-mate with no link is not marked");
  // After the release, Charles's link is on Luke's page.
  const d2 = withLink(d, "Charles Kosinski", "https://x.test/charles-prep", asgs[0], after - 1000, "e2");
  const lukeAfter = page("Luke Baird", after, d2);
  if (!lukeAfter.includes("https://x.test/charles-prep") || !lukeAfter.includes("Open Charles")) say("Charles's link is not on Luke's page after the release");
  if (page("Luke Baird", before, d2).includes("https://x.test/charles-prep")) say("Charles's link is on Luke's page before the release");
  // A student with no link sees the box, and a student not at a table sees the words.
  const charles = page("Charles Kosinski", before);
  if (!charles.includes("Turn in the link") || charles.includes("Change the link")) say("Charles, with no link, does not get the box");
  const nobody = page("Pepe LeFritz", before);
  if (!nobody.includes("not in a group yet") || !nobody.includes(WORDS["head.guidelines"])) say("a student off the tables does not get the words");
  // Emma signs in as Vianna and lands at the Friday table with her own link.
  const d3 = withLink(d, "Vianna Alvarez", "https://x.test/emma", null, before - 500, "e3");
  const emma = page("Vianna Alvarez", before, d3);
  if (!emma.includes("Friday, October 23, 9:45 AM") || !emma.includes("https://x.test/emma")) say("Vianna's page is not Emma's table with her link");
  // The instructor: every table, every link, the count.
  const all = html(<SitdownBody config={scfg} data={d2} update={() => {}} viewer={{ instructor: true }} copy={copy} instructor now={after} />);
  for (const want of ["2 of 25", ">turned in<", "Friday, October 23, 9:45 AM", "https://x.test/charles-prep", "Hand-ins also land on Sit-Down 1 prep", "Open the prep page"]) {
    if (!all.includes(want)) say("the instructor's view lacks " + JSON.stringify(want));
  }
  const none = html(<SitdownBody config={scfg} data={{ ...d2, assignments: [] }} update={() => {}} viewer={{ instructor: true }} copy={copy} instructor now={before} />);
  if (!none.includes("No assignment on My Work points at this page yet")) say("the instructor is not told there is no assignment");
  // The sheet is its own page. Andrew, 2026-10-20: "one page for me one page
  // for students." His view of the Sit-Down page carries the door to the
  // sheet and none of the sheet; the sheet page carries the read across the
  // class, then each table with the picks first and everyone after, every
  // question tagged with who the question is about.
  if (!all.includes("/comm118/sitdown/sheet") || !all.includes("Open my sheet: every group, every question")) say("the instructor's view has no door to the sheet");
  const { appsFor } = await import("../src/engine/apps.js");
  if (!appsFor(scfg, "instructor").some(a => a.href === "/comm118/sitdown/sheet")) say("his menu has no Sit-Down sheet");
  if (appsFor(scfg, "student").some(a => String(a.href || "").includes("/sheet"))) say("a student's menu has the sheet");
  const { SheetBody } = await import("../src/engine/SitdownPage.jsx");
  const fixture = { written: "2026-10-20", counts: { roster: 25, turnedIn: 22, read: 15, locked: 6, notADoc: 1, missing: 3 },
    overview: ["22 of 25 turned in a link by Monday night."],
    roll: [{ name: "Luke Baird", table: "wed-915", status: "read", line: "Solid." }, { name: "Charles Kosinski", table: "wed-915", status: "missing", line: "No link turned in." }],
    tables: { "wed-915": { focus: "Three of four in.", people: [
      { name: "Luke Baird", role: "Sports bar owner", status: "read", focus: "The bar as a third space.", relations: [{ with: "Charles", line: "Needs a venue." }],
        questions: [{ q: "How do I keep a third space full?", for: null, ask: true }, { q: "What would the hardships be?", for: "Charles", ask: false }] },
      { name: "Charles Kosinski", role: "Head of stadium real estate", status: "missing", focus: "No report turned in.", relations: [], questions: [] },
    ], ask: [] } } };
  if (all.includes("The work") || all.includes("Ask first")) say("the instructor's Sit-Down page carries the sheet");
  fixture.tables["wed-915"].people[0].points = ["Streaming at home makes the room more valuable."];
  fixture.tables["wed-915"].people[0].voice = "His own. First person and casual.";
  // One page: a button to each group, the read across the class with every
  // name's role, then every group in full: the seats with roles, each
  // person's summary, good points and whose writing, then the questions by
  // who they are for, with the writer's job, the picks bold.
  const sheeted = html(<SheetBody config={scfg} data={d2} instructor sheet={fixture} />);
  for (const want of ["The sheet", "The work", "22 of 25 turned in. 15 read, 6 locked, 1 not a Doc, 3 missing.", 'href="#wed-915"', "Wed 9:15", "Fri 9:45", "No link turned in.",
    'id="wed-915"', "Wednesday, October 21, 9:15 AM", "Three of four in.", "Each person", "The bar as a third space.", "Good points", "Streaming at home makes the room more valuable.", "Whose writing", "His own. First person and casual.", "Not turned in", "No report turned in.", "by who they are for", "For Charles Kosinski, head of stadium real estate", "From Luke, sports bar owner", "What would the hardships be?", "Their own questions", "Luke Baird, sports bar owner", "How do I keep a third space full?", "Nobody wrote a question for Luke", "No sheet for this group yet.", "Group 1 of 6 · ", "Group 6 of 6 · ", "Who is at the table", "1 question, 1 to ask"]) {
    if (!sheeted.includes(want)) say("the sheet lacks " + JSON.stringify(want));
  }
  if (!/class="rn"><a class="rep" href="https:\/\/docs.google.com\/document\/d\/luke"[^>]*>Luke Baird<\/a>(<!-- -->)?<i>, sports bar owner<\/i>/.test(sheeted)) say("the roll has no role beside a name, or no link on the name");
  // Every report is one click away: the seat, the card, the roll. Andrew,
  // 2026-10-20: "need links to all student work on both pages."
  if (!sheeted.includes("Open Luke&#x27;s report") || !sheeted.includes("Open Charles&#x27;s report") || !sheeted.includes("https://x.test/charles-prep")) say("a person's card has no link to their report");
  if (!/<li class="pc" data-c="0"><b><a class="rep" href="https:\/\/docs.google.com\/document\/d\/luke"/.test(sheeted)) say("a seat has no link to the report");
  if (sheeted.includes("Open Catherine&#x27;s report")) say("a person with no link got an Open button");
  // Every seat at the top of a group carries a role, from the sheet or the roles page.
  if (!/<li class="pc" data-c="1"><b><a class="rep" href="https:\/\/x.test\/charles-prep"[^>]*>Charles Kosinski<\/a><\/b><i>, head of stadium real estate<\/i>/.test(sheeted) || !/<b>Sophia Alvarenga<\/b><i>, [a-z]/.test(sheeted)) say("a seat at the top of a group has no role");
  if (!/class="qi ask"><span class="ck" aria-hidden="true">✓<\/span><span class="qb"><span class="q">How do I keep a third space full/.test(sheeted) || !/class="qi"><span class="ck" aria-hidden="true"><\/span><span class="qb"><span class="q">What would the hardships be\?<\/span><span class="from">From Luke, sports bar owner<\/span>/.test(sheeted)) say("the picked question is not the one with the check, or the writer is not under the question");
  if (html(<SheetBody config={scfg} data={d2} instructor group="wed-915" sheet={fixture} />) !== sheeted) say("a group's address draws a different page");
  // The read from the recording, 2026-10-21: part 3 of a group once the
  // meeting is on the sheet, the questions moving to 4 and 5; talk time as a
  // chip a person, his without a seat colour; a card a person in the top
  // line, what worked, what to work on shape. Without a meeting, nothing.
  if (sheeted.includes("from the recording") || !/<span class="num">3<\/span>The questions/.test(sheeted)) say("a group with no recording shows a recording part, or the questions moved");
  const heard = JSON.parse(JSON.stringify(fixture));
  heard.tables["wed-915"].meeting = { recorded: "2026-10-21", length: "36:30", talk: [{ name: "Andrew", time: "14:00" }, { name: "Luke Baird", time: "3:28" }], notes: ["Seven questions, all Andrew's."] };
  heard.tables["wed-915"].people[0].heard = { top: "Said the least and used it.", worked: "Had a concrete answer ready.", workOn: "His sources never came out loud." };
  const heardHtml = html(<SheetBody config={scfg} data={d2} instructor sheet={heard} />);
  for (const want of ['<span class="num">3</span>The sit-down, from the recording', '<span class="num">4</span>The questions', '<span class="num">5</span>Their own questions', "Seven questions, all Andrew&#x27;s.",
    '<li class=""><b>14:00</b><span>Andrew</span></li>', '<li class="pc" data-c="0"><b>3:28</b><span>Luke</span></li>', 'class="p top">Said the least and used it.', "What worked", "Had a concrete answer ready.", "What to work on", "His sources never came out loud."]) {
    if (!heardHtml.includes(want)) say("the recording part lacks " + JSON.stringify(want));
  }
  if (html(<SheetBody config={scfg} data={d2} instructor={false} sheet={heard} />).includes("Said the least")) say("a student can see the read from the recording");
  // A student never sees the sheet, even when one is handed in.
  for (const g of ["", "wed-915"]) {
    const lukeSheet = html(<SheetBody config={scfg} data={d2} instructor={false} group={g} sheet={fixture} />);
    if (lukeSheet.includes("The work") || lukeSheet.includes("The bar as a third space.") || !lukeSheet.includes("This page is the instructor")) say("a student can see the instructor's sheet at " + JSON.stringify(g));
  }
  // Every word a student reads is a clause that ends on something named.
  Object.entries(WORDS).forEach(([k, v]) => {
    for (const clause of String(v).split(/[.;,]/)) if (/\b(it|this|that|one|them)\s*$/i.test(clause.trim())) say("the words at " + k + " end a clause on a word that names nothing: " + JSON.stringify(clause.trim()));
    if (String(v).includes("—")) say("the words at " + k + " carry an em dash");
  });
}

// Late work and regrades. Andrew, 2026-10-06: turn in late with a reason, and
// one regrade request per challenge, answered by his next grade or comment.
{
  const say = (m) => { console.error("  FAIL  late and regrade: " + m); failedEarly++; };
  const { ChallengePage } = await import("../src/engine/portal/MyWork.jsx");
  const { regradePending: pending, regradeOf: rOf } = await import("../src/engine/grades.js");
  const N = "Ada Lovelace";
  const lcfg = { ...cfg0, storageKey: "smoke-late", profileTask: null, students: [{ name: N }],
    assignments: [{ id: "past", title: "Past due", due: "Jan 5" }, { id: "done", title: "Graded one", due: "Jan 5" }] };
  const graded = { done: { [N]: [{ id: "s1", ts: 10, type: "submission", link: "https://x.test/a" }, { id: "g1", ts: 20, type: "grade", letter: "B", bucket: "b", board: true }] } };
  const d0 = { assignments: lcfg.assignments, students: lcfg.students, assignmentLog: graded };
  const page = (data, id) => renderToString(<ChallengePage config={lcfg} data={data} update={() => {}} name={N} id={id} go={() => {}} />);
  if (!page(d0, "past").includes("Turn in late")) say("a missed challenge has no Turn in late");
  if (page(d0, "done").includes("Turn in late")) say("a graded challenge offers Turn in late");
  if (!page(d0, "done").includes("Request a regrade")) say("a graded challenge has no Request a regrade");
  const asked = { ...d0, assignmentLog: { done: { [N]: [...graded.done[N], { id: "r1", ts: 30, type: "regrade", text: "I fixed the intro", link: "" }] } } };
  const html = page(asked, "done");
  if (html.includes("Request a regrade")) say("a second regrade can be asked for");
  if (!html.includes("You asked for a regrade on")) say("the request is not in the student's log");
  const log = asked.assignmentLog.done[N];
  if (!pending(log) || rOf(log)?.text !== "I fixed the intro") say("a fresh request is not pending");
  if (pending([...log, { id: "c1", ts: 40, type: "comment", from: "instructor", text: "Looked again" }])) say("his comment does not answer the request");
  if (pending([...log, { id: "g2", ts: 40, type: "grade", letter: "A", bucket: "a", board: true }])) say("a new grade does not answer the request");
  if (pending([...log, { id: "c2", ts: 40, type: "comment", from: "student", text: "hello?" }])) {} else say("the student's own comment answered the request");
}

// The week 4 and week 9 check-ins. Andrew, 2026-10-06; the second moved to week 9 on 2026-11-09.
{
  const say = (m) => { console.error("  FAIL  check-ins: " + m); failedEarly++; };
  const ci = await import("../src/engine/checkins.js");
  const { assignmentsOf } = await import("../src/engine/profileTask.js");
  const { dueSoon } = await import("../src/engine/DueCard.jsx");
  const weeks = [["Sep 21", "Sep 23"], ["Sep 28"], ["Oct 5"], ["Oct 14", "Oct 16"], ["Oct 19"], ["Oct 26"], ["Nov 2"], ["Nov 9"], ["Nov 16"]].map((dates, i) => ({ id: "w" + i, dates }));
  const c = { storageKey: "smoke-ci", scheduleWeeks: weeks, assignments: [] };
  const [w4, w9] = ci.checkinTasksOf(c, {});
  if (!w4 || w4.opensAt !== "2026-10-12T00:00" || w4.due !== "Oct 18") say("week 4 does not run Monday Oct 12 to Sunday Oct 18: " + JSON.stringify(w4));
  if (!w9 || w9.opensAt !== "2026-11-16T00:00" || w9.due !== "Nov 22") say("week 9 does not run Nov 16 to Nov 22");
  if (ci.checkinTasksOf({ scheduleWeeks: weeks.slice(0, 8) }, {}).length !== 1) say("a term with eight weeks has a week 9 check-in");
  if (ci.checkinTasksOf({ scheduleWeeks: weeks.slice(0, 3) }, {}).length) say("a term with three weeks has a check-in");
  const only4 = ci.checkinTasksOf({ ...c, checkinWeeks: [4] }, {});
  if (only4.length !== 1 || only4[0].id !== "checkin-4") say("a class that names week 4 alone still has a week 9 check-in");
  if (ci.checkinDue({ ...c, checkinWeeks: [4] }, {}, "Ada Lovelace", Date.parse("2026-11-18T12:00"), { "final-prefs": true })) say("a class with no week 9 check-in still asks for it");
  for (const id of ["comm3", "comm118"]) { const cfg = (await import("../src/config/" + id + ".js")).default; if (ci.checkinTasksOf(cfg, {}).some(t => t.id === "checkin-9")) say(id + " still has a week 9 check-in this term"); }
  if (!assignmentsOf(c, {}).some(a => a.id === "checkin-4")) say("the check-in is not among the class's challenges");
  const N = "Ada Lovelace";
  const mid = Date.parse("2026-10-14T12:00");
  if (ci.checkinDue(c, {}, N, Date.parse("2026-10-11T12:00"))) say("the check-in shows before its week");
  if (ci.checkinDue(c, {}, N, mid)?.id !== "checkin-4") say("the check-in is not in front of the site during week 4");
  if (dueSoon(c, {}, N, Date.parse("2026-10-17T12:00")).some(a => a.id === "checkin-4")) say("the check-in also gets a due-soon card");
  const ans = { going: "ok", differently: "read", support: "examples", challenge: "time" };
  const d1 = ci.saveCheckin({}, w4, N, ans, "Learn to write", mid);
  if (ci.checkinDue(c, d1, N, mid)) say("the check-in comes back after it is in");
  const wk9 = Date.parse("2026-11-18T12:00");
  if (w9.after !== "final-prefs" || w4.after) say("only the week 9 check-in waits for the final project preferences");
  if (ci.checkinDue(c, {}, N, wk9)) say("the week 9 check-in shows before the preferences are handed in");
  if (ci.checkinDue(c, {}, N, wk9, { "final-prefs": false })) say("the week 9 check-in shows with the preferences not handed in");
  if (ci.checkinDue(c, {}, N, wk9, { "final-prefs": true })?.id !== "checkin-9") say("the week 9 check-in does not show once the preferences are in");
  if (ci.checkinDue(c, ci.saveCheckin({}, w9, N, ans, "", wk9), N, wk9, { "final-prefs": true })) say("the week 9 check-in comes back after it is in");
  if (ci.checkinDue(c, {}, N, Date.parse("2026-11-23T12:00"), { "final-prefs": true })) say("the week 9 check-in shows after its Sunday");
  if (d1.profiles?.[N]?.goals !== "Learn to write") say("a goal written in the check-in is not on the profile");
  if ((d1.assignmentLog["checkin-4"][N] || []).filter(e => e.type === "submission").length !== 1) say("the first submit is not a submission");
  const d2 = ci.saveCheckin(d1, w4, N, { ...ans, going: "better" }, "", mid + 1000);
  if ((d2.assignmentLog["checkin-4"][N] || []).length !== 1 || ci.answersOf(d2, "checkin-4", N).going !== "better") say("an edit adds a second submission or loses the change");
}

// The Summary read of a check-in. Andrew, 2026-11-03: "do a qualitative
// analysis and give me summary info."
{
  const say = (m) => { console.error("  FAIL  check-in summary: " + m); failedEarly++; };
  const { checkinSummary, checkinLines } = await import("../src/engine/checkinSummary.js");
  const asg = { id: "checkin-4", title: "Week 4 check-in" };
  const roster = [{ name: "Ada Lovelace", section: "8:00" }, { name: "Bob Ross", section: "8:00" }, { name: "Cy Twombly", section: "10:30" }, { name: "Di Prima", section: "10:30" }];
  const data = { checkins: { "checkin-4": {
    "Ada Lovelace": { going: "Going well, I enjoy the class and the people in it a lot.", differently: "Read the textbook properly before class and start the assignments earlier in the week.", support: "Nothing at the moment.", challenge: "Time management with my other classes and my job on the weekends." },
    "Bob Ross": { going: "Honestly I feel behind and a bit lost, the first project did not go the way I wanted.", differently: "Ask more questions in class and go to office hours when I am stuck.", support: "More examples in the assignment instructions would help me see what you mean.", challenge: "Coming up with ideas for the projects before the week runs out." },
    "Cy Twombly": { going: "Good", differently: "Nothing", support: "N/A", challenge: "none" },
  } } };
  const s = checkinSummary(data, asg, roster);
  if (s.answered !== 3 || s.of !== 4 || s.waiting.join() !== "Di Prima") say("the count is off: " + JSON.stringify([s.answered, s.of, s.waiting]));
  if (s.bySection.map(b => b.section + b.answered + "/" + b.of).join() !== "8:002/2,10:301/2") say("sections are off: " + JSON.stringify(s.bySection));
  if (s.asks.length !== 1 || s.asks[0].name !== "Bob Ross" || s.nothing !== 2) say("the asks are off: " + JSON.stringify(s.asks));
  if (s.struggling.map(x => x.name).join() !== "Bob Ross" || s.fine !== 2) say("the struggle read is off: " + JSON.stringify(s.struggling));
  if (s.thin.map(t => t.name).join() !== "Cy Twombly") say("the thin list is off: " + JSON.stringify(s.thin));
  const theme = (list, id) => list.find(t => t.id === id)?.names || [];
  if (theme(s.challenges, "time").join() !== "Ada Lovelace" || theme(s.challenges, "ideas").join() !== "Bob Ross" || theme(s.challenges, "none").join() !== "Cy Twombly") say("challenge themes are off: " + JSON.stringify(s.challenges.map(t => [t.id, t.names])));
  if (theme(s.plans, "read").join() !== "Ada Lovelace" || !theme(s.plans, "speak").includes("Bob Ross") || theme(s.plans, "same").join() !== "Cy Twombly") say("plan themes are off: " + JSON.stringify(s.plans.map(t => [t.id, t.names])));
  const lines = checkinLines(data, asg, roster);
  if (lines.length !== 3 || lines.some(l => /Ada|Bob|Cy/.test(l))) say("the lines for Claude carry a name or the wrong count");
}

// The visual story's saver: typing is never lost. Andrew, 2026-10-13: "If you
// have a situation in which students type something that disappears, real
// trouble." A store that fails keeps the words in the browser copy; a reload
// on the same computer puts them back and sends them; a blank answer comes
// off the server; words typed during a save are not marked saved.
{
  const say = (m) => { console.error("  FAIL  visual story saver: " + m); failedEarly++; };
  const mem = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, m }; };
  const server = { answers: { headline: "Old" } };
  let down = false;
  const store = {
    async load() { return { answers: { ...server.answers }, submitted_at: null }; },
    async save(f, v) { if (down) throw new Error("offline"); server.answers[f] = v; },
    async remove(f) { if (down) throw new Error("offline"); delete server.answers[f]; },
  };
  const ls = mem();
  const statuses = [];
  const a = createSaver({ store, draftKey: "k", storage: ls, onStatus: s => statuses.push(s), delay: 1, retry: 100000 });
  const first = await a.load();
  if (first.answers.headline !== "Old") say("the server's answer did not load");
  down = true;
  a.change("topic", "Run clubs at dawn");
  await a.flush();
  if (server.answers.topic) say("a failed save reached the server");
  if (!JSON.parse(ls.getItem("k") || "{}").topic) say("a failed save is not kept in the browser copy");
  if (statuses[statuses.length - 1] !== "retrying") say("a failed save does not say Not saved, trying again");
  a.destroy();
  // The tab closed. A new load on the same computer, back online.
  down = false;
  const b = createSaver({ store, draftKey: "k", storage: ls, delay: 1, retry: 100000 });
  const again = await b.load();
  if (again.answers.topic !== "Run clubs at dawn") say("the unsaved words did not come back after a reload");
  await b.flush();
  if (server.answers.topic !== "Run clubs at dawn") say("the words that came back were not sent to the server");
  if (ls.getItem("k")) say("the browser copy was not cleared once the server had the words");
  b.change("headline", "  ");
  await b.flush();
  if ("headline" in server.answers) say("a blank answer stayed on the server");
  // Typed while a save is out: the newer words stay pending and go next.
  let release;
  const slow = { ...store, async save(f, v) { await new Promise(r => { release = r; }); server.answers[f] = v; } };
  const c = createSaver({ store: slow, draftKey: "s", storage: mem(), delay: 100000, retry: 100000 });
  await c.load();
  c.change("topic", "one");
  const out = c.flush();
  await new Promise(r => setTimeout(r, 0));
  c.change("topic", "one two");
  release();
  await out;
  await new Promise(r => setTimeout(r, 0));
  if (c.pending().topic !== "one two" && server.answers.topic !== "one two") say("words typed during a save were dropped");
  if (release) release();
  c.destroy();
  if (missingOf({ prompt: "scene" }).length !== FIELDS.length - 1) say("hand in does not count the empty boxes");
  if (standing("2026-10-16T10:00:00Z", { status: "needs_work", reviewed_at: "2026-10-16T09:00:00Z" }).kind !== "waiting") say("a topic handed in again after a review is not waiting");
  if (standing("2026-10-16T10:00:00Z", { status: "approved", reviewed_at: "2026-10-16T11:00:00Z" }).kind !== "approved") say("an approval after the hand in does not show");
}
// The visual story's rules, from the planning page. Andrew, 2026-10-13.
{
  const say = (m) => { console.error("  FAIL  visual story rules: " + m); failedEarly++; };
  const img = (id, extra = {}) => ["block:" + id, JSON.stringify({ type: "image", path: "c/e/" + id + ".jpg", w: 1200, h: 800, layout: "full", caption: "word ".repeat(30).trim(), graphic: false, source: "", reasons: ["action"], other: "", ...extra })];
  const ids = ["aa", "bb", "cc", "dd", "ee", "ff"];
  const base = { headline: "Run club", feature: "aa", order: JSON.stringify(ids), ...Object.fromEntries(ids.map(id => img(id))) };
  const good = vsm.storyOf(base);
  if (vsm.imageCount(good) !== 6 || vsm.wordCount(good) !== 180) say("the counts are off: " + vsm.imageCount(good) + " images, " + vsm.wordCount(good) + " words");
  if (vsm.problemsOf(good).length) say("a finished story still has problems: " + vsm.problemsOf(good).join(" | "));
  const five = vsm.storyOf({ ...base, order: JSON.stringify(ids.slice(0, 5)), "block:ff": "" });
  if (!vsm.problemsOf(five).some(p => /Add 1 more image/.test(p))) say("five images does not ask for one more");
  const long = vsm.storyOf({ ...base, "block:tx": JSON.stringify({ type: "text", text: "word ".repeat(130) }), order: JSON.stringify([...ids, "tx"]) });
  if (!vsm.problemsOf(long).some(p => /^Cut 10 words/.test(p))) say("310 words does not ask for a cut of 10");
  const graphic = vsm.storyOf({ ...base, ...Object.fromEntries([img("aa", { graphic: true, source: "" })]) });
  if (!vsm.problemsOf(graphic).some(p => /source line/.test(p))) say("a graphic with no source line passes");
  const noWhy = vsm.storyOf({ ...base, ...Object.fromEntries([img("bb", { reasons: [] })]) });
  if (!vsm.problemsOf(noWhy).some(p => /Image 2: mark why/.test(p))) say("an image with no reason passes");
  const other = vsm.storyOf({ ...base, ...Object.fromEntries([img("cc", { reasons: ["other"], other: "" })]) });
  if (!vsm.problemsOf(other).some(p => /Other/.test(p))) say("Other with no words passes");
  const byNobody = vsm.storyOf({ ...base, ...Object.fromEntries([img("dd", { by: "other", byName: " " })]) });
  if (!vsm.problemsOf(byNobody).some(p => /Image 4: you marked Someone else/.test(p))) say("Someone else with no name passes");
  // An HTML story: headline, feature image and the file, and nothing else. Andrew, 2026-10-21.
  const htmlDone = vsm.storyOf({ headline: "Run club", kind: "html", feature: "aa", order: JSON.stringify(["aa"]), ...Object.fromEntries([img("aa", { reasons: [] })]), html: JSON.stringify({ path: "c/e/x.html", name: "story.html", size: 2048 }) });
  if (!vsm.isHtmlStory(htmlDone)) say("kind html is not an HTML story");
  if (vsm.problemsOf(htmlDone).length) say("a finished HTML story still has problems: " + vsm.problemsOf(htmlDone).join(" | "));
  if (vsm.featureImage(htmlDone)?.id !== "aa") say("the feature image of an HTML story is not its picture");
  const htmlBare = vsm.storyOf({ headline: "Run club", kind: "html" });
  const bareProblems = vsm.problemsOf(htmlBare);
  if (!bareProblems.some(p => /feature image/.test(p)) || !bareProblems.some(p => /HTML file/.test(p)) || bareProblems.length !== 2) say("a bare HTML story asks for the wrong things: " + bareProblems.join(" | "));
  if (vsm.storyOf({ kind: "html", html: "not json" }).html !== null) say("a broken html answer is not dropped");
  if (vsm.storyOf({ kind: "pictures" }).kind !== "pictures" || vsm.storyOf({}).kind !== "pictures") say("a story with no kind is not a pictures story");
  // A section opens on its own once its time has passed, and only from building.
  const t0 = Date.parse("2026-10-26T07:05:00Z");
  if (vsm.stageAt({ stage: "building", opens_at: "2026-10-26T07:05:00Z" }, t0) !== "reading") say("a section past its open time is not reading");
  if (vsm.stageAt({ stage: "building", opens_at: "2026-10-26T07:05:00Z" }, t0 - 1000) !== "building") say("a section before its open time is already reading");
  if (vsm.stageAt({ stage: "closed", opens_at: "2026-10-26T07:05:00Z" }, t0) !== "closed") say("an open time reopens a closed section");
  if (vsm.stageAt(undefined, t0) !== "building" || vsm.stageAt({ stage: "building", opens_at: null }, t0) !== "building") say("no row or no time is not building");
  {
    const { renderToStaticMarkup } = await import("react-dom/server");
    // On the server the fetch never runs, so the page waits; the frame itself is checked by hand on the practice class.
    const shown = renderToStaticMarkup(<StoryView story={htmlDone} urls={{ "c/e/x.html": "https://x.test/s.html" }} credit="" />);
    if (!/Loading the story/.test(shown)) say("an HTML story with a link does not wait for the words");
    if (/<img|<figure/.test(shown)) say("an HTML story's page draws its picture blocks");
    if (/x\.test\/s\.html/.test(shown)) say("an HTML story's page links straight to the file, which Supabase serves as plain text");
    const noFile = renderToStaticMarkup(<StoryView story={{ ...htmlDone, html: null }} urls={{}} credit="" />);
    if (!/shows up here once you upload/.test(noFile)) say("an HTML story with no file does not say so");
    const src = String(StoryView.toString()) + String(HtmlFrame.toString());
    if (!/allow-scripts allow-popups allow-popups-to-escape-sandbox/.test(src) || /allow-same-origin/.test(src)) say("the HTML frame is not sandboxed without same-origin");
    if (!/srcDoc/.test(src)) say("the HTML frame does not take the words as srcdoc");
  }
  // No credit line while the stories are anonymous, Andrew, 2026-10-13.
  {
    const { renderToStaticMarkup } = await import("react-dom/server");
    const one = vsm.storyOf({ headline: "Run club", order: JSON.stringify(["aa"]), "block:aa": JSON.stringify({ type: "image", path: "p", w: 800, h: 600, caption: "Dawn", by: "other", byName: "Maria Lopez" }) });
    const html = renderToStaticMarkup(<StoryView story={one} urls={{ p: "x.jpg" }} credit="" />);
    if (/Photo|Maria/.test(html)) say("an anonymous story shows a photo credit");
  }
  // A block saved before its place in the order is kept, at the end.
  const orphan = vsm.storyOf({ ...base, "block:zz": JSON.stringify({ type: "text", text: "hi" }) });
  if (orphan.blocks[orphan.blocks.length - 1].id !== "zz") say("a block missing from the order was dropped");
  if (vsm.layoutOf({ w: 1000, h: 800, layout: "left" }) !== "full") say("a landscape photo can sit beside text");
  if (vsm.layoutOf({ w: 800, h: 800, layout: "left" }) !== "full") say("a square photo can sit beside text");
  if (vsm.layoutOf({ w: 800, h: 1200, layout: "right" }) !== "right") say("a portrait photo cannot sit beside text");
  if (vsm.problemsOf(vsm.storyOf({ ...base, link: "www.example.com" })).every(p => !/link/.test(p))) say("a link without http passes");
  const fit = vsp.fitWithin(4032, 3024);
  if (fit.w !== 2000 || fit.h !== 1500) say("a phone photo is not brought to 2000 on the long side");
  if (vsp.fitWithin(800, 600).w !== 800) say("a small picture is enlarged");
  if (!vsp.isHeic({ name: "IMG_0001.HEIC", type: "" }) || vsp.isHeic({ name: "a.jpg", type: "image/jpeg" })) say("HEIC files are not told apart");
  if (!/^[a-z]+$/.test(vsp.letterId())) say("a block id breaks the field rule");
}
{
  const say = (m) => { console.error("  FAIL  visual story pods: " + m); failedEarly++; };
  const people = n => Array.from({ length: n }, (_, i) => ({ email: "s" + i + "@x.test" }));
  const sizes = (list) => Object.values(list.reduce((m, p) => { m[p.pod] = (m[p.pod] || 0) + 1; return m; }, {})).sort();
  if (JSON.stringify(sizes(vsr.suggestPods(people(25)))) !== JSON.stringify([5, 5, 5, 5, 5])) say("25 students are not five pods of five");
  if (sizes(vsr.suggestPods(people(17))).some(n => n < 4 || n > 6)) say("17 students make a pod smaller than 4 or larger than 6: " + sizes(vsr.suggestPods(people(17))));
  if (vsr.suggestPods(people(3)).length !== 3) say("a small section loses students");
  if (vsr.suggestPods(people(26)).length !== 26) say("someone is left out of the pods");
}
cases.push(["Visual story, reading view", <StoryView story={vsm.storyOf({ headline: "Run club", order: JSON.stringify(["aa", "tx"]), "block:aa": JSON.stringify({ type: "image", path: "p", w: 800, h: 1200, layout: "left", caption: "Dawn", graphic: true, source: "Strava" }), "block:tx": JSON.stringify({ type: "text", text: "Words" }) })} urls={{ p: "x.jpg" }} credit="Pat Lee" />, "Graphic: Pat Lee. Source: Strava"]);
cases.push(["Visual story, someone else's photo, named", <StoryView story={vsm.storyOf({ headline: "Run club", order: JSON.stringify(["aa"]), "block:aa": JSON.stringify({ type: "image", path: "p", w: 800, h: 600, caption: "Dawn", by: "other", byName: "Maria Lopez" }) })} urls={{ p: "x.jpg" }} credit="Pat Lee" />, "Photo: Maria Lopez"]);
cases.push(["Visual story, someone else's photo, anonymous", <StoryView story={vsm.storyOf({ headline: "Run club", order: JSON.stringify(["aa"]), "block:aa": JSON.stringify({ type: "image", path: "p", w: 800, h: 600, caption: "Dawn", by: "other", byName: "Maria Lopez" }) })} urls={{ p: "x.jpg" }} credit="" />, "Dawn"]);
cases.push(["Visual story, anonymous credit", <StoryView story={vsm.storyOf({ headline: "Run club", order: JSON.stringify(["aa"]), "block:aa": JSON.stringify({ type: "image", path: "p", w: 800, h: 600, caption: "Dawn" }) })} urls={{ p: "x.jpg" }} credit="" />, "Dawn"]);
cases.push(["Visual story pre-production, loading", <PreSheet store={{ load: () => new Promise(() => {}) }} viewer={{ id: "marty@example.com", name: "Marty McFly" }} classId="comm999" />, "Loading"]);

// Questions for Andrew, on the site. 2026-10-22: a set in decisions.js, one
// card a question on /<class>/decisions, the answers on the plan row, and the
// page in his menu only.
{
  const say = (m) => { console.error("  FAIL  decisions: " + m); failedEarly++; };
  const { DecisionsBody } = await import("../src/engine/DecisionsPage.jsx");
  const { setsFor, withAnswer, answersOf, answerLines, answeredCount } = await import("../src/engine/decisions.js");
  const { appsFor } = await import("../src/engine/apps.js");
  const { PLAN_KEYS } = await import("../src/engine/plan-keys.js");
  const dcfg = { ...cfg0, id: "comm118", path: "/comm118", code: "COMM 118", storageKey: "smoke-decisions" };
  const sets = setsFor("comm118");
  const s2 = sets.find(s => s.id === "section-2");
  if (!s2) say("COMM 118 has no section-2 set");
  if (!PLAN_KEYS.has("decisions")) say("decisions is not on the plan row");
  if (!appsFor(dcfg, "instructor").some(a => a.href === "/comm118/decisions")) say("his menu has no Decisions");
  if (appsFor(dcfg, "student").some(a => a.href === "/comm118/decisions")) say("a student's menu has Decisions");
  let d = { decisions: {} };
  d = withAnswer(d, "section-2", "block", { pick: "thu-nov-12" });
  d = withAnswer(d, "section-2", "cut", { picks: ["coordination", "emotion-time"] });
  d = withAnswer(d, "section-2", "cut", { notes: "Rename power." });
  const a = answersOf(d, "section-2");
  if (a.block?.pick !== "thu-nov-12" || a.cut?.picks?.length !== 2 || a.cut?.notes !== "Rename power.") say("an answer did not land, or a note replaced the picks");
  if (!d.decisions["section-2"].updatedAt) say("the set has no updatedAt");
  if (s2 && answeredCount(s2, a) !== 2) say("the answered count is " + answeredCount(s2, a) + ", wanted 2");
  const lines = s2 ? answerLines(s2, a) : [];
  if (!lines.some(l => l.includes("Thursday, November 12")) || !lines.some(l => l.includes("Rename power."))) say("the lines do not carry the answer or the note");
  const page = renderToString(<DecisionsBody config={dcfg} data={d} update={() => {}} sets={sets} />);
  for (const want of ["Five calls on the culture section", "Where does the third block", "Thursday, November 12", "Cut 2 of 2", "Copy my answers", "2 of 6 answered", 'placeholder="A concept to add, or a rename"']) {
    if (!page.includes(want)) say("the page lacks " + JSON.stringify(want));
  }
  if (!/id="dc-section-2-block-thu-nov-12"[^>]*checked=""/.test(page)) say("the picked option is not checked");
  if (/id="dc-section-2-block-none"[^>]*checked=""/.test(page)) say("an option he did not pick is checked");
  if (!/id="dc-section-2-cut-coordination"[^>]*checked=""/.test(page) || /id="dc-section-2-cut-power"[^>]*checked=""/.test(page)) say("the cut list does not show his two");
  if (!page.includes("Rename power.")) say("the note is not in its box");
  if (!renderToString(<DecisionsBody config={dcfg} data={{}} update={() => {}} sets={sets} />).includes("Nothing answered yet.")) say("an empty set does not say so");
  if (!renderToString(<DecisionsBody config={dcfg} data={d} update={() => {}} sets={[]} />).includes("No questions are waiting for you.")) say("a class with no sets does not say so");
}

// Five topics from the Ishak chapter, 2026-10-22: a chapter, five topic
// cards with three boxes each, and the review folding the same topic across
// students.
{
  const say = (m) => { console.error("  FAIL  team topics: " + m); failedEarly++; };
  if (TOPIC_FIELDS.length !== TOPIC_SLOTS.length * 4) say("the field list is not four a slot");
  if (TOPIC_FIELDS.some(f => !/^[a-z]+(:[a-z])?$/.test(f))) say("a field name breaks the table's rule");
  const full = Object.fromEntries(TOPIC_FIELDS.map(f => [f, "x"]));
  if (topicsMissing(full).length) say("a full sheet reads as missing something");
  if (topicsMissing({ ...full, "wonder:c": " " }).length !== 1) say("a blank wonder is not missing");
  const a = { "topic:a": "Cohesion", "finding:a": "f1", "opinion:a": "o1", "wonder:a": "w1", "topic:b": "Power", "finding:b": "f2" };
  if (topicsOf(a).length !== 2 || topicsOf(a)[1].topic !== "Power" || topicsOf(a)[1].opinion !== "") say("a student's topics do not read off the answers");
  const grouped = byTopic([{ answers: a, student: { name: "Ann", email: "ann@x" } }, { answers: { "topic:a": "cohesion.", "finding:a": "f3" }, student: { name: "Ben", email: "ben@x" } }]);
  if (grouped.length !== 2 || grouped[0].topic !== "Cohesion" || grouped[0].entries.length !== 2) say("the same topic spelled two ways is not one topic, or is not first");
  const { localWorksheet, listedFor, openTo } = await import("../src/engine/localWorksheets.js");
  const tt = localWorksheet("team-topics");
  if (!tt || !tt.review) say("team-topics is not a local worksheet with a review");
  if (tt && (!listedFor(tt, "comm118") || listedFor(tt, "comm3"))) say("team-topics is not COMM 118's, or is COMM 3's");
  if (tt && !openTo(tt, "comm118", {})) say("team-topics is not open to COMM 118");
}
// The audio story sheets, 2026-10-29: the field rule, what submit needs, the
// marks in and out of a review row, and the registry.
{
  const say = (m) => { console.error("  FAIL  audio story: " + m); failedEarly++; };
  if ([...IDEA_FIELDS, ...RESEARCH_FIELDS].some(f => !/^[a-z]+(:[a-z])?$/.test(f))) say("a field name breaks the table's rule");
  if (IDEA_REQUIRED.includes("other")) say("the Other strength is required");
  const full = Object.fromEntries(IDEA_FIELDS.map(f => [f, "x"]));
  if (ideasMissing(full).length) say("a full ideas sheet reads as missing something");
  if (ideasMissing({ ...full, "why:b": " " }).length !== 1) say("a blank why is not missing");
  if (researchMissing(Object.fromEntries(RESEARCH_FIELDS.map(f => [f, "x"]))).length) say("a full research sheet reads as missing something");
  {
    const { approvedOf, chosenOf } = await import("../src/engine/audiostory/research.jsx");
    if (!researchMissing(Object.fromEntries(RESEARCH_FIELDS.filter(f => f !== "picked").map(f => [f, "x"]))).includes("picked")) say("a research sheet with no idea picked does not read as missing the pick");
    const own = [{ slot: "a", idea: "Buses", mark: "top" }, { slot: "b", idea: "Trains", mark: "close" }, { slot: "c", idea: "Boats", mark: null }];
    if (approvedOf(own, null).length !== 1) say("an idea marked Not quite there, or not marked, reads as approved");
    const ap = approvedOf(own, { story: "Rain" });
    if (ap.length !== 2 || ap[1].slot !== "pair" || ap[1].idea !== "Rain") say("the pair's story is not an approved idea beside the student's own");
    if (approvedOf(own, { story: "buses" }).length !== 1) say("the pair's story doubles an idea already approved");
    if (approvedOf(null, null).length || approvedOf([], { story: "" }).length) say("no approved idea is not an empty list");
    if (chosenOf({ picked: "a" }, ap)?.idea !== "Buses" || chosenOf({ picked: "pair" }, ap)?.idea !== "Rain" || chosenOf({ picked: "b" }, ap) || chosenOf({}, ap)) say("the chosen idea does not read off the pick, or a pick no longer approved got through");
  }
  if (!RESEARCH_FIELDS.includes("audio")) say("the audio story is not a field");
  if (!audioOf(JSON.stringify({ path: "comm3/a@b/audio-x.m4a", seconds: 58 })) || audioOf("not json") || audioOf("")) say("the audio field does not read as a clip, or junk does");
  const memo = { name: "New Recording 3.m4a", type: "audio/x-m4a", size: 900000 };
  if (!audioFormat(memo) || !audioFormat({ name: "x.mp3", type: "", size: 1 }) || audioFormat({ name: "x.mov", type: "video/quicktime", size: 1 })) say("a format is not read off the type or the name");
  if (refuseAudio(memo, 58)) say("a 58-second memo is refused");
  if (refuseAudio(memo, 60.4)) say("a memo a phone calls 60 seconds is refused");
  if (!refuseAudio(memo, 62)) say("a 62-second memo is not refused");
  if (!refuseAudio({ name: "x.mov", type: "video/quicktime", size: 1 }, 10)) say("a video is not refused");
  if (!refuseAudio({ ...memo, size: 40 * 1024 * 1024 }, 10)) say("a 40 MB file is not refused");
  // Pairs: who asked for whom pairs first, shared words next, a loner stays alone.
  const P = (email, name, work, strengths, ideas, wants = []) => ({ email, name, section: "8:00", work, strengths, ideas, wants });
  const ann = P("ann@x", "Ann A", ["In a pair"], ["Technical strength"], [{ slot: "a", idea: "The bakery at dawn", mark: "top" }]);
  const ben = P("ben@x", "Ben B", ["Either one"], ["Storytelling"], [{ slot: "a", idea: "Night bakery sounds", mark: "ok" }]);
  const cy = P("cy@x", "Cy C", ["Individually"], ["Research"], [{ slot: "a", idea: "The last payphone", mark: "ok" }]);
  const di = P("di@x", "Di D", ["In a pair"], ["Research"], [{ slot: "b", idea: "Bus drivers", mark: "" }], [{ owner: "cy@x", slot: "a" }]);
  const got = suggestPairs([ann, ben, cy, di]);
  const of = (email) => got.find(p => p.members.includes(email));
  if (!of("ann@x") || !of("ann@x").members.includes("ben@x")) say("the two bakery ideas were not paired");
  if (of("ann@x").story !== "The bakery at dawn") say("the pair's story is not the Top idea");
  if (of("cy@x").members.length !== 1) say("someone who said Individually was paired");
  if (of("di@x").members.length !== 1) say("Di was paired with someone who did not want a pair");
  if (storyFor([di, cy]).story !== "The last payphone") say("the asked-for idea is not the story");
  const joined = joinPairs(got, of("di@x").id, of("cy@x").id);
  if (!joined || !joined.find(p => p.members.length === 2 && p.members.includes("di@x") && p.members.includes("cy@x"))) say("two solos did not join");
  if (joinPairs(joined, joined.find(p => p.members.includes("ann@x")).id, joined.find(p => p.members.includes("di@x")).id)) say("two pairs joined into four");
  const parted = splitPairs(joined, joined.find(p => p.members.includes("ann@x")).id);
  if (parted.filter(p => p.members.length === 1).length !== 2) say("a split pair is not two solos");
  if (wantKey("Ann@X ", "b") !== "ann@x|b" || parseWant("cy@x|a").slot !== "a" || parseWant("junk")) say("a want does not read back");
  if (IDEA_MARKS.map(m => m.id).join(",") !== "top,ok,close,no,ohno") say("the marks are not his five in his order");
  const marks = marksOf({ status: "approved", note: JSON.stringify({ a: "top", c: "ohno", d: "ok", b: "bogus" }) });
  if (marks.a !== "top" || marks.c !== "ohno" || marks.b || marks.d) say("marks do not read off the note, or a bad one got through");
  if (marksOf({ note: "not json" }).a || Object.keys(marksOf(null)).length) say("a bad note is not no marks");
  if (statusFor({}) !== "clear" || statusFor({ a: "ohno" }) !== "needs_work" || statusFor({ a: "ohno", b: "ok" }) !== "approved" || statusFor({ c: "top" }) !== "approved") say("a set of marks does not land on its status");
  {
    const { saysOf, noteFor, reasonsOf, REASONS } = await import("../src/engine/audiostory/ideas.jsx");
    const note = noteFor({ a: "close", b: "bogus" }, { a: ["  Needs to be  more specific ", "needs to be  more specific", ""], b: ["dropped"], c: ["no mark here"] });
    const back = JSON.parse(note);
    if (back.a !== "close" || back.b || back.says?.a?.length !== 1 || back.says?.a?.[0] !== "Needs to be more specific" || back.says.b || back.says.c) say("a note does not carry reasons by marked slot only, tidied");
    if (marksOf({ note }).a !== "close" || saysOf({ note }).a?.[0] !== "Needs to be more specific") say("marks and reasons do not read back off one note");
    if (Object.keys(saysOf({ note: "not json" })).length || Object.keys(saysOf(null)).length) say("a bad note is not no reasons");
    if (JSON.parse(noteFor({ a: "top" }, {})).says) say("a note with no reasons carries a says key");
    const tags = reasonsOf([{ note }, { note: JSON.stringify({ c: "no", says: { c: ["Too long", "needs to be more specific"] } }) }, null]);
    if (tags.length !== REASONS.length + 1 || tags[0] !== REASONS[0] || tags[tags.length - 1] !== "Too long") say("the tags are not his three then every reason once");
  }
  const ideas = ideasOf({ "idea:a": "Buses", "why:a": "one\ntwo", "idea:c": "Rain" });
  if (ideas.length !== 3 || ideas[0].why.length !== 2 || ideas[1].idea !== "" || ideas[2].idea !== "Rain") say("a student's ideas do not read off the answers");
  const { localWorksheet, listedFor, openTo } = await import("../src/engine/localWorksheets.js");
  const ai = localWorksheet("audio-ideas"), ar = localWorksheet("audio-research");
  if (!ai || !ai.review || !ai.board || !ai.control) say("audio-ideas is not a local worksheet with a review, a board and a control page");
  if (!ar || !ar.review || !ar.control) say("audio-research is not a local worksheet with a review and a control page");
  if (ai && (!listedFor(ai, "comm3") || listedFor(ai, "comm118"))) say("audio-ideas is not COMM 3's, or is COMM 118's");
  if (ai && !openTo(ai, "comm3", {})) say("audio-ideas is not open to COMM 3");
  if (ar && !openTo(ar, "comm3", {})) say("audio-research is not open to COMM 3");
}
cases.push(["Audio ideas, loading", <IdeasSheet store={{ load: () => new Promise(() => {}) }} viewer={{ id: "marty@example.com", name: "Marty McFly" }} classId="comm999" />, "Loading"]);
cases.push(["Audio research, loading", <ResearchSheet store={{ load: () => new Promise(() => {}) }} viewer={{ id: "marty@example.com", name: "Marty McFly" }} classId="comm999" />, "Loading"]);

// The audio story builder, 2026-10-29: the rules Submit checks, the five
// minute limit through audio.js, the story page, and the registry.
{
  const say = (m) => { console.error("  FAIL  audio story builder: " + m); failedEarly++; };
  const memo = { name: "story.m4a", type: "audio/x-m4a", size: 9000000 };
  if (refuseAudio(memo, 240, MAX_STORY_SECONDS)) say("a four-minute story is refused at the story's limit");
  if (!refuseAudio(memo, 330, MAX_STORY_SECONDS)) say("a five-and-a-half-minute story is not refused");
  if (refuseAudio(memo, 300.4, MAX_STORY_SECONDS)) say("a file a phone calls five minutes is refused");
  if (!refuseAudio(memo, 62)) say("the exercise's own limit moved");
  if (audioClock(252) !== "4:12" || audioClock(0) !== "0:00" || audioClock(300) !== "5:00") say("the clock does not read m:ss");
  const empty = audioStoryOf({});
  if (empty.audio || empty.cover || empty.look !== "light" || empty.voices.length || empty.sounds.length) say("an empty story is not empty");
  if (audioProblems(empty).length < 5) say("an empty story has too few problems: " + audioProblems(empty).join(" | "));
  const full = audioStoryOf({
    audio: JSON.stringify({ path: "comm3/a@b/audio-x.m4a", seconds: 252, name: "story.m4a" }),
    cover: JSON.stringify({ path: "comm3/a@b/c.jpg", w: 1000, h: 1000 }),
    headline: "Nobody talks on the 5 a.m. deck", listen: "Thirty swimmers, one coach, and forty minutes before anyone says a word.",
    voices: JSON.stringify([{ id: "a", name: "Sam Okafor", role: "Narrator", knew: true }, { id: "b", name: "Coach Dana Ruiz", role: "Interview at 1:40", knew: true }]),
    sounds: JSON.stringify([{ id: "a", what: "Water, lane 4", kind: "mine", from: "" }, { id: "b", what: "Early Lanes", kind: "music", from: "Free Music Archive, CC BY" }]),
    look: "dark",
    chapters: JSON.stringify([{ id: "a", at: "0:00", name: "The deck" }, { id: "b", at: "1:40", name: "Coach Ruiz" }]),
    sources: "https://example.com/swim-at-dawn",
  });
  if (audioProblems(full).length) say("a complete story has problems: " + audioProblems(full).join(" | "));
  if (audioProgress(full) !== 1 || audioProgress(empty) !== 0) say("progress is not 0 for empty and 1 for full");
  if (full.look !== "dark" || full.voices.length !== 2 || full.sounds[1].kind !== "music") say("a full story does not read back");
  const unmarked = audioStoryOf({ ...full, voices: JSON.stringify([{ id: "a", name: "A swimmer", role: "", knew: null }]), audio: JSON.stringify(full.audio), cover: JSON.stringify(full.cover), sounds: "[]" });
  if (!audioProblems(unmarked).some(p => /knew they were being recorded/.test(p))) say("an unmarked voice is not a problem");
  // Andrew, 2026-11-12: the summary takes 100 words, and chapters are asked for.
  const long = audioStoryOf({ ...unmarked, listen: Array.from({ length: 105 }, () => "word").join(" ") });
  if (!audioProblems(long).some(p => /^Cut 5 words/.test(p))) say("a 105-word summary is not told to cut 5");
  if (!audioProblems(audioStoryOf({ ...unmarked, chapters: "[]" })).some(p => /Add your chapters/.test(p))) say("a story with no chapters is not a problem");
  const late = audioStoryOf({ audio: JSON.stringify(full.audio), chapters: JSON.stringify([{ id: "a", at: "9:00", name: "Late" }, { id: "b", at: "soon", name: "" }]) });
  if (!audioProblems(late).some(p => /after the end/.test(p)) || !audioProblems(late).some(p => /when it starts/.test(p))) say("a chapter past the end, or with no time, is not a problem");
  const over = audioStoryOf({ audio: JSON.stringify({ path: "p", seconds: 400, name: "x" }) });
  if (!audioProblems(over).some(p => /6:40/.test(p) && /5:00/.test(p))) say("an over-long file is not named in m:ss");
  if (audioWords(" a  b\nc ") !== 3) say("words are not counted");
  if (AUDIO_STEPS.length !== 8 || AUDIO_STEPS.some(([k, name, s]) => !k || !name || !s)) say("the steps are not eight, each with a name and a line");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const urls = { "comm3/a@b/audio-x.m4a": "https://x.test/a.m4a", "comm3/a@b/c.jpg": "https://x.test/c.jpg" };
  const page = renderToStaticMarkup(<AudioStoryView story={full} urls={urls} by="Sam Okafor" />);
  if (!/Nobody talks/.test(page) || !/4:12/.test(page) || !/https:\/\/x.test\/a.m4a/.test(page) || !/Coach Dana Ruiz/.test(page) || !/Free Music Archive/.test(page) || !/Coach Ruiz/.test(page) || !/example.com\/swim-at-dawn/.test(page) || full.sources[0].source !== "example.com" || full.sources[0].title !== "swim at dawn") say("the story page is missing a part");
  if (/knew|did not know|not marked/.test(page)) say("a classmate's page shows the knew mark");
  const mine = renderToStaticMarkup(<AudioStoryView story={unmarked} urls={urls} showPrivate by="" />);
  if (!/not marked/.test(mine)) say("the instructor's read does not show the knew mark");
  const bare = renderToStaticMarkup(<AudioStoryView story={empty} urls={{}} />);
  if (!/Your headline goes here/.test(bare)) say("an empty story page has no stand-in headline");
  const { localWorksheet, listedFor, openTo } = await import("../src/engine/localWorksheets.js");
  const w = localWorksheet("audio-story");
  if (!w || !w.review || !w.control) say("audio-story is not a local worksheet with a review and a control page");
  if (w && (!listedFor(w, "comm3") || listedFor(w, "comm118"))) say("audio-story is not COMM 3's, or is COMM 118's");
  if (w && !openTo(w, "comm3", {})) say("audio-story is not open to COMM 3, which Andrew opened on 2026-11-12");
  if (w && !openTo(w, "comm999", {})) say("audio-story is not open to COMM 999");
  if (w && !openTo(w, "comm3", { worksheetsOpen: { "audio-story": true } })) say("the Worksheets page switch does not open audio-story");
  const { progressOf } = await import("../src/engine/worksheetProgress.js");
  const prog = progressOf("audio-story", [{ viewer_id: "a", answers: {} }, { viewer_id: "b", answers: { headline: "x" } }]);
  if (prog.a !== 0 || prog.b !== 0.2) say("the worksheets page's progress does not use the story's measure");
}
cases.push(["Audio story, loading", <AudioStorySheet store={{ load: () => new Promise(() => {}) }} viewer={{ id: "marty@example.com", name: "Marty McFly" }} classId="comm999" />, "Loading"]);
cases.push(["Team topics, loading", <TopicsSheet store={{ load: () => new Promise(() => {}) }} viewer={{ id: "marty@example.com", name: "Marty McFly" }} classId="comm999" />, "Loading"]);

// Takeover, 2026-10-29: the culture game. The engine is pure, so the whole
// season runs here: every bank is complete, every concept a student can
// type lands, every roll is the same twice, no week can leave the coach
// without a choice, and a file round-trips through its packed rows.
{
  const say = (m) => { console.error("  FAIL  takeover: " + m); failedEarly++; };
  const E = await import("../src/engine/takeover/engine.js");
  const G = await import("../src/engine/takeover/game.jsx");
  const { simulate } = await import("../src/engine/takeover/control.jsx");
  const { tally } = await import("../src/engine/takeover/review.jsx");
  const P = await import("../src/engine/takeover/pixel.js");
  const FIELD = /^[a-z]+(:[a-z])?$/;
  E.FIELDS.forEach(f => { if (!FIELD.test(f)) say("the field " + f + " would be refused by the database"); });
  if (new Set(E.FIELDS).size !== E.FIELDS.length) say("two answers share a field name");
  // The banks.
  const chars = E.CHARACTERS.map(c => c.id);
  E.CONCEPTS.forEach(c => {
    if (!E.situationFor(c.id)) say(c.id + " has no situation");
    if (!E.POLLS[c.id] || E.POLLS[c.id].length !== 2) say(c.id + " has no poll");
    if (!E.CLASS_WONDERS[c.id]) say(c.id + " has no class wonder");
    if (E.matchConcept(c.name) !== c.id) say("the chapter title " + JSON.stringify(c.name) + " does not land on " + c.id);
  });
  if (!E.situationOf("opener") || !E.situationOf("finale") || !E.situationOf("press")) say("no opener, press or finale");
  if (new Set(E.SITUATIONS.map(s => s.id)).size !== E.SITUATIONS.length) say("a situation id repeats");
  E.SITUATIONS.forEach(s => {
    if (s.who && !E.characterOf(s.who)) say(s.id + " lands on nobody");
    if (s.options.length < 3 || s.options.length > 4) say(s.id + " has " + s.options.length + " options");
    if (!s.options.some(o => o.cost === 0)) say(s.id + " has no free option");
    if (new Set(s.options.map(o => o.id)).size !== s.options.length) say(s.id + " has two options with one id");
    if (!s.research) say(s.id + " has no research note");
    s.options.forEach(o => {
      if (!E.TAGS[o.tag]) say(s.id + "." + o.id + " has no kind");
      if (o.cost < 0 || o.cost > 5 || !Number.isInteger(o.cost)) say(s.id + "." + o.id + " costs " + o.cost);
      [...o.likes, ...o.dislikes].forEach(id => { if (!chars.includes(id)) say(s.id + "." + o.id + " names " + id); });
      if (o.likes.some(id => o.dislikes.includes(id))) say(s.id + "." + o.id + " is liked and disliked by one player");
      if (!o.note) say(s.id + "." + o.id + " has no note");
    });
  });
  E.CHARACTERS.forEach(c => Object.keys(E.TAGS).forEach(t => ["up", "flat", "down"].forEach(m => { if (!E.LINES[c.id]?.[t]?.[m]) say(c.id + " has no " + m + " line for " + t); })));
  // What students actually typed on the topics sheet.
  const typed = { "Motivation": "motivation", "Goal Setting": "goals", "Team Chemistry": "cohesion", "Team Coordination": "coordination", "Teamwork and coaching: positive feedback ": "teamwork", "Coaching and complexity": "complexity", "Social Support": "support", "Clarity of Roles": "roles", "Time and time-outs": "time", "Lessons from sports teams for other teams": "lessons", "": null, "Something else entirely": null };
  Object.entries(typed).forEach(([t, id]) => { if (E.matchConcept(t) !== id) say(JSON.stringify(t) + " landed on " + E.matchConcept(t) + ", not " + id); });
  const five = E.conceptsFor({ "topic:a": "Power", "topic:b": "Power", "topic:c": "Nope" });
  if (five.length !== 5 || five[0].id !== "power" || five[0].slot !== "a" || new Set(five.map(c => c.id)).size !== 5 || five[1].slot !== "") say("a short sheet does not fill to five different concepts: " + JSON.stringify(five));
  if (E.conceptsFor({}).map(c => c.id).join() !== E.CLASS_TOP.slice(0, 5).join()) say("no sheet does not give the class's five");
  // The deal.
  const small = E.deal("Marty McFly", ["Jan Itor", "Pepe LeFritz"]);
  if (new Set(Object.values(small.cast)).size !== 5 || small.bench.length) say("a squad of two does not fill to five different players");
  const big = E.deal("Ann Example", Array.from({ length: 22 }, (_, i) => "Player " + i));
  if (new Set(Object.values(big.cast)).size !== 5 || big.bench.length !== 17) say("a squad of 22 does not deal five and bench 17");
  if (JSON.stringify(E.deal("Ann Example", big.bench.concat(Object.values(big.cast)).sort()).cast) !== JSON.stringify(E.deal("Ann Example", Object.values(big.cast).concat(big.bench).sort()).cast)) say("the deal depends on the order the names come in");
  if (!E.parseCast(E.packCast(big.cast)) || E.parseCast(E.packCast(big.cast)).star !== big.cast.star) say("the cast does not round-trip");
  if (E.parseCast("star=x")) say("a cast missing parts reads as a cast");
  if (E.teamChoicesFor("Ann Example").length !== 3 || new Set(E.teamChoicesFor("Ann Example")).size !== 3) say("the team choices are not three different names");
  if (E.signFor("Ann Example", "a", "Kansas Marlins").includes("{")) say("a sign keeps its blank");
  // The season, for a few names, every option position and a mix.
  const names = ["Ann Example", "Marty McFly", "Neel Namburar", "Grayson Dangleis", "Zoë Ω"];
  const topicsA = { "topic:a": "Goal setting", "wonder:a": "I wonder A", "opinion:a": "I think A", "topic:b": "Failure", "wonder:b": "I wonder B", "topic:c": "Cohesion", "topic:d": "Culture", "topic:e": "Power", "opinion:e": "I think E" };
  const allIds = Array.from(new Set(E.SITUATIONS.flatMap(s => s.options.map(o => o.id))));
  for (const name of names) {
    const s0 = E.startState(name);
    if (s0.culture < 35 || s0.culture > 65 || s0.skills < 35 || s0.skills > 65 || s0.capital !== 5) say(name + " does not start where the rule says: " + JSON.stringify(s0));
    const concepts = E.conceptsFor(topicsA);
    const plan = E.planSeason({ name, concepts, topicsAnswers: topicsA });
    if (plan.length !== 7 || plan[0].situation !== "opener" || plan[0].concept !== "goals" || plan[0].prompt.text !== "I wonder A" || plan[1].situation !== "failure" || plan[2].situation !== "press" || plan[2].prompt.kind !== "press" || plan[3].prompt.text !== E.CLASS_WONDERS.cohesion || plan[5].concept !== "power") say(name + ": the plan does not follow the sheet: " + plan.map(w => w.situation).join(","));
    if (!plan[6].last || plan[6].situation !== "finale" || plan[6].prompt.kind !== "final" || !plan[6].multi || !plan[2].multi || plan[1].multi) say(name + ": the final is not the finale, or multi starts on the wrong week");
    if (plan.some(w => !w.label)) say(name + ": a week has no label");
    if (JSON.stringify(E.planSeason({ name, concepts, topicsAnswers: topicsA })) !== JSON.stringify(plan)) say(name + ": two plans differ");
    const opps = E.LETTERS.map(w => E.opponentFor(name, w, "Kansas Marlins"));
    if (new Set(opps).size !== 7 || opps.includes("Kansas Marlins")) say(name + " does not get seven different opponents: " + opps.join(", "));
    const polls = plan.filter(w => w.poll).map(w => w.poll.join("/"));
    if (new Set(polls).size !== polls.length) say(name + " is asked the same poll twice");
    const cast = E.deal(name, big.bench).cast;
    for (const sport of E.SPORTS) {
      for (const pattern of [0, 1, 2, 3, "mix", "dear", "all"]) {
        const choices = E.LETTERS.map((w, i) => {
          const sit = E.situationOf(plan[i].situation);
          if (pattern === "all") return plan[i].multi ? "all" : sit.options[0].id;
          if (pattern === "dear") return [...sit.options].sort((a, b) => b.cost - a.cost)[0].id;
          if (pattern === "mix") return sit.options[(E.hash(name + w) + i) % sit.options.length].id;
          return (sit.options[pattern] || sit.options[0]).id;
        });
        const sim = simulate({ name, concepts, topicsAnswers: topicsA, choices, cast, sport, team: "Kansas Marlins", bench: "Player 9" });
        let state = E.startState(name);
        const answers = { [E.F.sport]: sport.id, [E.F.team]: "Kansas Marlins", [E.F.define]: "How we treat each other.", [E.F.concepts]: G.packConcepts(concepts), [E.F.cast]: E.packCast(cast) };
        sim.weeks.forEach(({ week, sit, result, lines }, i) => {
          if (!sit.options.some(o => E.costOf(o, week.week) <= state.capital)) say(name + " week " + (i + 1) + ": nothing affordable at " + state.capital);
          if (result.capital < 0 || result.culture < 0 || result.culture > 100 || result.skills < 0 || result.skills > 100 || result.success < 0 || result.success > 100 || [result.dCulture, result.dSkills, result.back].some(Number.isNaN)) say(name + " week " + (i + 1) + ": " + JSON.stringify(result));
          if (result.back < 0 || result.back > 5 || (result.back * 2) % 1) say(name + " week " + (i + 1) + ": " + result.back + " coins back");
          if (lines.length !== 2 + E.CHARACTERS.length + 2 || lines.some(l => !l.text || /\{/.test(l.text))) say(name + " week " + (i + 1) + ": the chat is short or has a blank: " + lines.map(l => l.text).join(" | "));
          const packed = E.packResult(result);
          if (packed.length > 500) say("a packed result is " + packed.length + " characters");
          const back = E.unpackResult(packed);
          if (JSON.stringify(back) !== JSON.stringify(result)) say("a result does not round-trip: " + packed);
          const again = E.resolve({ name, week: week.week, state, situationId: sit.id, optionIds: result.options });
          if (pattern === "all" && plan[i].multi && result.options.length < 2 && sit.options.filter(o => o.cost <= state.capital).length >= 2) say(name + " week " + (i + 1) + ": everything affordable came out as one option");
          if (JSON.stringify(again) !== JSON.stringify(result)) say(name + " week " + (i + 1) + ": the same week resolved twice differently");
          answers[E.F.result(week.week)] = packed;
          answers[E.F.reflect(week.week)] = "Because."; answers[E.F.prompt(week.week)] = "wonder|" + week.prompt.text;
          if (week.poll) answers[E.F.poll(week.week)] = week.poll[0];
          state = E.after(result);
        });
        const replayed = E.replay(answers, name);
        if (replayed.results.length !== 7 || JSON.stringify(replayed.state) !== JSON.stringify(sim.state) || replayed.week !== null) say(name + ": the replay from the file does not land where the season did");
        [0, 1, 2, 3].forEach(i => { answers[E.F.final(i)] = "x"; });
        if (G.missingOf(answers).length) say(name + ": a full file still misses " + G.missingOf(answers).join(", "));
        const t = tally([{ answers, student: { name } }]);
        if (t.seasons !== 1 || Object.values(t.kinds).reduce((a, b) => a + b, 0) < 7) say("the tally does not count every choice");
      }
    }
  }
  if (allIds.length < 10) say("too few option ids: " + allIds.length);
  if (E.unpackResult("not json") || E.unpackResult('{"w":"a"}')) say("a bad result row reads as a result");
  if (E.replay({ "result:a": "junk" }, "Ann").results.length) say("a junk week replays");
  if (!G.missingOf({}).includes("a sport") || !G.missingOf({}).includes("week 1")) say("an empty file is not missing a sport and week 1");
  // The definition of culture: four, one right, dealt in an order the name sets. Andrew, 2026-10-29.
  if (E.CULTURE_DEFS.length !== 4 || E.CULTURE_DEFS.filter(d => d.right).length !== 1) say("the definitions of culture are not four with one right");
  if (!E.CULTURE_DEFS.find(d => d.right).text.includes(E.CULTURE_DEF)) say("the right definition is not Andrew's");
  const dealt = E.defineChoicesFor("Ann Example");
  if (dealt.length !== 4 || new Set(dealt.map(d => d.id)).size !== 4 || JSON.stringify(dealt) !== JSON.stringify(E.defineChoicesFor("Ann Example"))) say("the definitions are not dealt whole, or not the same twice");
  if (!E.defineOf("right")?.right || E.defineOf("mood")?.right || E.defineOf("nope")) say("defineOf is off");
  if (!G.missingOf({}).includes("the definition of culture") || G.missingOf({ define: "mood" }).includes("the definition of culture")) say("the definition is not required, or a wrong pick does not count as a pick");
  // The readings before the season: one list a student, from the class's row.
  const readRow = { titles: { ch4: { title: "Chapter 4" }, kerr: { title: "Kerr", url: "https://x" } }, students: { "ann@x": ["ch4", "kerr", "gone"] } };
  if (E.readingsRow("comm118-f26-v1") !== "comm118-f26-v1-readings" || E.readingsRow("") !== "") say("the readings row is misnamed");
  const reads = E.readingsFor(readRow, " Ann@X ");
  if (reads.length !== 2 || reads[0].title !== "Chapter 4" || reads[1].url !== "https://x") say("readingsFor does not read a student's list: " + JSON.stringify(reads));
  if (E.readingsFor(readRow, "ben@x").length || E.readingsFor(null, "ann@x").length || E.readingsFor("junk", "ann@x").length) say("readingsFor invents a list");
  cases.push(["Takeover, the readings", <div className="tk"><G.ReadingList readings={reads} /></div>, "Chapter 4"]);
  if (Math.abs(E.winChance(50, 50) - 0.5) > 0.001 || Math.abs(E.winChance(0, 0) - 0.05) > 0.001 || Math.abs(E.winChance(100, 100) - 0.95) > 0.001) say("the win chance is off: " + E.winChance(50, 50) + ", " + E.winChance(100, 100));
  if (E.gradeOf(80) !== "A" || E.gradeOf(34) !== "F") say("the grades are off");
  if (E.coins(3.5) !== "●●●◐" || E.coins(0) !== "") say("coins draw wrong: " + E.coins(3.5));
  // Pixels, without a window.
  const g = P.spriteFromName("Ann Example");
  if (g.length !== 16 || g.some(r => r.length !== 16) || g.flat().some(v => v < 0 || v >= P.PALETTE.length)) say("a drawn player is not a 16 by 16 of palette indexes");
  const u = P.uniform(g, 3, 8);
  if (u[10][7] !== P.C.white || u === g) say("the uniform does not mark a number on a copy");
  // The pages.
  const { localWorksheet, listedFor, openTo } = await import("../src/engine/localWorksheets.js");
  const tk = localWorksheet(E.TAKEOVER_KEY);
  if (!tk || !tk.review || !tk.control) say(E.TAKEOVER_KEY + " is not a local worksheet with a review and a control page");
  let twoEarly = null;
  try { twoEarly = E.resolve({ name: "Ann Example", week: "a", state: E.startState("Ann Example"), situationId: "opener", optionIds: ["same", "dinner"] }); } catch { twoEarly = null; }
  if (twoEarly) say("week 1 took two choices");
  const two = E.resolve({ name: "Ann Example", week: "c", state: E.startState("Ann Example"), situationId: "press", optionIds: ["honest", "own"] });
  if (two.cost !== 3 || two.options.length !== 2 || two.tag !== "care" || JSON.stringify(E.unpackResult(E.packResult(two))) !== JSON.stringify(two)) say("two choices in week 3 do not add up or round-trip: " + E.packResult(two));
  // Extras: once a season, from week 3, never alone, never in week 1.
  if (new Set(E.EXTRAS.map(o => o.id)).size !== E.EXTRAS.length || E.EXTRAS.some(o => !o.id.startsWith("x-") || !E.TAGS[o.tag] || o.cost < 1 || o.cost > 5)) say("the extras bank is off");
  if (E.SITUATIONS.some(sit => sit.options.some(o => E.extraOf(o.id)))) say("a week's option shares an id with an extra");
  const withExtra = E.resolve({ name: "Ann Example", week: "c", state: E.startState("Ann Example"), situationId: "press", optionIds: ["nocomment", "x-gym"] });
  if (withExtra.cost !== 1 || E.boughtOf([withExtra]).join() !== "x-gym") say("an extra in week 3 does not buy: " + E.packResult(withExtra));
  const refused = (args) => { try { E.resolve(args); return false; } catch { return true; } };
  if (!refused({ name: "Ann Example", week: "a", state: E.startState("Ann Example"), situationId: "opener", optionIds: ["x-gym"] })) say("week 1 took an extra");
  if (!refused({ name: "Ann Example", week: "c", state: E.startState("Ann Example"), situationId: "press", optionIds: ["x-gym"] })) say("a week went by on extras alone");
  if (!refused({ name: "Ann Example", week: "d", state: E.startState("Ann Example"), situationId: "cohesion", optionIds: ["same", "x-gym"], bought: ["x-gym"] })) say("an extra was bought twice");
  // The purse: capped, and dearer from week 4.
  const rich = E.resolve({ name: "Ann Example", week: "c", state: { ...E.startState("Ann Example"), capital: 8 }, situationId: "press", optionIds: ["nocomment"] });
  if (rich.capital > E.CAP) say("the purse went over the cap: " + rich.capital);
  if (E.costOf(E.optionOf(E.situationOf("cohesion"), "dinner"), "d") !== 2 || E.costOf(E.optionOf(E.situationOf("cohesion"), "dinner"), "b") !== 1 || E.costOf(E.optionOf(E.situationOf("cohesion"), "same"), "d") !== 0 || E.costOf(E.extraOf("x-gym"), "d") !== 1) say("the markup is off");
  // Success follows the numbers: a run of wins at 60/60 climbs, a run of losses at 40/40 falls, and neither runs away.
  let su = 50; for (let i = 0; i < 7; i++) su = E.successAfter(su, 60, 60, true);
  let sd = 50; for (let i = 0; i < 7; i++) sd = E.successAfter(sd, 40, 40, false);
  if (su <= 60 || su > 80 || sd >= 40 || sd < 20) say("success does not follow the numbers: " + su + " after wins, " + sd + " after losses");
  if (tk && (!listedFor(tk, "comm118") || listedFor(tk, "comm3"))) say("takeover is not COMM 118's, or is COMM 3's");
  if (tk && (!openTo(tk, "comm999", {}) || !openTo(tk, "comm118", {}))) say("takeover is not open to COMM 999 and COMM 118");
  cases.push(["Takeover, loading", <G.TakeoverGame store={{ load: () => new Promise(() => {}) }} viewer={{ id: "marty@example.com", name: "Marty McFly" }} classId="comm999" topicsStore={{ load: async () => ({ answers: {} }) }} />, "Loading"]);
  const { default: TakeoverReview } = await import("../src/engine/takeover/review.jsx");
  const { default: TakeoverControl } = await import("../src/engine/takeover/control.jsx");
  const rosterTk = [{ name: "Ann Example", email: "ann@x" }, { name: "Ben Example", email: "ben@x" }];
  cases.push(["Takeover, review loading", <TakeoverReview config={{ id: "comm999", path: "/comm999" }} worksheetKey={E.TAKEOVER_KEY} roster={rosterTk} />, "Loading the sheets"]);
  cases.push(["Takeover, control page", <TakeoverControl config={{ id: "comm999", path: "/comm999" }} worksheetKey={E.TAKEOVER_KEY} roster={rosterTk} />, "Bring {bench} on the trip"]);
  const full = { [E.F.sport]: "volleyball", [E.F.team]: "Kansas Marlins", [E.F.concepts]: G.packConcepts(E.conceptsFor(topicsA)), [E.F.cast]: E.packCast(big.cast) };
  const one = E.resolve({ name: "Ann Example", week: "a", state: E.startState("Ann Example"), situationId: "opener", optionIds: ["dinner"] });
  full[E.F.result("a")] = E.packResult(one); full[E.F.reflect("a")] = "Because."; full[E.F.prompt("a")] = "wonder|I wonder A";
  cases.push(["Takeover, leaderboard loading", <div className="tk"><G.Leaderboard classId="comm999" storageKey="comm999-x" me="Ann Example" copy={{ say: (k) => E.DEFAULT_COPY[k] }} fetcher={() => new Promise(() => {})} /></div>, "Loading the leaderboard"]);
  cases.push(["Takeover, a season read back", <div className="tk"><G.SeasonLog answers={full} name="Ann Example" classmates={big.bench} copy={{ say: (k) => E.DEFAULT_COPY[k] }} /></div>, "Week 1"]);
}

// The visual story portal, 2026-10-23: three parts, today's from the stage;
// the comments come out on their own on Tuesday; four topics are required
// and a fifth only once it is started; the reviews page's numbers.
{
  const say = (m) => { console.error("  FAIL  visual story portal: " + m); failedEarly++; };
  if (PORTAL_PARTS.map(p => p.id).join(",") !== "submit,read,comments") say("the parts are not submit, read, comments");
  if (partOf("") !== "submit" || partOf("building") !== "submit" || partOf("reading") !== "read" || partOf("closed") !== "comments" || partOf("released") !== "comments") say("a stage does not land on its part");
  const row = { stage: "building", opens_at: "2026-10-26T07:05:00.000Z" };
  const sun = Date.parse("2026-10-25T20:00:00.000Z"), mon = Date.parse("2026-10-26T20:00:00.000Z"), tue = Date.parse("2026-10-27T20:00:00.000Z");
  if (storyStageAt(row, sun, RELEASES_AT.comm3) !== "building") say("Sunday is not building");
  if (storyStageAt(row, mon, RELEASES_AT.comm3) !== "reading") say("Monday does not open on its own");
  if (storyStageAt(row, tue, RELEASES_AT.comm3) !== "released") say("Tuesday does not release on its own");
  if (storyStageAt({ stage: "closed" }, tue, RELEASES_AT.comm3) !== "released") say("a closed section does not release on Tuesday");
  if (storyStageAt({ stage: "reading" }, tue, null) !== "reading") say("a class with no release time released anyway");
  if (storyStageAt({ stage: "released" }, sun, RELEASES_AT.comm3) !== "released") say("a released section went back");
  const fields = (s) => ({ ["topic:" + s]: "t", ["finding:" + s]: "f", ["opinion:" + s]: "o", ["wonder:" + s]: "w" });
  const four = { ...fields("a"), ...fields("b"), ...fields("c"), ...fields("d") };
  if (topicsMissing(four).length !== 4) say("four full concepts do not leave the fifth's four boxes missing");
  if (topicsMissing({ ...four, ...fields("e") }).length) say("five full concepts still read as missing something");
  const bar = renderToString(<PortalBar config={{ id: "comm3" }} here="comments" />);
  if (!bar.includes("Visual story portal") || !bar.includes("/comm3/stories") || !bar.includes("/comm3/worksheets/visual-story") || !bar.includes("aria-current=\"page\"")) say("the strip does not name the portal and the other parts");
  const feed = {
    people: [{ name: "Ann", email: "ann@x", section: "8:00" }, { name: "Ben", email: "ben@x", section: "8:00" }, { name: "Cy", email: "cy@x", section: "8:00" }],
    stories: [{ id: "s1", email: "ann@x", name: "Ann", section: "8:00", headline: "A" }, { id: "s2", email: "ben@x", name: "Ben", section: "8:00", headline: "B" }, { id: "s3", email: "cy@x", name: "Cy", section: "8:00", headline: "C" }],
    pods: [{ section: "8:00", pod: 1, email: "ann@x" }, { section: "8:00", pod: 1, email: "ben@x" }],
    comments: [{ story: "s2", authorEmail: "ann@x", author: "Ann" }, { story: "s3", authorEmail: "ann@x", author: "Ann" }, { story: "s1", authorEmail: "ann@x", author: "Ann" }, { story: "s1", authorEmail: "cy@x", author: "Cy" }],
  };
  const t = reviewTally(feed, "8:00");
  const ann = t.rows.find(r => r.name === "Ann"), ben = t.rows.find(r => r.name === "Ben");
  if (!ann || ann.requiredDone !== 1 || ann.requiredNeed !== 1 || ann.othersDone !== 1 || ann.total !== 2 || !ann.own || ann.complete) say("Ann's numbers are wrong: " + JSON.stringify(ann));
  if (!ben || ben.total !== 0 || ben.complete) say("Ben's numbers are wrong");
  if (t.perStory.find(s => s.id === "s1").reviews !== 1) say("Ann's own comment counted as a review of her story");
  if (t.commentCount !== 3) say("comments by others are " + t.commentCount);
}
// The audio story review: the window, who reviews what, the picked section.
{
  const at = (iso) => Date.parse(iso);
  // Pacific standard time is UTC-8. Monday 7:29 AM is still building; Monday
  // 7:30 AM is open; Friday 11:58 PM is open; Friday 11:59 PM is closed;
  // Saturday 12:05 AM the comments are out.
  if (audioWindowStage("comm3", at("2026-11-16T15:29:59Z")) !== "building") say("audio review: open before Monday morning");
  if (audioWindowStage("comm3", at("2026-11-16T15:30:00Z")) !== "reading") say("audio review: not open Monday at 7:30 AM");
  if (audioWindowStage("comm3", at("2026-11-21T07:58:30Z")) !== "reading") say("audio review: closed before Friday 11:59 PM");
  if (audioWindowStage("comm3", at("2026-11-21T07:59:00Z")) !== "closed") say("audio review: still open Friday at 11:59 PM");
  if (audioWindowStage("comm3", at("2026-11-21T08:05:00Z")) !== "released") say("audio review: comments not out Saturday 12:05 AM");
  if (audioWindowStage("comm999", at("2026-11-18T08:00:00Z")) !== "building") say("audio review: a class with no window is open");

  // 25 on a roster, 20 with a story in: everyone gets three, none their own,
  // none twice, and every story is assigned at least three times and evenly.
  const people = Array.from({ length: 25 }, (_, i) => "p" + i + "@x");
  const owners = people.slice(0, 20);
  const a = audioAssignAll(people, owners);
  const times = new Map(owners.map(o => [o, 0]));
  people.forEach(p => {
    const mine = a[p] || [];
    if (mine.length !== AUDIO_NEED) say("audio review: " + p + " was assigned " + mine.length);
    if (mine.includes(p)) say("audio review: " + p + " was assigned their own story");
    if (new Set(mine).size !== mine.length) say("audio review: " + p + " was assigned a story twice");
    mine.forEach(o => { if (!times.has(o)) say("audio review: assigned a story that is not in"); else times.set(o, times.get(o) + 1); });
  });
  const lo = Math.min(...times.values()), hi = Math.max(...times.values());
  if (lo < AUDIO_NEED || hi - lo > 1) say("audio review: stories assigned unevenly, " + lo + " to " + hi);
  if (JSON.stringify(audioAssignAll(people.slice().reverse(), owners.slice().reverse())) !== JSON.stringify(a)) say("audio review: the assignment depends on the order asked");
  // Two stories in: each owner gets the other's, and nobody gets more than there are.
  const two = audioAssignAll(["a@x", "b@x", "c@x"], ["a@x", "b@x"]);
  if (two["a@x"].join() !== "b@x" || two["b@x"].join() !== "a@x" || two["c@x"].length !== 2) say("audio review: two stories assigned wrong: " + JSON.stringify(two));
  if (Object.keys(audioAssignAll(people, [])).length) say("audio review: assigned with no stories in");
  // A late arrival takes the least-assigned stories, never their own.
  const late = audioAssignOne("p3@x", a, owners);
  if (late.length !== AUDIO_NEED || late.includes("p3@x")) say("audio review: the late reviewer's three are wrong");

  // The best chapter: only named chapters with a time, in order, and the pick reads back.
  const st = { audio: { seconds: 200 }, chapters: [{ id: "bb", at: "1:30", name: "Middle" }, { id: "aa", at: "0:00", name: "Open" }, { id: "cc", at: "", name: "No time" }, { id: "dd", at: "2:00", name: " " }] };
  if (audioChapters(st).map(c => c.id).join() !== "aa,bb") say("audio review: the chapters to pick from are wrong");
  if (chapterOf(chapterWord("bb")) !== "bb" || chapterOf("clip:1-20") || chapterOf("")) say("audio review: the chapter does not read back");
  const sp = chapterSpan(st, "aa"), last = chapterSpan(st, "bb");
  if (!sp || sp.from !== 0 || sp.to !== 90 || sp.name !== "Open" || last.to !== 200 || chapterSpan(st, "cc")) say("audio review: a chapter's start and end are wrong");

  // What was heard: seconds to ranges, the union across visits, nothing past the end.
  if (JSON.stringify(audioRanges([3, 1, 2, 2, 9, 10])) !== "[[1,3],[9,10]]") say("audio review: seconds do not fold into ranges");
  const u = audioJoin([[0, 9], [40, 49]], [[5, 14], [45, 300]], 60);
  if (JSON.stringify(u) !== "[[0,14],[40,59]]" || heardSeconds(u) !== 35) say("audio review: the union of what was heard is wrong: " + JSON.stringify(u));
  if (heardSeconds(audioJoin([[0, 9]], [[0, 9]], 60)) !== 10) say("audio review: the same ten seconds twice counted twice");
  if (audioJoin(null, [[5, 2], ["a", 3], [-1, 4]], 60).length) say("audio review: a bad range was kept");

  const feed = {
    people: [{ name: "Ann", email: "ann@x", section: "8:00" }, { name: "Ben", email: "ben@x", section: "8:00" }, { name: "Cy", email: "cy@x", section: "8:00" }, { name: "Dee", email: "dee@x", section: "10:30" }],
    stories: [{ id: "s1", email: "ann@x", name: "Ann", section: "8:00", submitted_at: "x", headline: "One" }, { id: "s2", email: "ben@x", name: "Ben", section: "8:00", submitted_at: "x", headline: "Two" }, { id: "s3", email: "cy@x", name: "Cy", section: "8:00", submitted_at: null, headline: "Three" }],
    assign: { "ann@x": ["ben@x"], "ben@x": ["ann@x"], "cy@x": ["ann@x", "ben@x"] },
    comments: [{ story: "s2", authorEmail: "ann@x", author: "Ann" }, { story: "s1", authorEmail: "cy@x", author: "Cy" }, { story: "s1", authorEmail: "ann@x", author: "Ann" }],
    listens: [{ story: "s2", reviewer: "ann@x", heard: 95, length: 100 }, { story: "s1", reviewer: "cy@x", heard: 20, length: 100 }],
  };
  const t = audioTally(feed, "8:00");
  if (t.rows.find(r => r.name === "Ann").heardFull !== 1 || t.rows.find(r => r.name === "Ann").unheard !== 0) say("audio review: Ann heard a story in full and the numbers do not say so");
  if (t.rows.find(r => r.name === "Cy").heardFull !== 0 || t.rows.find(r => r.name === "Cy").unheard !== 1) say("audio review: Cy commented having heard a fifth and the numbers do not say so");
  const ann = t.rows.find(r => r.name === "Ann"), cy = t.rows.find(r => r.name === "Cy");
  if (!ann || ann.requiredDone !== 1 || ann.requiredNeed !== 1 || ann.total !== 1 || ann.complete) say("audio review: Ann's numbers are wrong: " + JSON.stringify(ann));
  if (!cy || cy.requiredDone !== 1 || cy.requiredNeed !== 2 || cy.submitted) say("audio review: Cy's numbers are wrong: " + JSON.stringify(cy));
  if (t.perStory.length !== 2 || t.perStory.find(s => s.id === "s1").reviews !== 1 || t.commentCount !== 2) say("audio review: the story counts are wrong");
  if (t.perStory.find(s => s.id === "s1").assigned.join() !== "Ben,Cy") say("audio review: who a story was assigned to is wrong");

  const cfg = { id: "comm3" };
  if (audioDoorWords(cfg, { stage: "building" }) || audioDoorWords(cfg, null)) say("audio review: a door before the window opens");
  const d = audioDoorWords(cfg, { stage: "reading", required: 3, requiredDone: 1, total: 2 });
  if (!d || d.tint !== "due" || !d.line.includes("2 of 5") || !d.line.includes("3 to go")) say("audio review: the door's count is wrong: " + JSON.stringify(d));
  if (audioDoorWords(cfg, { stage: "reading", required: 3, requiredDone: 3, total: 6 }).tint !== "done") say("audio review: six reviews do not read as done");
  if (audioDoorWords(cfg, { stage: "reading", required: 3, requiredDone: 2, total: 5 }).tint !== "due") say("audio review: five with a red story left reads as done");
  if (audioDoorWords(cfg, { stage: "released", mine: "abc" }).href !== "/comm3/audio-stories?s=abc") say("audio review: the released door does not open the student's story");
}
// Final project preferences: COMM 3's sheet asks for the definition and three explanations an idea.
{
  const FP = await import("../src/engine/finalproject/model.js");
  const say = (m) => { console.error("  FAIL  final prefs: " + m); failedEarly++; };
  const full118 = { work: "solo2", strengths: "Audio" };
  FP.SLOTS.forEach(s => { full118["topic:" + s] = "t"; full118["ask:" + s] = "q"; FP.SPORT_PARTS.forEach(part => { full118[part + ":" + s] = "x"; }); full118["site:" + s] = "s"; full118["like:" + s] = "l"; full118["build:" + s] = "b"; });
  if (FP.missingOf(full118, "comm118").length) say("a full COMM 118 sheet still needs " + FP.missingOf(full118, "comm118"));
  const bare118 = { ...full118 }; FP.SLOTS.forEach(s => FP.SPORT_PARTS.forEach(part => { delete bare118[part + ":" + s]; }));
  if (!["worth:a", "audience:b", "concepts:c"].every(f => FP.missingOf(bare118, "comm118").includes(f))) say("COMM 118 does not ask why a topic is worthwhile, what the audience gets, and the two concepts");
  if (FP.readAnswers(full118).topics[0].concepts !== "x") say("the review does not read a topic's concepts");
  const liked118 = { ...full118, liked: "Female coaches in the NBA\nNIL and the balance of power" };
  if (FP.missingOf(liked118, "comm118").length || FP.missingOf(full118, "comm118").includes("liked") || FP.requiredCount(liked118, "comm118") !== FP.requiredCount(full118, "comm118")) say("liking an example topic changes what a sheet needs");
  if (FP.readAnswers(liked118).liked.join("|") !== "Female coaches in the NBA|NIL and the balance of power" || FP.readAnswers(full118).liked.length || !FP.FIELDS.includes("liked")) say("the liked example topics are not read back");
  if (FP.interestsOf({ finalInterests: { "Ada Lovelace": ["One", " ", "Two"] } }, "Ada Lovelace").join() !== "One,Two" || FP.interestsOf({}, "Ada Lovelace").length || FP.interestsOf({ finalInterests: { "Ada Lovelace": ["One"] } }, "Someone Else").length) say("a student's interest list is not their own approved topics");
  if (FP.EXAMPLES_118.length !== 5 || FP.EXAMPLES_118.some(g => !g.area || g.topics.length < 2 || g.topics.some(t => t.by))) say("COMM 118's example topics are not five areas with topics in each and no student named");
  const need3 = FP.missingOf(full118, "comm3");
  if (!["define", "source", "why:a", "angle:b", "justice:c"].every(f => need3.includes(f)) || need3.includes("ask:a")) say("COMM 3 does not ask for the definition and the three explanations: " + need3);
  const full3 = { ...full118, define: "d", source: "s" };
  // worksheet_answers refuses a field outside this shape, and a refused field can never be saved or handed in.
  for (const c of ["comm3", "comm118"]) { const off = [...FP.FIELDS, ...FP.neededFor(c), "top"].filter(f => !FP.FIELD_SHAPE.test(f)); if (off.length) say("the table refuses these " + c + " final project fields: " + off); }
  if (FP.readAnswers(full3).defineSource !== "s") say("the review does not read the definition's source");
  const { moveDraft } = await import("../src/engine/finalproject/sheet.jsx");
  { const box = { v: JSON.stringify({ defineSource: "Frey", work: "solo" }) }; const st = { getItem: () => box.v, setItem: (k, v) => { box.v = v; }, removeItem: () => { box.v = null; } }; moveDraft(st, "k", "defineSource", "source"); const d = JSON.parse(box.v); if (d.source !== "Frey" || "defineSource" in d || d.work !== "solo") say("a source typed under the old field name is not carried to the new one"); }
  FP.SLOTS.forEach(s => FP.IDEA_PARTS.forEach(part => { full3[part + ":" + s] = "x"; }));
  if (FP.missingOf(full3, "comm3").length) say("a full COMM 3 sheet still needs " + FP.missingOf(full3, "comm3"));
  if (FP.requiredCount(full3, "comm3") !== FP.requiredCount(full118, "comm118") + 2 - 3) say("COMM 3's count of answers is wrong");
  const read = FP.readAnswers(full3);
  if (read.define !== "d" || read.topics[0].why !== "x" || read.topics[2].justice !== "x") say("the review does not read the new answers");
}
// Turkey Bowl: the server scores a run from what the player did, so the rules have to hold.
{
  const T = await import("../src/turkeybowl/script.js");
  const say = (m) => { console.error("  FAIL  turkey bowl: " + m); failedEarly++; };
  const every = [...T.DECISIONS, ...T.POPS, ...T.ALTS];   // an alternate stands in for a question on some seeds, so a full log answers both
  T.ALTS.forEach(a => { const base = T.DECISIONS.find(d => d.id === a.slot); if (!base || base.points !== a.points || base.level !== a.level) say(a.id + " does not match the question it stands in for"); });
  const perfect = (seed) => ({ seed, picks: Object.fromEntries(every.map(d => [d.id, d.pick ? ["expert", "legit"] : "best"])), calls: Array.from({ length: T.PLAY_COUNT }, (_, i) => T.lookFor(seed, i).beat) });
  ["aaaaaa", "k3j9x0q2", "zzzzzzzzzzzz"].forEach(seed => {
    const r = T.scoreRun(perfect(seed));
    if (r.score !== T.MAX_SCORE || !r.done || !r.hired || r.level !== 4) say("a perfect run on " + seed + " is " + JSON.stringify(r));
    const pops = T.flowFor(seed).filter(f => f.pop).map(f => f.d);
    if (new Set(pops).size !== T.POPS.length) say("the three pop questions are not all in the run on " + seed);
  });
  every.forEach(d => { if (!d.pick && (d.opts.length !== 4 || d.opts[0].k !== "best" || new Set(d.opts.map(o => o.k)).size !== 4)) say(d.id + " does not have four ranked options"); if (!d.after) say(d.id + " has no line after the answer"); });
  if (every.filter(d => d.opts.some(o => o.k === "over")).map(d => d.id).join() !== "jet,receiver") say("the choices that end a run are not the jet and the receiver");
  const champagne = perfect("aaaaaa"); champagne.picks.jet = "over";
  const c1 = T.scoreRun(champagne);
  if (c1.over !== "jet" || c1.level !== 2 || c1.done) say("champagne on the jet does not end the run in Level 2: " + JSON.stringify(c1));
  const awful = { seed: "aaaaaa", picks: Object.fromEntries(every.map(d => [d.id, d.pick ? ["coercive", "reward"] : d.opts.some(o => o.k === "silly") ? "silly" : "bad"])), calls: Array.from({ length: T.PLAY_COUNT }, () => "run") };   // not every question has a joke
  awful.picks.jet = "bad"; awful.picks.receiver = "bad";
  const a1 = T.scoreRun(awful);
  if (a1.lost !== 1 || a1.level !== 1) say("a terrible run gets past the park: " + JSON.stringify(a1));
  if (T.scoreRun({ seed: "aaaaaa", picks: { breakfast: "best", stars: "nope" }, calls: [] }).score !== T.decisionOf("breakfast").points) say("an answer that is not an option was scored");
  if (T.judge(T.decisionOf("power"), ["coercive", "coercive"]) || T.judge(T.decisionOf("power"), ["expert"])) say("the power question took something other than two different picks");
  if (T.shortName("Sophia Marie Taylor") !== "Sophia T." || T.shortName("Cher") !== "Cher") say("the leaderboard name is not first name and last initial");
}
// The Primary Bold pages (docs/primary-bold), each on a small class: a graded
// challenge, one waiting on a grade, one not open yet and one all quarter.
// What is held: every page renders, the quarter's strip puts what runs all
// quarter last, a grade longer than two letters stays off a block, and the
// stylesheet made from the mockup keeps every rule under .pbold.
{
  const say = (m) => { console.error("  FAIL  Primary Bold pages: " + m); failedEarly++; };
  const S = await import("../src/engine/primarybold/student.jsx");
  const H = await import("../src/engine/primarybold/instructor.jsx");
  const D = await import("../src/engine/primarybold/data.js");
  const { PRIMARY_BOLD_CSS } = await import("../src/engine/primarybold/style.js");
  const N = "Ada Lovelace", M = "Grace Hopper";
  const c = { ...cfg0, id: "smokeclean", path: "/smokeclean", storageKey: "smoke-primarybold", profileTask: null, checkins: [], students: [{ name: N, email: "ada@x" }, { name: M, email: "grace@x" }],
    assignments: [{ id: "g1", title: "Graded piece", due: "Sep 1", weight: 10 }, { id: "g2", title: "Waiting piece", due: "Sep 8", weight: 10 },
      { id: "g3", title: "Closed piece", due: "Dec 1", weight: 30, opens: "never" }, { id: "g4", title: "All quarter piece", due: "Ongoing", weight: 20 }] };
  const sub = (ts) => ({ id: "s" + ts, ts, type: "submission", link: "https://example.com", text: "" });
  const data = { students: c.students, assignments: c.assignments, schedule: [{ id: "w1", topic: "First week", dates: ["Sep 14", "Sep 16"], items: [] }],
    assignmentLog: { g1: { [N]: [sub(1), { id: "gr", ts: 2, type: "grade", board: true, letter: "Completed with Revisions", bucket: "revisions", html: "" }] }, g2: { [N]: [sub(3)], [M]: [sub(4)] } },
    gradeBoard: { g1: { cards: { [N]: { bucket: "revisions" } }, released: { at: 2 } } } };
  const rows = D.rowsFor(c, data, N);
  if (rows.map(r => r.id).join() !== "g1,g2,g3,g4") say("the quarter is not in due order with what runs all quarter last: " + rows.map(r => r.id).join());
  if (rows[0].state !== "done" || rows[0].mark !== "") say("a grade of three words is on a block: " + JSON.stringify([rows[0].state, rows[0].mark]));
  if (rows[1].state !== "in" || rows[2].state !== "off" || rows[3].state !== "on") say("turned in, not open and ongoing are not three states: " + rows.map(r => r.state).join());
  if (D.dueDay(c.assignments[3]) !== "All quarter") say("an ongoing challenge has a weekday for a due date");
  const bad = PRIMARY_BOLD_CSS.split("\n").filter(l => /^[^@\s}][^{]*\{/.test(l) && !/^\.pbold[ .:{,]/.test(l));
  if (bad.length) say("a rule is not under .pbold: " + bad[0].slice(0, 60));
  const noop = () => {};
  const pages = [
    ["Home", <S.Home config={c} data={data} blockOf={() => null} section="" name={N} go={noop} notice="" />, "Graded piece"],
    ["My work", <S.MyWork config={c} data={data} update={noop} name={N} go={noop} id="g1" />, "Completed with Revisions"],
    ["Schedule", <S.Schedule config={c} data={data} blockOf={() => null} name={N} mark={noop} go={noop} />, "First week"],
    ["Class", <S.ClassPg config={c} data={data} update={noop} setPhoto={noop} name={N} go={noop} />, "Grace"],
    ["Questions", <S.Questions config={c} data={data} name={N} />, "Ask"],
    ["Class home", <H.Desk config={c} data={data} go={noop} toHis={noop} />, "Waiting piece"],
    ["Grade Flow", <H.GradeFlow config={c} data={data} update={noop} id="g2" toHis={noop} />, "Release grades"],
    ["Control", <H.Control config={c} data={data} id="g2" toHis={noop} />, "To grade"],
  ];
  pages.forEach(([name, el, must]) => cases.push(["Primary Bold " + name, el, must]));
}
cases.push(["Visual story portal", <VisualStoryPortal config={{ id: "comm3", code: "COMM 3", name: "Digital Storytelling", path: "/comm3", students: [] }} />, "Visual story portal"]);

let failed = failedEarly;
for (const [name, el, must] of cases) {
  try {
    const html = renderToString(el);
    if (must && !html.includes(must)) {
      failed++;
      console.error("  FAIL  " + name + ": rendered, but never reached " + JSON.stringify(must) + " \u2014 it stopped short.");
    }
  } catch (err) {
    failed++;
    console.error("  FAIL  " + name + ": " + err.message);
  }
}

if (failed) {
  console.error("\nsmoke: " + failed + " surface(s) threw on render.");
  process.exit(1);
}
console.log("smoke: " + cases.length + " surfaces rendered clean");
