// A worksheet's submits, counted on the assignment that links to it.
//
// A worksheet keeps its own rows (worksheet_sheets), and submitting one never
// wrote to the class's assignmentLog. So Weekly Challenge 1 in COMM 118,
// which links to the stakeholder map, showed three submissions, the three
// Andrew had put in by hand, while 25 students had submitted the sheet.
// Andrew, 2026-09-29, choosing between copying them in and reading them:
// "read them from the worksheet".
//
// So this reads them and lays them over the log for display, the way
// photos.js lays the photographs over the profiles. Nothing here is saved.
// Every write in the app goes through update(prev => ...), and prev is the
// stored class, which never holds these entries. A submit that is recalled
// drops out on the next read.
//
// The instructor reads every sheet through /api/worksheet-submits, which takes
// the PIN or an instructor session. Anyone else reads under the rules: a
// student sees only their own sheet, and nobody signed in sees nothing.

import { useEffect, useMemo, useState } from "react";
import { gameClient } from "./gameClient.js";
import { rosterOf, idOf } from "./roster.js";
import { authHeaders, accessToken } from "./session.js";
import { savedPin } from "../InstructorGate.jsx";
import { hasPage, sheetKeyOf } from "./submissionPages.js";

// The worksheet an assignment points at, from its details link:
// /<class>/worksheets/<key>, on this site or written as a full address.
//
// With the class given, an assignment that carries a submission page
// (submissionPages.js) is a worksheet too, keyed asg-<term>-<id>, and its
// base is the worksheet address on this site. Without the class only the
// linked kind is found, which is what MyWork wants: a page assignment's own
// page is the student's way in, not a worksheet address.
const SHEET = /\/(comm\w+)\/worksheets\/([a-z0-9-]+)\/?(?:[?#].*)?$/;
export const worksheetOf = (asg, config) => {
  const m = String(asg?.instructionsUrl || "").trim().match(SHEET);
  if (m) return { classId: m[1], key: m[2], base: String(asg.instructionsUrl).trim().replace(/[?#].*$/, "").replace(/\/$/, "") };
  if (config && hasPage(asg, config)) { const key = sheetKeyOf(config, asg); return { classId: config.id, key, base: "/" + config.id + "/worksheets/" + key }; }
  return null;
};

// The key an assignment's hand-ins are filed under. It is the worksheet's own
// key, but for one: the Final pre-production challenge and the final both
// link to the builder (final-project), and a submit of pre-production must
// not read as the final turned in. api/exhibit.js files those rows under
// "final-pre". Andrew, 2026-12-03, of pre-production: "once completed, remove
// from their task list."
// The final itself reads the builder's Submit button, filed under
// "final-submit" (2026-12-10); Unsubmit empties the row's time.
export const handKey = (asg, ws) => (ws.key === "final-project" ? (asg?.id === "final-pre" ? "final-pre" : asg?.id === "final" ? "final-submit" : "") : ws.key);

const alive = (log) => (log || []).filter(e => !e.deleted);

// The class with each linked worksheet's submits in its assignmentLog.
// sheets: { [worksheetKey]: [{ viewer_id, submitted_at }] }.
// A student who already has a submission in the log keeps theirs, with its
// link pointed at their own sheet when it pointed at the worksheet.
//
// Every link names the student: <worksheet>?s=<roster id>. The worksheet
// alone opens whoever is signed in, which for the instructor was his own test
// sheet. Andrew, 2026-09-29: "when it says open their file, it's my file ...
// you have to give the ability to look at anyone's file."
//
// Until the sheets have been read the class carries `worksheetsUnread`, and
// statusOf (AssignmentCards.jsx) will not call a worksheet challenge missed
// while it is set. Andrew, 2026-11-30: "students are saying their audio story
// is showing as missing ... make sure that students don't see their work as
// not completed if it actually was." The due date is known at once and the
// hand-in a moment later, or never when the student's sign-in has gone stale.
export function withWorksheetSubmits(data, config, sheets) {
  if (!data) return data;
  if (!sheets) {
    const linked = (data.assignments || config.assignments || []).some(a => { const w = worksheetOf(a, config); return w && w.classId === config.id; });
    return linked ? { ...data, worksheetsUnread: true } : data;
  }
  const assignments = data.assignments || config.assignments || [];
  const byEmail = new Map(rosterOf(config, data).filter(s => s.email).map(s => [String(s.email).trim().toLowerCase(), s]));
  let al = null;
  assignments.forEach(asg => {
    const ws = worksheetOf(asg, config);
    if (!ws || ws.classId !== config.id) return;
    const base = ws.base;
    const theirs = (s) => base + "?s=" + encodeURIComponent(idOf(s));
    // A student can paste the whole address, so the site name is set aside first.
    const pathOf = (link) => String(link || "").replace(/^https?:\/\/[^/]+/, "").replace(/[?#].*$/, "").replace(/\/$/, "");
    const toSheet = (link) => pathOf(link) === pathOf(base);
    const byName = new Map(rosterOf(config, data).map(s => [String(s.name || "").trim().toLowerCase(), s]));
    (sheets[handKey(asg, ws)] || []).forEach(sh => {
      const owner = byEmail.get(sh.viewer_id);
      if (!owner || !sh.submitted_at) return;
      // A sheet that names a group (3x5) is a submission for each of them,
      // every link pointed at the owner's file, where the roll lives.
      const group = [owner, ...(sh.names || []).map(n => byName.get(String(n).trim().toLowerCase())).filter(s => s && s !== owner)];
      group.forEach(s => {
        const log = (al || data.assignmentLog || {})[asg.id]?.[s.name];
        const live = alive(log).filter(e => e.type === "submission");
        if (live.length && !live.some(e => toSheet(e.link))) return;
        al = al || { ...(data.assignmentLog || {}) };
        // A card that only points at the worksheet is not the work. The sheet
        // is, so the card takes the time the sheet first went in. Andrew,
        // 2026-12-01, of a tile reading 10 min late for a story that came in
        // five days late: "well did you fix those?"
        const handed = Date.parse(sh.first_submitted_at || sh.submitted_at);
        const kept = (log || []).map(e => e.type === "submission" && toSheet(e.link) ? { ...e, link: theirs(owner), ...(handed ? { ts: handed, cardTs: e.ts } : {}) } : e)
          .sort((a, b) => (a.ts || 0) - (b.ts || 0));
        al[asg.id] = { ...(al[asg.id] || {}), [s.name]: live.length ? kept : [...kept, {
          id: "ws-" + asg.id + "-" + sh.viewer_id, ts: Date.parse(sh.first_submitted_at || sh.submitted_at), type: "submission",
          link: theirs(owner), worksheet: ws.key,
        }].sort((a, b) => (a.ts || 0) - (b.ts || 0)) };
      });
    });
    // A card of the student's own that points at the worksheet alone opens
    // whoever is signed in, whether or not their sheet was ever submitted.
    // Andrew, 2026-12-01, of a student who uploaded late and never pressed
    // Submit: "why can't i see the story here". Every such link names them.
    rosterOf(config, data).forEach(s => {
      const log = (al || data.assignmentLog || {})[asg.id]?.[s.name];
      // A link that already names someone is left alone: a group sheet points at its owner.
      const bare = (e) => e.type === "submission" && e.link && toSheet(e.link) && !/[?&]s=/.test(e.link);
      if (!log || !log.some(bare)) return;
      al = al || { ...(data.assignmentLog || {}) };
      al[asg.id] = { ...(al[asg.id] || {}), [s.name]: log.map(e => (bare(e) ? { ...e, link: theirs(s) } : e)) };
    });
  });
  return al ? { ...data, assignmentLog: al } : data;
}

// The submitted sheets for every worksheet the class's assignments link to.
// Read again when the window comes back into focus, so a submit made while
// the page sat open shows up on return.
export function useWorksheetSheets(config, data) {
  const keys = useMemo(() => {
    const list = (data?.assignments || config.assignments || []).map(a => { const w = worksheetOf(a, config); return w && w.classId === config.id ? handKey(a, w) : ""; }).filter(Boolean);
    return [...new Set(list)].sort().join(",");
  }, [data?.assignments, config]);
  const [sheets, setSheets] = useState(null);
  useEffect(() => {
    if (!keys) { setSheets(null); return undefined; }
    let alive = true;
    const load = async () => {
      // The instructor: every sheet, through the server, PIN or session.
      try {
        const r = await fetch("/api/worksheet-submits", {
          method: "POST", headers: { "Content-Type": "application/json", ...(await authHeaders()) },
          body: JSON.stringify({ pin: savedPin(), groupKey: config.id, keys: keys.split(",") }),
        });
        const out = r.ok ? await r.json() : null;
        if (out?.ok) { if (alive) setSheets(out.sheets); return; }
      } catch { /* fall through to the student's own read */ }
      // A student: their own sheet, under the rules. With no token the read
      // goes out unsigned and comes back empty with no error, which is not
      // the same as nothing handed in, so the sheets stay unread.
      if (!(await accessToken())) return;
      const out = {};
      for (const key of keys.split(",")) {
        // first_submitted_at dates the submit (lateness.js); the read falls
        // back without it until sql/worksheet-first-submitted.sql has run.
        let r = await gameClient.from("worksheet_sheets").select("viewer_id,submitted_at,first_submitted_at")
          .eq("worksheet_key", key).eq("group_key", config.id).not("submitted_at", "is", "null");
        if (r.error) r = await gameClient.from("worksheet_sheets").select("viewer_id,submitted_at")
          .eq("worksheet_key", key).eq("group_key", config.id).not("submitted_at", "is", "null");
        if (r.error) return;   // keep what is showing; the next focus tries again
        out[key] = r.data || [];
      }
      if (alive) setSheets(out);
    };
    load();
    window.addEventListener("focus", load);
    return () => { alive = false; window.removeEventListener("focus", load); };
  }, [keys, config.id]);
  return sheets;
}

/** The class as every screen reads it, with the worksheet submits laid over. */
export function useWithWorksheetSubmits(data, config) {
  const sheets = useWorksheetSheets(config, data);
  return useMemo(() => withWorksheetSubmits(data, config, sheets), [data, config, sheets]);
}
