import { useState, useEffect } from "react";
import Comm118 from "./Comm118.jsx";
import Comm4 from "./Comm4.jsx";
import Comm2 from "./Comm2.jsx";
import { TriviaPresenter as TriviaPresenter4 } from "./GameSystem4.jsx";
import { TriviaPresenter as TriviaPresenter118 } from "./GameSystem.jsx";
import ClassApp from "./engine/ClassApp.jsx";
import Dashboard from "./engine/Dashboard.jsx";
import ClassroomView from "./engine/ClassroomView.jsx";
import BoardPage from "./engine/BoardPage.jsx";
import GamePage, { RunGamePage } from "./engine/GamePage.jsx";
import GamesPage from "./engine/GamesPage.jsx";
import WorksheetPage from "./engine/WorksheetPage.jsx";
import { GalleryPage, ExhibitPage } from "./engine/exhibit/pages.jsx";
import ControlPage from "./engine/ControlPage.jsx";
import { controlHref } from "./engine/portal/Tools.jsx";
import ReadoutPage from "./engine/ReadoutPage.jsx";
import WorktopiaAnswersPage from "./engine/WorktopiaAnswersPage.jsx";
import SitdownRolesPage from "./engine/SitdownRolesPage.jsx";
import SitdownPage from "./engine/SitdownPage.jsx";
import Sitdown2Page from "./engine/sitdown2/page.jsx";
import AssignPage from "./engine/sitdown2/assign.jsx";
import DecisionsPage from "./engine/DecisionsPage.jsx";
import { TriviaPresenter as EnginePresenter } from "./engine/GameSystem.jsx";
import RepoPage from "./engine/RepoPage.jsx";
import GradesPortal from "./engine/GradesPortal.jsx";
import InboxPage from "./engine/InboxPage.jsx";
import TodayPage from "./engine/TodayPage.jsx";

// An address that moved. The browser goes on to the new one, with no entry
// left behind for the back button to land on.
function Redirect({ to }) {
  useEffect(() => { window.location.replace(to); }, [to]);
  return null;
}
import RepoIdeas from "./engine/RepoIdeas.jsx";
import DigestPage from "./engine/DigestPage.jsx";
import VisualEssayPlan from "./engine/VisualEssayPlan.jsx";
import VisualStoryInstructions from "./engine/visualstory/instructions.jsx";
import VisualStoryPortal from "./engine/visualstory/portal.jsx";
import StoryReviews from "./engine/visualstory/reviews.jsx";
import ClassmatesStories from "./engine/visualstory/reading.jsx";
import ClassmatesAudio from "./engine/audiostory/listening.jsx";
import AudioReviews from "./engine/audiostory/listenreviews.jsx";
import GradeStory from "./engine/gradestory/GradeStory.jsx";
import SampleStory from "./engine/visualstory/sample.jsx";
import GradingIdeas from "./engine/portal/GradingIdeas.jsx";
import CheckinAnswers from "./engine/CheckinAnswers.jsx";
import InstructorBar from "./engine/InstructorBar.jsx";
import PlanPage from "./PlanPage.jsx";
import ProgressPage from "./ProgressPage.jsx";
import FeaturesPage from "./FeaturesPage.jsx";
import WorktopiaPage from "./WorktopiaPage.jsx";
import LockerRoomPage from "./LockerRoomPage.jsx";
import StudentPage from "./engine/StudentPage.jsx";
import RetreatPage from "./RetreatPage.jsx";
import { ENGINE, currentClasses, archivedClasses } from "./config/registry.js";
import InstructorLinks from "./InstructorLinks.jsx";
import InstructorGate from "./InstructorGate.jsx";
import LoginPage from "./LoginPage.jsx";
import { useSession } from "./engine/session.js";

// Classes that run on the shared engine live in config/registry.js, because the
// Dashboard's class picker needs the same list and cannot import this file.

// Classes whose public hub is still the old forked file. Everything else on the
// engine gets its card pages as real URLs: /comm999/assignments is a link you
// can send a student.
// Every class is on the engine. The old forked hubs keep an address at
// /<class>/legacy, because they hold a term of grading and game data.
const LEGACY_HUBS = new Set();

const F = "'Outfit', -apple-system, BlinkMacSystemFont, sans-serif";

const TEXT_PRIMARY = "#111827";
const TEXT_SECONDARY = "#4b5563";
const TEXT_MUTED = "#646b75"; // 4.85:1 at worst, on every background we use. #9ca3af was 2.54:1 and failed AA.
const BORDER = "#f3f4f6";
const BORDER_STRONG = "#e5e7eb";

const TAP_L = 44;
const sectionLabel = { fontSize: 12, fontWeight: 700, color: TEXT_MUTED, textTransform: "uppercase", letterSpacing: "0.12em", fontFamily: F };

// The front page reads the registry, so a class appears by existing rather than
// by being typed out here a second time. Current classes get the page; the rest
// live behind Archives. The teaching links at the bottom are gated to me.
function ClassCard({ c, navigate, dim }) {
  const codeShort = c.code.split(" ")[1];
  return (
    <button onClick={() => navigate(c.path)}
      style={{ background: "#fff", borderRadius: 14, padding: "14px 16px", border: "1px solid " + BORDER_STRONG,
        cursor: "pointer", fontFamily: F, width: "100%", textAlign: "left", opacity: dim ? 0.72 : 1 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ width: 44, height: 44, borderRadius: 11, background: c.accent, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <span style={{ color: "#fff", fontSize: 15, fontWeight: 700, letterSpacing: "-0.02em" }}>{codeShort}</span>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: c.accent, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 2 }}>{c.code}</div>
          <div style={{ fontSize: 17, fontWeight: 500, color: TEXT_PRIMARY, lineHeight: 1.25, letterSpacing: "-0.01em" }}>{c.name}</div>
          <div style={{ fontSize: 13, color: TEXT_SECONDARY, marginTop: 3 }}>{c.desc}</div>
        </div>
        <span style={{ fontSize: 13, fontWeight: 500, padding: "8px 14px", borderRadius: 8,
          border: "1px solid " + BORDER_STRONG, background: "#fff", color: TEXT_PRIMARY, flexShrink: 0 }}>Open</span>
      </div>
    </button>
  );
}

const shell = { minHeight: "100vh", background: "#fafaf9", fontFamily: F };
const column = { maxWidth: 560, margin: "0 auto", padding: "60px 20px 60px" };
const fonts = <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap" />;

const navigate = (path) => {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
};

function LandingPage() {
  const current = currentClasses();
  const archived = archivedClasses();
  const { session, signOut } = useSession();

  return (
    <div style={shell}>
      {fonts}
      <div style={column}>
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{ ...sectionLabel, marginBottom: 10 }}>Santa Clara University</div>
          <div style={{ fontSize: 28, fontWeight: 600, color: TEXT_PRIMARY, letterSpacing: "-0.02em", lineHeight: 1.15 }}>Andrew Ishak</div>
          <div style={{ fontSize: 15, color: TEXT_SECONDARY, marginTop: 4 }}>Department of Communication</div>
        </div>

        <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 10 }}>
          <div style={sectionLabel}>Classes</div>
          {session ? (
            <span style={{ marginLeft: "auto", fontSize: 13, color: TEXT_MUTED }}>
              {session.user.email} · <button onClick={async () => { await signOut(); navigate("/login"); }}
                style={{ background: "none", border: "none", fontFamily: F, fontSize: 13, color: TEXT_SECONDARY, cursor: "pointer", padding: 0, minHeight: 0 }}>sign out</button>
            </span>
          ) : (
            <a href="/login" style={{ marginLeft: "auto", fontSize: 13, fontWeight: 600, color: TEXT_SECONDARY, textDecoration: "none", minHeight: TAP_L, display: "inline-flex", alignItems: "center" }}>Sign in →</a>
          )}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {current.map(c => <ClassCard key={c.id} c={c} navigate={navigate} />)}
          {!current.length ? <div style={{ fontSize: 15, color: TEXT_MUTED }}>No classes running right now.</div> : null}
        </div>

        {archived.length ? (
          <button onClick={() => navigate("/archive")}
            style={{ marginTop: 14, width: "100%", minHeight: TAP_L, background: "none", border: "1px solid " + BORDER_STRONG,
              borderRadius: 14, cursor: "pointer", fontFamily: F, fontSize: 15, fontWeight: 600, color: TEXT_SECONDARY,
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            Archived classes <span style={{ color: TEXT_MUTED, fontWeight: 400 }}>({archived.length})</span> →
          </button>
        ) : null}

        <InstructorLinks />

        <div style={{ textAlign: "center", marginTop: 28, fontSize: 13, color: TEXT_MUTED }}>
          aishak@scu.edu
        </div>
      </div>
    </div>
  );
}

function ArchivePage() {
  const archived = archivedClasses();
  return (
    <div style={shell}>
      {fonts}
      <div style={column}>
        <button onClick={() => navigate("/")}
          style={{ background: "none", border: "none", fontFamily: F, fontSize: 15, fontWeight: 600, color: TEXT_SECONDARY,
            cursor: "pointer", minHeight: TAP_L, padding: 0, marginBottom: 8 }}>← Andrew Ishak</button>
        <div style={{ fontSize: 28, fontWeight: 600, color: TEXT_PRIMARY, letterSpacing: "-0.02em", marginBottom: 4 }}>Archived classes</div>
        <div style={{ fontSize: 15, color: TEXT_SECONDARY, marginBottom: 22 }}>Terms that have finished, and the template every class is built from.</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {archived.map(c => <ClassCard key={c.id} c={c} navigate={navigate} dim />)}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [path, setPath] = useState(window.location.pathname);

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("presenter")) { document.title = "Trivia Presenter"; return; }
    if (path === "/comm118" || path === "/comm118/") document.title = "COMM 118 Hub - Spring 2026";
    else if (path === "/comm4" || path === "/comm4/") document.title = "COMM 4 Hub - Spring 2026";
    else if (path === "/comm2" || path === "/comm2/") document.title = "COMM 2 Hub - Spring 2026";
    else if (path === "/retreat" || path === "/retreat/") document.title = "Retreat";
    else if (path.startsWith("/comm222")) document.title = "COMM 222";
    else document.title = "Ishak Classes";
  }, [path]);

  // Presenter mode: stripped projector view, opened in a separate window.
  // URL: /<class>?presenter=<gameId>&class=comm118|comm4
  const params = new URLSearchParams(window.location.search);
  const presenterGameId = params.get("presenter");
  const presenterClass = params.get("class");
  if (presenterGameId && presenterClass) {
    if (presenterClass === "comm118") return <TriviaPresenter118 gameId={presenterGameId} classKey="comm118" />;
    return <TriviaPresenter4 gameId={presenterGameId} classKey="comm4" />;
  }
  // The engine's presenter. Its own parameter name, because `presenter` still
  // belongs to the frozen forks and the two read different stores under the
  // same class id.
  const engineGameId = params.get("game");
  if (engineGameId && presenterClass && ENGINE[presenterClass]) {
    return <EnginePresenter gameId={engineGameId} classKey={presenterClass} />;
  }

  // The retreat answers on the projector. No bar, because a bar there is a bar on the wall.
  if (path === "/retreat" || path === "/retreat/") {
    return <RetreatPage />;
  }

  if (path === "/login" || path === "/login/") {
    return <LoginPage />;
  }

  if (path === "/plan" || path === "/plan/") {
    return <InstructorBar><PlanPage /></InstructorBar>;
  }

  // The site, shown: screenshots of every surface with placeholder students.
  // Public, because the page exists to be shown to people who are not signed in.
  if (path === "/features" || path === "/features/") {
    return <InstructorBar><FeaturesPage /></InstructorBar>;
  }

  // Worktopia, open to the public: the terminal itself on a memory store,
  // with a ? that explains. Nothing a visitor types is kept.
  if (path === "/worktopia" || path === "/worktopia/") {
    return <InstructorBar><WorktopiaPage /></InstructorBar>;
  }

  // Locker Room, open to the public: a season under a typed name, saved by
  // visitor id through api/locker-room-public. Andrew, 2026-10-29: "give me
  // the link to do a practice version (one that anyone can do)."
  if (path === "/lockerroom" || path === "/lockerroom/") {
    return <InstructorBar><LockerRoomPage /></InstructorBar>;
  }

  // The long view of September 14 and 15: what was built, with its links.
  if (path === "/progress" || path === "/progress/") {
    return <InstructorBar><ProgressPage /></InstructorBar>;
  }

  if (path === "/archive" || path === "/archive/") {
    return <InstructorBar><ArchivePage /></InstructorBar>;
  }

  // The backlog for the repository, behind the same gate as the repository.
  if (path === "/repo/ideas" || path === "/repo/ideas/") {
    return (
      <InstructorGate what="Ideas for the repository">
        <InstructorBar always><RepoIdeas /></InstructorBar>
      </InstructorGate>
    );
  }

  // The morning messages, with a Send under each draft. api/digest.js.
  if (path === "/digest" || path === "/digest/") {
    return (
      <InstructorGate what="Messages">
        <InstructorBar always><DigestPage /></InstructorBar>
      </InstructorGate>
    );
  }

  // The daily check: messages, assignments, bugs and what is coming up, every class.
  if (path === "/today" || path === "/today/") {
    return (
      <InstructorGate what="Today">
        <TodayPage />
      </InstructorGate>
    );
  }

  // The inbox: what students have written that waits on him, every class.
  if (path === "/inbox" || path === "/inbox/") {
    return (
      <InstructorGate what="Inbox">
        <InboxPage />
      </InstructorGate>
    );
  }

  // Grades, one portal: To Grade, Grade Flow, Summary. /grades,
  // /grades/<class>/flow, /grades/<class>/summary. The addresses the three
  // surfaces had before 2026-11-03 go there too.
  if (/^\/grades(\/comm\w+\/(flow|summary))?\/?$/.test(path)) {
    return (
      <InstructorGate what="Grades">
        <GradesPortal />
      </InstructorGate>
    );
  }
  if (path === "/grading" || path === "/grading/") return <Redirect to="/grades" />;
  const oldGrade = path.match(/^\/(comm\w+)\/grades?\/?$/);
  if (oldGrade && ENGINE[oldGrade[1]]) return <Redirect to={"/grades/" + oldGrade[1] + (oldGrade[0].includes("/grades") ? "/summary" : "/flow") + (typeof window !== "undefined" ? window.location.search : "")} />;

  // Everything I have, across every class, behind the same gate as a dashboard.
  if (path === "/repo" || path === "/repo/") {
    return (
      <InstructorGate what="Repository">
        <RepoPage />
      </InstructorGate>
    );
  }

  // The visual story portal, the one place for all three parts: /comm3/visual-story.
  const vsp = path.match(/^\/(comm3|comm999)\/visual-story\/?$/);
  if (vsp && ENGINE[vsp[1]]) return <VisualStoryPortal config={ENGINE[vsp[1]]} />;
  // The visual story's full instructions, for students: /comm3/visual-story/instructions.
  const vsi = path.match(/^\/(comm3|comm999)\/visual-story\/instructions\/?$/);
  if (vsi && ENGINE[vsi[1]]) return <VisualStoryInstructions config={ENGINE[vsi[1]]} />;
  // Who reviewed what, for the instructor: /comm3/reviews.
  const vsw = path.match(/^\/(comm3|comm999)\/reviews\/?$/);
  if (vsw && ENGINE[vsw[1]]) {
    return (
      <InstructorGate what={ENGINE[vsw[1]].code + " story reviews"}>
        <InstructorBar config={ENGINE[vsw[1]]} always><StoryReviews config={ENGINE[vsw[1]]} /></InstructorBar>
      </InstructorGate>
    );
  }
  // A sample story, so students see how a finished one could look: /comm3/visual-story/sample.
  const vsx = path.match(/^\/(comm3|comm999)\/visual-story\/sample\/?$/);
  if (vsx && ENGINE[vsx[1]]) return <SampleStory config={ENGINE[vsx[1]]} />;
  // Classmates' stories, for reading and comments: /comm3/stories.
  const vsr = path.match(/^\/(comm3|comm999)\/stories\/?$/);
  if (vsr && ENGINE[vsr[1]]) return <ClassmatesStories config={ENGINE[vsr[1]]} />;
  // Classmates' audio stories, for listening and comments: /comm3/audio-stories.
  const asr = path.match(/^\/(comm3|comm999)\/audio-stories\/?$/);
  if (asr && ENGINE[asr[1]]) return <ClassmatesAudio config={ENGINE[asr[1]]} />;
  // The class's grades as a visual story, for the projector: /comm3/how-to-do-well.
  const gst = path.match(/^\/(comm3|comm118)\/how-to-do-well\/?$/);
  if (gst && ENGINE[gst[1]]) {
    return <InstructorGate what={ENGINE[gst[1]].code + " grades story"}><InstructorBar config={ENGINE[gst[1]]} always><GradeStory key={gst[1]} config={ENGINE[gst[1]]} /></InstructorBar></InstructorGate>;
  }
  // Who reviewed which audio story, for the instructor: /comm3/audio-reviews.
  const asw = path.match(/^\/(comm3|comm999)\/audio-reviews\/?$/);
  if (asw && ENGINE[asw[1]]) {
    return (
      <InstructorGate what={ENGINE[asw[1]].code + " audio story reviews"}>
        <InstructorBar config={ENGINE[asw[1]]} always><AudioReviews config={ENGINE[asw[1]]} /></InstructorBar>
      </InstructorGate>
    );
  }

  // The COMM 3 visual essay, planned before the portal is built.
  if (path === "/comm3/visualessayplanning" || path === "/comm3/visualessayplanning/") {
    return (
      <InstructorGate what="COMM 3 visual essay planning">
        <InstructorBar always><VisualEssayPlan /></InstructorBar>
      </InstructorGate>
    );
  }

  // Live teaching surfaces: /<class>/dashboard (me), /<class>/today (the room
  // screen), /<class>/grade (the class as cards, sorted into columns).
  //
  // /<class>/ask is gone. Andrew, 2026-09-20: "remove the whole ask feature
  // for now. it's confusing." Asking is the Questions card on the class page,
  // which is an FAQ rather than a room. An old link falls through to the
  // class site, which shows the home grid rather than a dead page.
  // The dashboard may name its day: /<class>/dashboard/oct-7, or
  // /<class>/dashboard/week-3-wed. See daySlug in days.js.
  // A worksheet, one student's copy: /<class>/worksheets/<key>. The sheet is
  // the worksheets package; the page signs it in as the student.
  // And every student's, for the instructor: /<class>/worksheets.
  // The Worksheets page is gone (Andrew, 2026-11-05: "too messy"). Its
  // address goes to the sheet's control page when it names one, else to My
  // work, where every challenge has a Control button.
  // Who is working together on the final project: /<class>/teams, the short
  // address for the preferences sheet's ?all page (finalproject/teams.jsx).
  // Andrew, 2026-11-30: "you have to give me an easy way to access this."
  const teams = path.match(/^\/(comm\w+)\/teams\/?$/);
  if (teams && ENGINE[teams[1]]) return <Redirect to={ENGINE[teams[1]].path + "/worksheets/final-prefs?all"} />;
  const wsAll = path.match(/^\/(comm\w+)\/worksheets\/?$/);
  if (wsAll && ENGINE[wsAll[1]]) {
    const cfg = ENGINE[wsAll[1]];
    const w = new URLSearchParams(window.location.search).get("w") || "";
    return <Redirect to={/^[a-z0-9-]+$/.test(w) ? controlHref(cfg, "sheet-" + w) : cfg.path + "/assignments"} />;
  }
  // A challenge's control page: /<class>/control/<id>. ControlPage.jsx.
  const ctl = path.match(/^\/(comm\w+)\/control\/([A-Za-z0-9_-]+)\/?$/);
  if (ctl && ENGINE[ctl[1]]) {
    return (
      <InstructorGate what={ENGINE[ctl[1]].code + " control"}>
        <ControlPage key={ctl[1] + "/" + ctl[2]} config={ENGINE[ctl[1]]} id={decodeURIComponent(ctl[2])} />
      </InstructorGate>
    );
  }
  // Everyone's Worktopia file, by question: /<class>/worksheets/worktopia/answers.
  // Names for the instructor, nobody's name for a student on the roster; the
  // server decides which (api/worktopia-answers.js).
  const wsAns = path.match(/^\/(comm\w+)\/worksheets\/worktopia\/answers\/?$/);
  if (wsAns && ENGINE[wsAns[1]]) {
    return <WorktopiaAnswersPage key={wsAns[1]} config={ENGINE[wsAns[1]]} />;
  }
  // Sit-Down 1, for the student: /<class>/sitdown. Their table, their time,
  // the prep, where the link goes, and the table's documents once the prep is
  // due. The instructor sees every table and every link on the same address.
  // The prep, what goes in the document, is its own page: /<class>/sitdown/prep.
  // The instructor's sheet, the read of every report, is his own page:
  // /<class>/sitdown/sheet. Andrew, 2026-10-20: "one page for me one page for
  // students."
  // One page per group under the sheet: /<class>/sitdown/sheet/<session key>.
  const sd = path.match(/^\/(comm118|comm999)\/sitdown(?:\/(prep|sheet)(?:\/([a-z]{3}-\d{3,4}))?)?\/?$/);
  if (sd && ENGINE[sd[1]]) {
    return <SitdownPage key={sd[1] + (sd[2] || "") + (sd[3] || "")} config={ENGINE[sd[1]]} page={sd[2] || "home"} group={sd[2] === "sheet" ? sd[3] || "" : ""} />;
  }
  // Sit-Down 2, for the student: /<class>/sitdown2, the slots and the
  // guide. The two concepts Andrew assigns: /<class>/sitdown2/assign, his.
  const sd2 = path.match(/^\/(comm118|comm999)\/sitdown2(?:\/(assign))?\/?$/);
  if (sd2 && ENGINE[sd2[1]]) {
    if (sd2[2] === "assign") return <InstructorGate what={ENGINE[sd2[1]].code + " Sit-Down 2"}><AssignPage key={sd2[1]} config={ENGINE[sd2[1]]} /></InstructorGate>;
    return <Sitdown2Page key={sd2[1]} config={ENGINE[sd2[1]]} />;
  }
  // Sit-Down 1, the role each student plays at their table, for the
  // instructor: /<class>/worksheets/worktopia/roles.
  const wsRoles = path.match(/^\/(comm\w+)\/worksheets\/worktopia\/roles\/?$/);
  if (wsRoles && ENGINE[wsRoles[1]]) {
    return (
      <InstructorGate what={ENGINE[wsRoles[1]].code + " Sit-Down roles"}>
        <SitdownRolesPage key={wsRoles[1]} config={ENGINE[wsRoles[1]]} />
      </InstructorGate>
    );
  }
  // Questions for the instructor, answered on the site: /<class>/decisions,
  // or one set at /<class>/decisions/<set id>. Andrew, 2026-10-22: "use my
  // html style for asking me questions ... i want it within
  // classes.andrewishak.com." The page gates itself on the instructor session.
  const dec = path.match(/^\/(comm\w+)\/decisions(?:\/([a-z0-9-]+))?\/?$/);
  if (dec && ENGINE[dec[1]]) {
    return <DecisionsPage key={dec[1] + (dec[2] || "")} config={ENGINE[dec[1]]} setId={dec[2] || ""} />;
  }
  // What the class wrote on it, for the class: /<class>/worksheets/<key>/readout.
  const wsRead = path.match(/^\/(comm\w+)\/worksheets\/([a-z0-9-]+)\/readout\/?$/);
  if (wsRead && ENGINE[wsRead[1]]) {
    return <ReadoutPage key={wsRead[1] + "/" + wsRead[2]} config={ENGINE[wsRead[1]]} worksheetKey={wsRead[2]} />;
  }
  // The final projects: the class gallery at /<class>/exhibits, and one
  // project, or its draft on a preview link, at /<class>/exhibits/<slug>.
  // Open to anyone; the server decides what a visitor may read.
  const exAll = path.match(/^\/(comm\w+)\/exhibits\/?$/);
  if (exAll && ENGINE[exAll[1]]) return <GalleryPage key={exAll[1]} config={ENGINE[exAll[1]]} />;
  const exOne = path.match(/^\/(comm\w+)\/exhibits\/([a-z0-9-]+)\/?$/);
  if (exOne && ENGINE[exOne[1]]) return <ExhibitPage key={exOne[1] + "/" + exOne[2]} config={ENGINE[exOne[1]]} slug={exOne[2]} />;
  const ws = path.match(/^\/(comm\w+)\/worksheets\/([a-z0-9-]+)\/?$/);
  if (ws && ENGINE[ws[1]]) {
    return <WorksheetPage key={ws[1] + "/" + ws[2]} config={ENGINE[ws[1]]} worksheetKey={ws[2]} />;
  }


  // One student, whole: /<class>/student/<id>. Andrew, 2026-10-29: "a
  // beautiful profile, a page for every student." StudentPage.jsx.
  const one = path.match(/^\/(comm\w+)\/student\/([A-Za-z0-9_.~%-]+)\/?$/);
  if (one && ENGINE[one[1]]) {
    const cfg = ENGINE[one[1]];
    return (
      <InstructorGate what={cfg.code + " student"}>
        <InstructorBar config={cfg} always><StudentPage key={cfg.id + one[2]} config={cfg} id={one[2]} /></InstructorBar>
      </InstructorGate>
    );
  }

  // Grade view, round two: the grading ideas drawn in the site's own rows,
  // on the live store, with his picks saved on the plan row. See GradingIdeas.jsx.
  const grading = path.match(/^\/(comm\w+)\/grading\/?$/);
  if (grading && ENGINE[grading[1]]) {
    const cfg = ENGINE[grading[1]];
    return (
      <InstructorGate what={cfg.code + " grading ideas"}>
        <InstructorBar config={cfg} always><GradingIdeas key={cfg.id} config={cfg} /></InstructorBar>
      </InstructorGate>
    );
  }

  const live = path.match(/^\/(comm\w+)\/(dashboard|today|board|game|rungame|games|checkins)\/?$/)
    || path.match(/^\/(comm\w+)\/(dashboard)\/([a-z0-9-]+)\/?$/);
  if (live && ENGINE[live[1]]) {
    const cfg = ENGINE[live[1]];
    if (live[2] === "dashboard") {
      return (
        <InstructorGate what={cfg.code + " Dashboard"}>
          <Dashboard key={cfg.id} config={cfg} daySlug={live[3] || ""} />
        </InstructorGate>
      );
    }
    if (live[2] === "checkins") {
      return (
        <InstructorGate what={cfg.code + " check-in answers"}>
          <InstructorBar config={cfg} always><CheckinAnswers key={cfg.id} config={cfg} /></InstructorBar>
        </InstructorGate>
      );
    }
    // Games, one answer per row (decks). /rungame is the spring system, kept
    // reachable until the new games have run a class.
    if (live[2] === "games") {
      return (
        <InstructorGate what={cfg.code + " games"}>
          <GamesPage key={cfg.id} config={cfg} />
        </InstructorGate>
      );
    }
    if (live[2] === "rungame") {
      return (
        <InstructorGate what={cfg.code + " game"}>
          <InstructorBar config={cfg} always><RunGamePage key={cfg.id} config={cfg} /></InstructorBar>
        </InstructorGate>
      );
    }
    if (live[2] === "today") return <ClassroomView key={cfg.id} config={cfg} />;
    if (live[2] === "board") return <InstructorBar config={cfg}><BoardPage key={cfg.id} config={cfg} /></InstructorBar>;
    return <InstructorBar config={cfg}><GamePage key={cfg.id} config={cfg} /></InstructorBar>;
  }

  // The old forked hubs. COMM 2 and COMM 4 handed their public URL to the
  // engine, and these still hold a term of grading and game data, so they keep
  // an address rather than falling out of the app.
  const LEGACY_PAGE = { comm2: Comm2, comm4: Comm4, comm118: Comm118 };
  const legacy = path.match(/^\/(comm\w+)\/legacy\/?$/);
  if (legacy && LEGACY_PAGE[legacy[1]]) {
    const Page = LEGACY_PAGE[legacy[1]];
    return <InstructorBar config={ENGINE[legacy[1]]}><Page /></InstructorBar>;
  }

  // /<class>/<card>, and /<class>/challenges/<id> for one challenge.
  const site = path.match(/^\/(comm\w+)(?:\/([a-z]+)(?:\/([A-Za-z0-9_.~-]+))?)?\/?$/);
  if (site && ENGINE[site[1]] && !LEGACY_HUBS.has(site[1])) {
    return <ClassApp key={site[1]} config={ENGINE[site[1]]} initialCard={site[2] ? site[2] + (site[3] ? "/" + site[3] : "") : null} />;
  }

  return <InstructorBar><LandingPage /></InstructorBar>;
}
