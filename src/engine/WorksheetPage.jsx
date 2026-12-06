// A worksheet, for a student: /<class>/worksheets/<key>.
//
// The sheet itself is the worksheets package. This file only connects it to
// the class: who is signed in (by email, off the roster), the class's accent,
// and the Supabase client that signs each call as the person here. Every
// answer is its own row, written as it is typed, so a weekend of work never
// sits in one blob waiting to be saved. See worksheets' BRIEF.md.

import { useEffect, useRef, useState } from "react";
import { Worksheet, WORKSHEETS, mountSheet } from "@ishak/worksheets";
import { useClassState } from "./store.js";
import { rosterOf, findStudent } from "./roster.js";
import { useSession, studentFor, authHeaders } from "./session.js";
import { localWorksheet, openTo, listedFor, opensAt } from "./localWorksheets.js";
import { supabaseStore, readStore } from "./worktopia/store.js";
import { loadOnFile } from "./worktopia/onfile.js";
import { CATEGORIES, HORRIBLE } from "./worktopia/jobs.js";
import { usePhotos } from "./photos.js";
import { savedPin } from "../InstructorGate.jsx";
import { gameClient } from "./gameClient.js";
import * as TOKENS from "./tokens.js";
import { useStudentTheme, useDayNight, ThemeStyle } from "./ThemeShell.jsx";
import { hasNight } from "./themes.js";
import { setClassFavicon } from "./favicon.js";
import TopNav, { NAV_STUDENT } from "./TopNav.jsx";
import { isLurker } from "./sections.js";
import { assignmentSheet } from "./SubmissionPage.jsx";
import { SHEET_PREFIX } from "./submissionPages.js";
import { PagesStrip, challengePages, sheetOfAssignment } from "./portal/Tools.jsx";
import { assignmentsOf } from "./profileTask.js";
import { PORTAL_CSS } from "./portal/style.js";

// The sheet is told day or night only when the page is holding one. Auto
// leaves it to follow the machine, which is what the page does. A theme with
// no night (Snapchat, Crashing Out) keeps the sheet light rather than putting
// a dark sheet on a yellow page.
// Where the View as a student pick is kept for the tab, by class. ClassApp
// writes the same key from the More page.
export const VIEW_AS = "view-as:";

const sheetThemeOf = (theme, mode) => !hasNight(theme) ? "light" : mode === "night" ? "dark" : mode === "day" ? "light" : undefined;

// One student's sheet, read only, for the instructor: /<class>/worksheets/<key>?s=<roster id>.
// The grade view links here. It reads through /api/worksheet-submits, which
// takes the PIN or an instructor's session, so it opens however he signed in.
function TheirSheet({ config, worksheetKey, student, theme, photo, photos = {}, classmates = [] }) {
  const ref = useRef(null);
  const [state, setState] = useState("loading");   // loading | none | denied | failed | shown
  const [submitted, setSubmitted] = useState(null);
  useEffect(() => {
    let alive = true, sheet = null;
    (async () => {
      try {
        // A sheet that keeps its own files (the final project builder) has no
        // worksheet row to read, so every student read "has not opened this
        // worksheet" here. It mounts on the student's name alone.
        const kept = localWorksheet(worksheetKey);
        if (kept && kept.own) {
          setState("own");
          sheet = kept.mount(ref.current, { viewer: { id: student.email, name: student.name }, photo, photos, classmates, readOnly: true, peek: true, theme, classId: config.id, storageKey: config.storageKey });
          return;
        }
        const r = await fetch("/api/worksheet-submits", {
          method: "POST", headers: { "Content-Type": "application/json", ...(await authHeaders()) },
          body: JSON.stringify({ pin: savedPin(), groupKey: config.id, key: worksheetKey, viewer: student.email }),
        });
        if (!alive) return;
        if (r.status === 401) { setState("denied"); return; }
        const out = await r.json();
        if (!out.ok) { setState("failed"); return; }
        if (!out.sheet) { setState("none"); return; }
        setSubmitted(out.sheet.submitted_at);
        setState("shown");
        const local = localWorksheet(worksheetKey);
        if (local) {
          // The same week 1 read the terminal showed them (onfile.js).
          const onFile = loadOnFile({ supabase: gameClient, storageKey: config.storageKey, viewerId: student.email });
          // peek tells a sheet the instructor is looking as this student, so a
          // sheet with feedback at the top (the audio story) shows theirs.
          sheet = local.mount(ref.current, { store: readStore(out.answers, out.sheet.submitted_at), viewer: { id: student.email, name: student.name }, photo, photos, classmates, readOnly: true, peek: true, onFile, theme, classId: config.id, storageKey: config.storageKey });
          return;
        }
        const own = (WORKSHEETS.find(w => w.key === worksheetKey) || {}).theme || {};
        sheet = mountSheet(ref.current, {
          store: { async load() { return { answers: out.answers, submitted_at: out.sheet.submitted_at }; } },
          readOnly: true, theme, accent: own.accent || config.accent, accentLight: own.accentLight || config.accentLight,
          vars: own.vars, dark: own.dark || { accent: config.accentDark },
        });
      } catch { if (alive) setState("failed"); }
    })();
    return () => { alive = false; if (sheet) sheet.destroy(); };
  // photos and classmates are the roster's, which the page passes whole; a
  // sheet that saves its cast (takeover) reads it off the file anyway.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config, worksheetKey, student.email, theme, photo]);
  const say = { loading: "Loading " + student.name + "'s sheet.", none: student.name + " has not opened this worksheet.",
    denied: "Only the instructor can open a student's sheet. Sign in as the instructor and open this address again.",
    failed: "The sheet could not be read. Reload to try again." }[state];
  return (
    <div>
      <div style={{ padding: "16px 16px 0", maxWidth: 1352, margin: "0 auto", display: "flex", gap: 12, alignItems: "baseline", flexWrap: "wrap" }}>
        <b style={{ fontSize: 22, fontWeight: 600 }}>{student.name}</b>
        {state === "shown" ? <span style={{ fontSize: 15, color: TOKENS.TEXT.secondary }}>{submitted ? "Submitted " + new Date(submitted).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "Started, not submitted"}</span> : null}
      </div>
      {say ? <p style={{ fontSize: 17, padding: "16px 16px 0", maxWidth: 1352, margin: "0 auto" }}>{say}</p> : null}
      <div ref={ref} />
    </div>
  );
}

// A worksheet built in this repo, for the student signed in: the store writes
// as them, the way the package's sheet does. The photograph on their card
// becomes their picture on the terminal, and the roster, less themselves, is
// who they can name as a co-worker.
function LocalSheet({ local, config, viewer, photo, photos, classmates, theme, editor }) {
  const ref = useRef(null);
  const names = classmates.join("\n");
  // The pictures, as one string, so a photograph arriving late redraws the
  // sheet once rather than on every render of the page.
  const pics = classmates.map(n => (photos || {})[n] || "").join("\n");
  useEffect(() => {
    const store = supabaseStore({ supabase: gameClient, worksheetKey: local.key, groupKey: config.id, viewerId: viewer.id });
    // What week 1 says about them (onfile.js).
    const onFile = loadOnFile({ supabase: gameClient, storageKey: config.storageKey, viewerId: viewer.id });
    const list = names ? names.split("\n") : [];
    const urls = pics.split("\n");
    const photoOf = Object.fromEntries(list.map((n, i) => [n, urls[i] || ""]));
    const sheet = local.mount(ref.current, { store, viewer, photo, photos: photoOf, classmates: list, onFile, theme, classId: config.id, storageKey: config.storageKey, editor });
    return () => sheet.destroy();
  }, [local, config.id, config.storageKey, viewer.id, viewer.name, photo, names, pics, theme, editor]);
  return <div ref={ref} />;
}

// The signed-in student's own sheet, read only: on the assignment's page in
// My Work, and on the worksheet's address once the sheet has closed. Andrew,
// 2026-11-03: "They need to be able to access all their answers after they
// complete it by simply going to the page for that assignment." The read is
// the student's own, under the rules; nothing is written. Draws nothing, or
// `fallback`, when there is no file.
export function MySheet({ config, worksheetKey, viewer, photos = {}, classmates = [], theme, fallback = null }) {
  const ref = useRef(null);
  const [state, setState] = useState("loading");   // loading | none | failed | shown
  const [submitted, setSubmitted] = useState(null);
  const names = classmates.join("\n");
  const pics = classmates.map(n => (photos || {})[n] || "").join("\n");
  useEffect(() => {
    let alive = true, sheet = null;
    (async () => {
      try {
        const own = supabaseStore({ supabase: gameClient, worksheetKey, groupKey: config.id, viewerId: viewer.id });
        const got = await own.load();
        if (!alive) return;
        if (!got || !Object.keys(got.answers || {}).length) { setState("none"); return; }
        setSubmitted(got.submitted_at || null);
        setState("shown");
        const refuse = async () => { throw new Error("This file is read only."); };
        const store = { async load() { return got; }, save: refuse, remove: refuse, submit: refuse, recall: refuse, reset: refuse };
        const local = localWorksheet(worksheetKey);
        if (local) {
          const list = names ? names.split("\n") : [];
          const urls = pics.split("\n");
          const photoOf = Object.fromEntries(list.map((n, i) => [n, urls[i] || ""]));
          const onFile = loadOnFile({ supabase: gameClient, storageKey: config.storageKey, viewerId: viewer.id });
          sheet = local.mount(ref.current, { store, viewer, photo: photoOf[viewer.name] || "", photos: photoOf, classmates: list, readOnly: true, onFile, theme, classId: config.id, storageKey: config.storageKey });
          return;
        }
        const pkg = (WORKSHEETS.find(w => w.key === worksheetKey) || {}).theme || {};
        sheet = mountSheet(ref.current, {
          store, readOnly: true, theme, accent: pkg.accent || config.accent, accentLight: pkg.accentLight || config.accentLight,
          vars: pkg.vars, dark: pkg.dark || { accent: config.accentDark },
        });
      } catch { if (alive) setState("failed"); }
    })();
    return () => { alive = false; if (sheet) sheet.destroy(); };
  // Not `config` itself: a new object for the same class would tear the sheet down and put the reader back at the top.
  }, [config.id, config.storageKey, config.accent, config.accentLight, config.accentDark, worksheetKey, viewer.id, viewer.name, names, pics, theme]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (state === "none") return fallback;
  if (state === "loading") return null;
  return (
    <div>
      {state === "failed" ? <p style={{ fontSize: 17, margin: 0 }}>Your sheet could not be read. Reload to try again.</p>
        : <p style={{ fontSize: 15, color: TOKENS.TEXT.secondary, margin: "0 0 10px" }}>{submitted ? "Handed in " + new Date(submitted).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "On file, not handed in"}</p>}
      <div ref={ref} />
    </div>
  );
}

// The Brady-Manning Work Index, readable: /<class>/worksheets/worktopia?index.
// Andrew, 2026-10-01: "make sure i can see the list."
function JobIndex() {
  const total = CATEGORIES.reduce((n, [, t]) => n + t.length, 0);
  const col = { columns: "3 240px", columnGap: 28, margin: 0, padding: 0, listStyle: "none", fontSize: 15, lineHeight: 1.5 };
  return (
    <div style={{ padding: "16px 16px 48px", maxWidth: 1352, margin: "0 auto" }}>
      <h1 style={{ fontSize: 26, fontWeight: 600, margin: "0 0 4px" }}>The Brady-Manning Work Index</h1>
      <p style={{ fontSize: 16, color: TOKENS.TEXT.secondary, margin: "0 0 28px" }}>{total.toLocaleString("en-US")} positions in {CATEGORIES.length} categories, and the {HORRIBLE.length} Worktopia assigns first.</p>
      <h2 style={{ fontSize: 20, fontWeight: 600, margin: "0 0 10px" }}>Assigned first</h2>
      <ol style={{ ...col, marginBottom: 32 }}>{HORRIBLE.map(t => <li key={t}>{t}</li>)}</ol>
      {CATEGORIES.map(([category, titles]) => (
        <section key={category} style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: 20, fontWeight: 600, margin: "0 0 10px" }}>{category} <span style={{ fontWeight: 400, color: TOKENS.TEXT.secondary, fontSize: 15 }}>{titles.length}</span></h2>
          <ul style={col}>{titles.map(t => <li key={t}>{t}</li>)}</ul>
        </section>
      ))}
    </div>
  );
}

export default function WorksheetPage({ config, worksheetKey }) {
  const [data] = useClassState(config.storageKey);
  const { session, email, instructor } = useSession();
  // A local sheet that belongs to other classes has no address in this one.
  // An assignment's submission page is a sheet of this class too, built from
  // the class's assignments (SubmissionPage.jsx), so it waits for the class.
  const found = localWorksheet(worksheetKey) || assignmentSheet(config, data, worksheetKey);
  const waiting = !found && worksheetKey.startsWith(SHEET_PREFIX) && data === null;
  const local = found && listedFor(found, config.id) ? found : null;
  const pkg = found ? null : WORKSHEETS.find(w => w.key === worksheetKey);
  const sheet = local || (pkg && listedFor(pkg, config.id) ? pkg : null);
  const [photos] = usePhotos(config.storageKey);
  // The student's theme and their day or night, the same ones the class home
  // reads. Without these the page had only Clean's daytime block, so the nav
  // and the page stayed white around a sheet that followed the phone.
  const [theme] = useStudentTheme(config);
  const [mode] = useDayNight(config);

  useEffect(() => {
    document.title = config.code + " · " + (sheet ? sheet.title : "Worksheet");
    setClassFavicon(config);
  }, [config, sheet]);

  const roster = rosterOf(config, data);
  const me = session && !instructor ? studentFor(email, roster) : null;
  const id = String(email || "").trim().toLowerCase();
  // The instructor gets a sheet of their own, under their own email, so the
  // worksheet can be tried before it is sent.
  const viewer = me ? { id, name: me.name } : session && instructor ? { id, name: config.instructor?.name || "Instructor" } : null;
  const next = typeof window !== "undefined" ? window.location.pathname : config.path;

  // A student named in the address: that student's sheet, for the instructor.
  const search = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : new URLSearchParams();
  // Or picked from the View as a student menu on this page, or on the More
  // page before coming here. Andrew, 2026-11-16: "can you build a viewer for
  // me directly into this? i thought we had that on the more page," and of
  // that one, "it doesn't work for assignments." The pick is kept for the tab
  // under the same key the class page writes (ClassApp), and only the
  // instructor's pick is believed.
  const [picked, setPicked] = useState(() => { try { return sessionStorage.getItem(VIEW_AS + config.id) || ""; } catch { return ""; } });
  const teaches = !!(session && instructor);
  const want = search.get("s") || (teaches ? picked : "");
  const them = want ? findStudent(roster, want) : null;
  const viewAs = (name) => {
    try { if (name) sessionStorage.setItem(VIEW_AS + config.id, name); else sessionStorage.removeItem(VIEW_AS + config.id); } catch { /* the pick lasts for this page */ }
    // A student named in the address would outrank the menu, so the address lets go of them.
    if (search.has("s")) window.history.replaceState({}, "", window.location.pathname);
    setPicked(name);
  };
  const wantIndex = local && search.has("index");
  // A sheet's own page for the instructor, like pre-production's topic review.
  const wantReview = local && local.review && (search.has("review") || (!!local.progress && search.has("progress")));
  // And the control page: how the sheet works, and what each student gets.
  // Andrew, 2026-10-29: "a control page, an instructor page that tells me
  // exactly why everything's happening and exactly how everything is happening."
  const wantControl = local && local.control && search.has("control");
  // And TA mode: the proposed grades for a sheet that has them, his alone.
  const wantTa = local && local.ta && search.has("ta");
  // And the count of AI-style tells in every student's work, his alone.
  const wantAi = local && local.ai && search.has("ai");
  // And the board: the room's screen for a sheet that has one, behind the
  // same gate, since the projector is the instructor's laptop.
  const wantBoard = local && local.board && search.has("board");
  // And a page every student can open, like everyone's audio story ideas.
  const wantAll = local && local.all && search.has("all");

  let body;
  if (wantReview || wantControl || wantBoard || wantTa || wantAi) {
    const which = wantAi ? "ai" : wantTa ? "ta" : wantReview ? "review" : wantControl ? "control" : "board";
    body = !(session && instructor) && !savedPin()
      ? <p style={{ fontSize: 17, margin: 0 }}>Only the instructor can open {which === "ai" ? "the AI style page" : which === "ta" ? "TA mode" : which === "review" ? "the review" : which === "board" ? "the board" : "the control page"}. <a className="ca-focus" href={"/login?next=" + encodeURIComponent(next + "?" + which)} style={{ color: config.accent, fontWeight: 600 }}>Sign in</a></p>
      : data === null ? <p style={{ fontSize: 17, margin: 0 }}>Loading the roster.</p>
      : which;
  } else if (wantIndex) {
    body = "index";
  } else if (sheet && want) {
    body = them && them.email ? (local && local.read && !(session && instructor) && !savedPin() ? <p style={{ fontSize: 17, margin: 0 }}>Only the instructor can open a student's sheet. <a className="ca-focus" href={"/login?next=" + encodeURIComponent(next + "?s=" + encodeURIComponent(want))} style={{ color: config.accent, fontWeight: 600 }}>Sign in</a></p> : "theirs")
      : data === null ? <p style={{ fontSize: 17, margin: 0 }}>Loading the roster.</p>
      : <p style={{ fontSize: 17, margin: 0 }}>There is no student {want} on the {config.code} roster.</p>;
  } else if (waiting) {
    body = <p style={{ fontSize: 17, margin: 0 }}>Loading the class.</p>;
  } else if (!sheet) {
    body = <p style={{ fontSize: 17, margin: 0 }}>There is no worksheet at this address.</p>;
  } else if (!session) {
    body = (
      <>
        <p style={{ fontSize: 17, margin: "0 0 12px" }}>This worksheet runs on your email sign-in.</p>
        <a className="ca-focus" href={"/login?next=" + encodeURIComponent(next)} style={{ fontSize: 17, fontWeight: 600, color: config.accent }}>Sign in</a>
      </>
    );
  } else if (!viewer) {
    body = data === null
      ? <p style={{ fontSize: 17, margin: 0 }}>Loading the roster.</p>
      : <p style={{ fontSize: 17, margin: 0 }}>{email} is not on the roster for {config.code} yet.</p>;
  } else if (wantAll) {
    body = "all";
  } else if (local && !instructor && !openTo(local, config.id, data)) {
    // Built, not sent: the instructor tries it under their own email first.
    // A sheet that has closed still shows a student their own file.
    const at = opensAt(local, data);
    body = <MySheet config={config} worksheetKey={worksheetKey} viewer={viewer} photos={photos} classmates={roster.map(s => s.name).filter(n => n && n !== viewer.name && !isLurker(n))} theme={sheetThemeOf(theme, mode)}
      fallback={<p style={{ fontSize: 17, margin: 0 }}>{at ? "This worksheet opens " + at.toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }) + "." : "This worksheet is not open yet."}</p>} />;
  } else {
    body = null;
  }
  // The lurkers are nobody's co-workers on a student's sheet.
  const classmates = roster.map(s => s.name).filter(n => n && !(me && n === me.name) && (instructor || !isLurker(n)));

  return (
    <div data-theme={theme} data-mode={mode} style={{ minHeight: "100vh", background: TOKENS.SURFACE.page, color: TOKENS.TEXT.primary, fontFamily: TOKENS.FONT.body }}>
      <ThemeStyle theme={theme} />
      <div style={{ position: "sticky", top: 0, zIndex: 30 }}>
        <TopNav config={config} tabs={NAV_STUDENT} active="assignments" />
      </div>
      {/* A review drawn in the review frame carries the pages in its own header, as one menu. */}
      {(body === "review" && local.framed) ? null : body === "review" || body === "control" || body === "board" || body === "ta" || body === "ai" ? (
        <div className="pt-root" style={{ maxWidth: 1600, margin: "0 auto", padding: "14px 16px 0" }}>
          <style>{PORTAL_CSS}</style>
          <PagesStrip config={config} asg={assignmentsOf(config, data || {}).find(x => sheetOfAssignment(config, x)?.key === worksheetKey) || null} data={data} here={body === "ta" ? "ta" : body === "ai" ? "ai" : body === "review" ? "review" : body === "board" ? "board" : "sheet-control"} />
        </div>
      ) : null}
      {teaches && sheet && roster.length && (body === null || body === "theirs" || (want && typeof body === "object")) ? (
        <div style={{ maxWidth: 1352, margin: "0 auto", padding: "14px 16px 0", display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <select className="ca-focus" value={them ? them.name : ""} aria-label="View as a student" onChange={e => viewAs(e.target.value)}
            style={{ fontFamily: TOKENS.FONT.body, fontSize: 16, fontWeight: 600, minHeight: 44, padding: "0 12px", maxWidth: 280, borderRadius: 999, border: "1px solid " + TOKENS.LINE.strong, background: TOKENS.SURFACE.card, color: TOKENS.TEXT.primary, cursor: "pointer" }}>
            <option value="">View as a student</option>
            {roster.filter(s => s.name).slice().sort((x, y) => x.name.localeCompare(y.name)).map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
          </select>
          {them ? <span style={{ fontSize: 15, color: TOKENS.TEXT.secondary }}>This is a look at {them.name}'s page. Nothing here can be changed.</span> : null}
          {them ? <button type="button" className="ca-focus" onClick={() => viewAs("")} style={{ fontFamily: TOKENS.FONT.body, fontSize: 15, fontWeight: 600, minHeight: 44, padding: "0 14px", borderRadius: 999, border: "1px solid " + TOKENS.LINE.strong, background: "transparent", color: TOKENS.TEXT.primary, cursor: "pointer" }}>Back to my own</button> : null}
        </div>
      ) : null}
      {body === "ai"
        ? <local.ai config={config} worksheetKey={worksheetKey} roster={roster} />
        : body === "ta"
        ? <local.ta config={config} worksheetKey={worksheetKey} roster={roster} />
        : body === "review"
        ? <local.review config={config} worksheetKey={worksheetKey} roster={roster} pages={challengePages(config, assignmentsOf(config, data || {}).find(x => sheetOfAssignment(config, x)?.key === worksheetKey) || null, data).map(l => ({ say: l.say, href: l.href, on: l.key === "review" }))} />
        : body === "control"
        ? <local.control config={config} worksheetKey={worksheetKey} roster={roster} />
        : body === "board"
        ? <local.board config={config} worksheetKey={worksheetKey} roster={roster} />
        : body === "all"
        ? <local.all config={config} worksheetKey={worksheetKey} roster={roster} viewer={viewer} />
        : body === "index"
        ? <JobIndex />
        : body === "theirs" && local && local.read
        ? <local.read config={config} worksheetKey={worksheetKey} roster={roster} student={them} />
        : body === "theirs"
        ? <TheirSheet config={config} worksheetKey={worksheetKey} student={them} theme={sheetThemeOf(theme, mode)} photo={photos[them.name] || ""} photos={photos} classmates={roster.map(s => s.name).filter(n => n && n !== them.name && !isLurker(n))} />
        : body !== null
        ? <div style={{ padding: 32 }}>{body}</div>
        : local
        ? <LocalSheet key={viewer.id} local={local} config={config} viewer={viewer} photo={(me && photos[me.name]) || (!me && config.instructor?.photo) || ""} photos={photos} classmates={classmates} theme={sheetThemeOf(theme, mode)} editor={!!instructor && !me} />
        : <Worksheet key={viewer.id} supabase={gameClient} worksheetKey={worksheetKey} groupKey={config.id} viewer={viewer}
            accent={config.accent} accentLight={config.accentLight} accentDark={config.accentDark} theme={sheetThemeOf(theme, mode)} />}
    </div>
  );
}
