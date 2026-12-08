// Where one student's own work on a challenge is, for a link he presses.
//
// Andrew, 2026-12-08, of a challenge highlighted in a student's message:
// "take me to THEIR project ... my summary of it or the project itself." So a
// challenge named in a student's message opens that student's file: their
// sheet on the worksheet's own page (the ?s= every worksheet page reads, and
// the builder for the final project), or the link they handed in. With
// neither on file the answer is empty and the caller falls back to Grade Flow.

import { worksheetOf } from "./worksheetSubmits.js";
import { alive } from "./grades.js";
import { findStudent, rosterOf, idOf } from "./roster.js";

export function theirWork(config, data, asg, name) {
  const student = findStudent(rosterOf(config, data), name);
  const ws = worksheetOf(asg, config);
  const who = student ? idOf(student) : "";
  if (ws && who) return ws.base + "?s=" + encodeURIComponent(who);
  const handed = alive(data?.assignmentLog?.[asg.id]?.[name]).filter(e => (e.type === "submission" || e.type === "regrade") && e.link).sort((x, y) => (y.ts || 0) - (x.ts || 0))[0];
  return handed ? handed.link : "";
}
