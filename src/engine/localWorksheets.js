// Worksheets that live in this repo rather than in the worksheets package.
//
// The package (vendor/ishak-worksheets) carries the stakeholder map and the
// pages that read it. Worktopia is built here, on the package's tables, so
// the same addresses work for it: /<class>/worksheets/<key> for a student,
// ?s=<roster id> for the instructor reading one file, and the submits count
// on the assignment that links to it (worksheetSubmits.js reads by key, so
// nothing there needs to know which repo a sheet came from).
//
// A local worksheet is { key, title, mount, open, classes?, review?, read?,
// board?, all?, control? }. review is the instructor's page for the whole
// class at ?review, board the room's screen at ?board (same gate), all a
// page any signed-in student can open at ?all, control the instructor's
// how-it-works page at ?control, and read,
// when a sheet has one, draws one student's file at ?s=<id> in place of the
// read-only mount. mount(root, {
// store, viewer, photo, classmates, readOnly, theme }) draws it and returns
// { destroy }. open: true opens it to every class's students; a list of class
// ids opens it to those classes only (COMM 999, the rig with Pepe and Jan, for
// trying the student path); false keeps it to the instructor. Andrew,
// 2026-10-01: "don't make it student facing yet but i will want to see it in
// the morning."
//
// The instructor can also open a sheet from the Worksheets page, the switch
// beside its address. That writes worksheetsOpen on the class's plan row,
// { [key]: true | false }, and a value there wins over `open`. Andrew,
// 2026-10-04, on 3x5: "a worksheet that I can enable for students."
//
// classes, when given, lists the classes a sheet belongs to; the Worksheets
// page shows it only there.

import { WORKTOPIA_KEY, WORKTOPIA_TITLE, mountWorktopia } from "./worktopia/terminal.js";
import { THREE_BY_FIVE_KEY, THREE_BY_FIVE_TITLE, mountThreeByFive } from "./threebyfive/sheet.js";
import { ThreeByFiveReview, ThreeByFiveRoll } from "./threebyfive/review.jsx";
import { VISUAL_PRE_KEY, VISUAL_PRE_TITLE, mountVisualPre, VISUAL_PRE_2_KEY, VISUAL_PRE_2_TITLE, mountVisualPre2 } from "./visualstory/pre.jsx";
import PreReview from "./visualstory/review.jsx";
import { VISUAL_STORY_KEY, VISUAL_STORY_TITLE, mountVisualStory } from "./visualstory/story.jsx";
import StoryReview from "./visualstory/storyreview.jsx";
import { TEAM_TOPICS_KEY, TEAM_TOPICS_TITLE, mountTeamTopics } from "./teamtopics/sheet.jsx";
import TopicsReview from "./teamtopics/review.jsx";
import { TAKEOVER_KEY, TAKEOVER_TITLE, mountTakeover } from "./takeover/game.jsx";
import TakeoverReview from "./takeover/review.jsx";
import TakeoverControl from "./takeover/control.jsx";
import LockerRoomBoard from "./takeover/board.jsx";
import { AUDIO_IDEAS_KEY, AUDIO_IDEAS_TITLE, mountAudioIdeas } from "./audiostory/ideas.jsx";
import IdeasReview, { IdeasBoard } from "./audiostory/board.jsx";
import AllIdeas from "./audiostory/all.jsx";
import { AUDIO_RESEARCH_KEY, AUDIO_RESEARCH_TITLE, mountAudioResearch } from "./audiostory/research.jsx";
import AudioControl, { ResearchReview } from "./audiostory/control.jsx";
import { AUDIO_STORY_KEY, AUDIO_STORY_TITLE, mountAudioStory } from "./audiostory/story.jsx";
import { AUDIO_PRE_KEY, AUDIO_PRE_TITLE, mountAudioPre } from "./audiostory/pre.jsx";
import { PreReview as AudioPreReview, PreControl as AudioPreControl } from "./audiostory/prepages.jsx";
import { AudioStoryReview, AudioStoryControl } from "./audiostory/storypages.jsx";
import { AudioStoryTA } from "./audiostory/storyta.jsx";
import { AudioStoryAI } from "./audiostory/storyai.jsx";
import { AUDIO_DROP_KEY, AUDIO_DROP_TITLE, mountAudioDrop, DropReview } from "./audiostory/drop.jsx";
import { CULTURE_GUIDE_KEY, CULTURE_GUIDE_TITLE, mountCultureGuide } from "./sitdown2/guide.jsx";
import { CultureReview, CultureControl, CultureRead } from "./sitdown2/control.jsx";
import { FINAL_PREFS_KEY, FINAL_PREFS_TITLE, FINAL_PRE_KEY, FINAL_PRE_TITLE, FINAL_PROJECT_KEY, FINAL_PROJECT_TITLE } from "./finalproject/model.js";
import { mountFinalPrefs, mountSoon } from "./finalproject/sheet.jsx";
import FinalReview from "./finalproject/review.jsx";
import FinalControl from "./finalproject/control.jsx";
import FinalTeams from "./finalproject/teams.jsx";
import { mountExhibit } from "./exhibit/builder.jsx";
import { ExhibitReview, ExhibitControl } from "./exhibit/pages.jsx";

export const LOCAL_WORKSHEETS = [
  // Andrew, 2026-10-01: "let's open it now." Weekly Challenge 2, due Oct 7.
  { key: WORKTOPIA_KEY, title: WORKTOPIA_TITLE, mount: mountWorktopia, open: ["comm999", "comm118"], classes: ["comm118", "comm999"] },
  // Andrew, 2026-10-16: "i need to make 3x5 available for my comm 3 classes."
  // The rolls read big, one page a group, and the class's index. Andrew,
  // 2026-10-21: "a nice page for each submission for each class."
  { key: THREE_BY_FIVE_KEY, title: THREE_BY_FIVE_TITLE, mount: mountThreeByFive, review: ThreeByFiveReview, read: ThreeByFiveRoll, open: ["comm999", "comm3"], classes: ["comm3", "comm999"] },
  // The visual story's topic page, planned 2026-10-13. Tried in COMM 999 with
  // Marty first, then opened to COMM 3 from the Worksheets page. review is the
  // instructor's page at ?review.
  { key: VISUAL_PRE_KEY, title: VISUAL_PRE_TITLE, mount: mountVisualPre, review: PreReview, open: ["comm999"], classes: ["comm3", "comm999"] },
  // A second topic on its own sheet. Andrew, 2026-10-19: "some students want
  // to do a whole second preproduction on a different topic." Open wherever
  // the first is, from the start.
  { key: VISUAL_PRE_2_KEY, title: VISUAL_PRE_2_TITLE, mount: mountVisualPre2, review: PreReview, open: ["comm999", "comm3"], classes: ["comm3", "comm999"] },
  // Five topics from the Ishak chapter, for Wednesday, October 28. Andrew,
  // 2026-10-22: "come to class ready to dicuss five of them with: a finding
  // they thought was interesting, an opnion they have, and a wondrer."
  { key: TEAM_TOPICS_KEY, title: TEAM_TOPICS_TITLE, mount: mountTeamTopics, review: TopicsReview, open: ["comm999", "comm118"], classes: ["comm118", "comm999"] },
  // Weekly Challenge 3, the culture game, built 2026-10-29. Open to COMM 118
  // since 2026-10-30 (Andrew: "locker room is not opening for students fix
  // that immediately"). control is the instructor's page at ?control: how
  // every roll works and what each student gets.
  // board is the room's screen at ?board, the seasons ranked. Andrew,
  // 2026-11-04: "a page i can put on the screen with who 'won' locker room."
  { key: TAKEOVER_KEY, title: TAKEOVER_TITLE, mount: mountTakeover, review: TakeoverReview, board: LockerRoomBoard, control: TakeoverControl, open: ["comm999", "comm118"], classes: ["comm118", "comm999"] },
  // Sit-Down 2's Culture Guide, built 2026-11-06 from the mockup Andrew
  // reshaped that morning. Six concepts, four theirs and two his, a
  // definition and two guidelines each, two questions at the end. review is
  // every guide in meeting order, control is how it all works.
  { key: CULTURE_GUIDE_KEY, title: CULTURE_GUIDE_TITLE, mount: mountCultureGuide, review: CultureReview, control: CultureControl, read: CultureRead, open: ["comm999", "comm118"], classes: ["comm118", "comm999"] },
  // COMM 3's audio story, 2026-10-29. Ideas on Friday, October 30, in class,
  // marked from the review page and shown on the board (?board, no names)
  // for the projector. Research on the okayed idea, due Tuesday, November 3.
  // control is the instructor's page at ?control, how each sheet works.
  { key: AUDIO_IDEAS_KEY, title: AUDIO_IDEAS_TITLE, mount: mountAudioIdeas, review: IdeasReview, board: IdeasBoard, all: AllIdeas, control: AudioControl, open: ["comm999", "comm3"], classes: ["comm3", "comm999"] },
  { key: AUDIO_RESEARCH_KEY, title: AUDIO_RESEARCH_TITLE, mount: mountAudioResearch, review: ResearchReview, control: AudioControl, open: ["comm999", "comm3"], classes: ["comm3", "comm999"] },
  // The audio story pre-production, built 2026-11-06, due Wednesday,
  // November 11. The exercise's story, treatment, includes and sources
  // come across once; three of his seven questions; a five-minute first
  // attempt; a checklist. Andrew: "open this to comm 3 the moment it's built."
  { key: AUDIO_PRE_KEY, title: AUDIO_PRE_TITLE, mount: mountAudioPre, review: AudioPreReview, control: AudioPreControl, open: ["comm999", "comm3"], classes: ["comm3", "comm999"] },
  // The audio file drop box for Wednesday, November 4, in class. Andrew,
  // 2026-11-04: "make me an audio file drop box page for today. Pin it for
  // students." Names off the roster, a headline, one file; ?review lists
  // every file, newest first.
  { key: AUDIO_DROP_KEY, title: AUDIO_DROP_TITLE, mount: mountAudioDrop, review: DropReview, open: ["comm999", "comm3"], classes: ["comm3", "comm999"] },
  // The audio story builder, built 2026-10-29 from the mockup Andrew picked:
  // "build that and put it in now, so i can show it to students." COMM 999
  // only until he opens it; Andrew, 2026-10-30: "don't give them the audio
  // story link yet." The Worksheets page switch opens it to COMM 3.
  // Andrew, 2026-11-12, after reading every student's feedback card: "okay
  // release it to students." Open to COMM 3 from then, with the feedback on
  // their pre-production at the top (the notes file's `released`).
  { key: AUDIO_STORY_KEY, title: AUDIO_STORY_TITLE, mount: mountAudioStory, review: AudioStoryReview, control: AudioStoryControl, ta: AudioStoryTA, ai: AudioStoryAI, open: ["comm999", "comm3"], classes: ["comm3", "comm999"] },
  // The final project, both classes, built 2026-11-13. Step one is the
  // preferences sheet, due Wednesday, November 18: topics, sites, strengths,
  // a work preference and the people they would work with. review is the
  // board of faces where he pairs students and approves topics (add &demo for
  // made-up answers), control is how every rule works. COMM 999 only until
  // he opens the sheet. Steps three and four are closed stubs. all is who is
  // working together, the page every student can open at ?all (2026-11-30).
  { key: FINAL_PREFS_KEY, title: FINAL_PREFS_TITLE, mount: mountFinalPrefs, review: FinalReview, control: FinalControl, all: FinalTeams, open: ["comm999"], classes: ["comm3", "comm118", "comm999"] },
  { key: FINAL_PRE_KEY, title: FINAL_PRE_TITLE, mount: mountSoon(FINAL_PRE_TITLE), open: false, classes: ["comm3", "comm118", "comm999"] },
  // The final project builder, built 2026-11-23 (src/engine/exhibit): an
  // exhibit, a film or the student's own HTML, with the outline as its first
  // step. Andrew: "What day do students first need the builder?" Monday,
  // November 30. COMM 999 only until he opens the sheet. review is every
  // project with Release, control is how every rule works.
  { key: FINAL_PROJECT_KEY, title: FINAL_PROJECT_TITLE, mount: mountExhibit, own: true, review: ExhibitReview, framed: true, progress: true, control: ExhibitControl, open: ["comm999"], classes: ["comm3", "comm118", "comm999"] },
  // The visual story portal itself, planned 2026-10-13. COMM 999 first.
  { key: VISUAL_STORY_KEY, title: VISUAL_STORY_TITLE, mount: mountVisualStory, review: StoryReview, open: ["comm999"], classes: ["comm3", "comm999"] },
];

export const localWorksheet = (key) => LOCAL_WORKSHEETS.find(w => w.key === key) || null;

// The package's sheets carry no class of their own. The stakeholder map is the
// COMM 118 AFL Grand Final sheet. Andrew, 2026-10-04, on COMM 3: "all i see
// are afl and worktopia ... those shouldn't even be in there."
const PACKAGE_CLASSES = { "stakeholder-map": ["comm118", "comm999"] };

/** Whether a worksheet, local or from the package, belongs to a class. */
export const listedFor = (sheet, classId) => { const list = sheet.classes || PACKAGE_CLASSES[sheet.key]; return !list || list.includes(classId); };

/** Whether a local worksheet is open to the students of a class. data is the class, for the switch. */
export const openTo = (local, classId, data, now = Date.now()) => {
  const set = data?.worksheetsOpen?.[local.key];
  if (typeof set === "boolean") return set;
  // A time: the sheet opens on its own then. Andrew, 2026-10-13, on
  // pre-production: "open the assignment starting tonight at 11:59 pm."
  if (typeof set === "string" && !Number.isNaN(Date.parse(set))) return now >= Date.parse(set);
  return local.open === true || (Array.isArray(local.open) && local.open.includes(classId));
};

/** When a sheet set to open at a time opens, or null. */
export const opensAt = (local, data) => {
  const set = data?.worksheetsOpen?.[local.key];
  return typeof set === "string" && !Number.isNaN(Date.parse(set)) ? new Date(set) : null;
};
