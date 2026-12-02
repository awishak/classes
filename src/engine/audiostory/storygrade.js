// The sums and the sentences behind an audio story grade, with nothing of the
// page in them, so TA mode (storyta.jsx) and the grade script
// (scripts/comm3-audio-story-grade.mjs) work a grade out the same way.

export const LS = ["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "F"];
export const PT = { A: 4, "A-": 3.7, "B+": 3.3, B: 3, "B-": 2.7, "C+": 2.3, C: 2, "C-": 1.7, "D+": 1.3, D: 1, F: 0, INC: 0 };
// Andrew, 2026-12-01, of a story far under the length: "For directions, don't
// give her an F. Give her an INC, like incomplete." Directions alone can be INC.
export const lettersFor = (k) => (k === "dir" ? [...LS, "INC"] : LS);
export const PARTS = [["sound", "Sound"], ["story", "Storytelling"], ["dir", "Directions"], ["work", "Work"]];
export const down = (l, n) => LS[Math.min(LS.length - 1, LS.indexOf(l) + n)];
export const near = (x) => LS.reduce((b, l) => (Math.abs(PT[l] - x) < Math.abs(PT[b] - x) ? l : b), "A");
export const mmss = (n) => Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
export const startLate = (s) => (s.late === "call" ? "one" : s.late);
export const lettersOf = (s, m = {}) => ({ sound: m.sound || s.letters.sound, story: m.story || s.letters.story, dir: m.dir || s.letters.dir, work: m.work || s.letters.work, late: m.late || startLate(s) });
export const finalOf = (s, m, w) => {
  if (!s.letters) return "";
  // An overall he said out loud holds, whatever the four parts come to.
  // Andrew, 2026-12-01, grading by voice: "give her a B minus overall".
  if (m && m.overall) return m.overall;
  const c = lettersOf(s, m), b = near(PARTS.reduce((n, [k]) => n + w[k] * PT[c[k]], 0));
  // Andrew, 2026-11-30, of late with no pre-production: "yeah, they do
  // stack." The D+ ceiling comes first and the late lowering comes off it.
  // A source ceiling is still applied after the late lowering.
  const ceil = (x) => (s.cap && LS.indexOf(x) < LS.indexOf(s.cap) ? s.cap : x);
  const pre = s.pre === "Not submitted", n = c.late === "one" ? 3 : c.late === "two" ? 6 : 0;
  // "yeah i guess we could give a floor of D": the stacked lowering stops at D.
  const floor = (x) => (LS.indexOf(x) > LS.indexOf("D") ? "D" : x);
  return pre ? floor(down(ceil(b), n)) : ceil(down(b, n));
};
// The explanation a student reads above the four-part comments when the
// overall was lowered. Andrew, 2026-11-30: "i want to be clear about this
// with headings to students in their grade report", "in one block with
// multiple parts", and of the opening: "here's an explanation of your grade.
// your work needs to be held to the standards of ..." with the appeal to the
// people they will work for. Each part ends on the letter after it, in the
// order the overall is worked out, so the last letter is the overall.
export const NOTICE_OPEN = "Here's an explanation of your grade. Your work needs to be held to the standards of a university class, because the people you will work for after this will hold you to deadlines and directions too.";
// Andrew, 2026-12-01: "don't say a story with one source cannot be above a B
// plus. Say it's hard for me to give something with one source an A, because
// we need more new information."
export const ONE_SOURCE = "It's hard for me to give a story with one source an A, because we need more new information.";
export const noticeOf = (s, m, w, due) => {
  if (!s.letters) return null;
  const c = lettersOf(s, m), final = finalOf(s, m, w);
  const over = (dir) => near(PARTS.reduce((n, [k]) => n + w[k] * PT[k === "dir" ? dir : c[k]], 0));
  const ceil = (x, cap) => (cap && LS.indexOf(x) < LS.indexOf(cap) ? cap : x);
  const moved = !!(m && m.dir), short = s.secs < 180, n = s.sources ? s.sources.count : 2, pre = s.pre === "Not submitted";
  const lateN = c.late === "one" ? 3 : c.late === "two" ? 6 : 0;
  const clean = over(moved ? c.dir : "A"), b = over(c.dir), steps = [];
  let cur = clean;
  const add = (h, say, tail, after) => { steps.push({ h, say, tail, from: cur, after }); cur = after; };
  const sources = (after) => add("Sources", "The directions asked for sources that count: academic work, news reporting, a record, or a person. " + (n ? "Your story has one source that counts. " + ONE_SOURCE : "There are no sources. A story cannot be above a B- with no sources."), n ? "With one source" : "With no sources", after);
  const late = (after) => add("Late", "Your story came in " + s.handed + ". It was due " + due + "." + (final === "F" ? "" : " A late assignment is supposed to be capped at 50%, which is an F. I lowered your grade by this guideline instead: 30 minutes or less is no change, up to one day is one letter down, more than one day is two letters down."), "With the late lowering", after);
  if (short) add("Length", "The directions asked for at least three minutes. Your story runs " + mmss(s.secs) + ".", "", over(moved ? c.dir : (s.base && s.base.dir) || c.dir));
  if (pre) {
    if (n < 2) sources(ceil(b, n ? "B+" : "B-"));
    add("No pre-production", // An F he gave outright is not a graded story. Andrew, 2026-12-01, of one
      // told "You cannot receive a grade for this work": "remove that line".
      "I am not supposed to grade this at all if you do not complete pre-production." + (final === "F" ? "" : " I graded it, with the overall no higher than D+."), "Without pre-production", ceil(cur, "D+"));
    if (lateN) late(final);
  } else {
    if (lateN) late(n < 2 ? down(cur, lateN) : final);
    if (n < 2) sources(final);
  }
  if (!steps.length) return null;
  steps[steps.length - 1].after = final;
  let said = false;
  return steps.map(x => {
    let text = x.say;
    // An overall he said himself is his call, not the sum of these steps, so
    // the steps state their facts and name no letter. Andrew, 2026-12-01, of
    // one student: "cut dillons sentence", and of another: "remove all the stuff".
    if (!(m && m.overall) && x.tail && x.after !== x.from) { text += (said ? " " : " Your story graded at " + x.from + ". ") + x.tail + " it is " + x.after + "."; said = true; }
    return { h: x.h, text };
  });
};
export const dirSay = (s) => {
  const n = s.sources ? s.sources.count : 2, short = s.secs < 180, out = [];
  if (short) out.push("The directions asked for at least three minutes, and your story runs " + mmss(s.secs) + ".");
  if (n < 2) out.push("The directions asked for sources that count: academic work, news reporting, a record, or a person. " + (n ? "Your story has one." : "There are no sources."));
  return out.length ? out : ["Everything I asked for is here."];
};
export const PRE_SAY = { Complete: "Your pre-production was in on time", "Late but complete": "Your pre-production came in late", "Not quite": "Your pre-production was missing a piece", Incomplete: "Your pre-production was incomplete", "Not submitted": "You didn't turn in pre-production" };
export const workSay = (s) => {
  const r = s.reviews || 0;
  return [(PRE_SAY[s.pre] || "Your pre-production: " + s.pre) + ", and " + (r >= 5 ? "you reviewed " + r + " classmates' stories." : r > 0 ? "you reviewed " + r + " classmates' " + (r === 1 ? "story" : "stories") + ". I asked for 5." : "you didn't review any classmates' stories. I asked for 5.")];
};
