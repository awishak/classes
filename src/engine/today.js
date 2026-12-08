// What the daily check counts, for the page (TodayPage.jsx) and for the
// server that keeps one line of counts a day (api/today.js, through
// scripts/today-core.jsx). One file so the two can never disagree.
//
// Nothing here has rules of its own: messages and bugs are the inbox's
// (owed.js), assignments are the To Grade page's (queueOf), and things coming
// up are the schedule's class days and the challenges by their deadline.

import { assignmentsOf } from "./profileTask.js";
import { realStudents } from "./sections.js";
import { rosterOf } from "./roster.js";
import { owedOf, reportItems } from "./owed.js";
import { queueOf } from "./GradingPage.jsx";
import { needsGrade, lookedAt } from "./AssignmentsCard.jsx";
import { worksheetOf, handKey } from "./worksheetSubmits.js";
import { alive } from "./grades.js";
import { allDays, dayTitles, parseDay, daySlug } from "./days.js";
import { CLASSES as EXHIBIT_CLASSES } from "./exhibit/model.js";

export const DAY = 86400000;
export const AHEAD = 7;          // days of things coming up
export const REPORT_DAYS = 21;   // the inbox's window for worksheet problem reports

/** The day as California has it, "2026-12-08". */
export const dayKey = (ts) => new Date(ts).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });

export const isBug = (item) => item.kind === "report" || item.kind === "request";
const isFinal = (config, asg) => !!EXHIBIT_CLASSES[config.id] && asg.id !== "final-pre" && /\/worksheets\/final-project/.test(asg.instructionsUrl || "");

/** The worksheets a class's challenges are handed in on, as useWorksheetSheets asks for them. */
export const sheetKeysOf = (config, data) =>
  [...new Set((data?.assignments || config.assignments || []).map(a => { const w = worksheetOf(a, config); return w && w.classId === config.id ? handKey(a, w) : ""; }).filter(Boolean))].sort();

/** One class's assignments to grade and its next seven days. `data` has the worksheet hand-ins laid over. */
export function dayOf(config, data, now) {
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
    coming.push({
      id: "due:" + r.key, kind: "due", classId: config.id, at: r.at, title: r.title, due: r.due, dueTime: r.dueTime, in: r.in, of: r.of,
      href: config.path + "/challenges/" + encodeURIComponent(r.id), grade: r.href,
      final: isFinal(config, asg) ? (asg.instructionsUrl || "").split("?")[0] + "?progress" : "",
    });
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

/** What waits in one class's inbox, the way the inbox page reads it. */
export const owedFor = (config, data, reports, now) => {
  const roster = realStudents(config, rosterOf(config, data));
  return owedOf(data, assignmentsOf(config, data), roster.map(s => s.name), now, reportItems(data, roster, reports));
};

/** The four counts of one class. */
export const countsOf = (owed, day) => ({
  messages: owed.msg.filter(i => !isBug(i)).length,
  grade: day.grade.reduce((n, r) => n + r.names.length, 0),
  bugs: owed.msg.filter(isBug).length,
  coming: day.coming.length,
});
