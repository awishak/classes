// Grade view: the class as cards, sorted into columns, released all at once.
//
// Andrew, 2026-09-09: "I'm tired of giving people like 95 or 91. Did you do
// that assignment? Did you do it well enough? Did you get a C, like you didn't
// really meet all the requirements?" So a grade is a column, and a column is
// a word. The numbers underneath are only there so the weighted average on
// the You card still adds up; he said he does not care what they are, and
// that an Incomplete counts as a zero until the card moves.
//
// Sorting is private. Nothing reaches a student until he presses Release,
// and Release publishes every card at once: the grade and the comment land in
// each student's assignment log, and each student gets a deck card the next
// time they open the class. Hide takes all of that back and leaves the board
// exactly as sorted, so he can change his mind and release again.
//
// The board lives in the class store at data.gradeBoard[assignmentId]:
//
//   { cards: { [studentName]: { bucket, comment, note, at } },
//     released: { at } | null,
//     seen: { [studentName]: ts } }
//
// `comment` goes to the student on release. `note` never leaves this page.

// `blurb` is the short line under the column header, for Andrew. `means` is
// the sentence a student reads under the letter on the deck card.
import { assignmentsOf } from "./profileTask.js";

export const BUCKETS = [
  { id: "exceptional", label: "Exceptional", letter: "A", score: 100, blurb: "above an A",
    means: "Work that stood out above the whole class. An A, and then some." },
  { id: "a", label: "A", letter: "A", score: 95, blurb: "did the work, did it well",
    means: "You did the challenge, and you did it well." },
  { id: "b", label: "B", letter: "B", score: 85, blurb: "did the work",
    means: "You did the challenge. Solid work, with room to sharpen." },
  { id: "c", label: "C", letter: "C", score: 75, blurb: "missed some of the requirements",
    means: "You turned something in, but the challenge asked for more than you gave. Some of the requirements were missed." },
  { id: "d", label: "D", letter: "D", score: 65, blurb: "bad work",
    means: "This fell well short of the challenge. Read the challenge again, and come talk to me." },
  { id: "revisions", label: "Completed with Revisions", letter: "Completed with Revisions", score: null, blurb: "done once it was revised", means: "" },
  { id: "incomplete", label: "Incomplete", letter: "Incomplete", score: 0, blurb: "counts as a zero",
    means: "Not finished, or not enough of the challenge to grade. An Incomplete counts as a zero until you finish." },
  { id: "f", label: "F", letter: "F", score: 0, blurb: "zero",
    means: "No credit for this one." },
  // Andrew, 2026-11-10, on the visual story: "she didn't submit it. So she
  // gets not submitted." Nothing turned in on a lettered challenge is its own
  // word, not an F. No sentence under it; his comment is the message.
  { id: "nosub", label: "Not submitted", letter: "Not submitted", score: 0, blurb: "counts as a zero", means: "" },
];

// A plus or a minus on a lettered card. Andrew, 2026-11-10: "I'd like to give
// some minuses on these things", then, asked what number sits behind each: "i
// don't need numbers behind the grades." So the sign is on the letter the
// student reads and nowhere else: a B+ sits in the B column and counts what a
// B counts.
export const signOf = (card) => (card?.sign === "+" || card?.sign === "-" ? card.sign : "");
export const cardLetter = (card, b) => (b ? b.letter + (/^[A-D]$/.test(b.letter) ? signOf(card) : "") : "");

// The other way to grade a challenge: did the student do what was asked.
// Andrew, 2026-09-15: "on some challenges, i don't want to give letter
// grades. For some, it's complete, off the mark, and incomplete, and not
// submitted." Off the mark became Not quite. Complete counts 100, Not quite
// 50, Incomplete and Not submitted 0. No sentence under these on the grade
// card: the word is the whole message.
export const COMPLETE_BUCKETS = [
  { id: "complete", label: "Complete", letter: "Complete", score: 100, blurb: "did what was asked", means: "" },
  { id: "revisions-c", label: "Completed with Revisions", letter: "Completed with Revisions", score: null, blurb: "done once it was revised", means: "" },
  // Andrew, 2026-11-05: late work that was all there is neither Complete
  // nor revised nor Not quite; it is "marked as late but complete."
  { id: "late-c", label: "Late but complete", letter: "Late but complete", score: null, blurb: "all there, after the deadline", means: "" },
  { id: "notquite", label: "Not quite", letter: "Not quite", score: 50, blurb: "tried, not what was asked", means: "" },
  { id: "incomplete-c", label: "Incomplete", letter: "Incomplete", score: 0, blurb: "counts as a zero", means: "" },
  { id: "notsubmitted", label: "Not submitted", letter: "Not submitted", score: 0, blurb: "counts as a zero", means: "" },
];

// Completed with Revisions sits on both scales. Andrew, 2026-10-06: "i need a
// new category when grading, it's called Completed with Revisions", with no
// sentence under it and no score: "frankly i don't want scores at all."

// How a challenge is graded: "letters", the default, or "complete".
export const SCALES = { letters: "Letters", complete: "Complete" };
export const scaleOf = (asg) => (asg?.scale === "complete" ? "complete" : "letters");
// The columns a challenge is sorted into. Andrew, 2026-11-17: "remove
// exceptional as an option. remove completed from culture guide." Exceptional
// stays in BUCKETS so a card already sent as one still reads as its A, and is
// no longer a column anywhere. Completed with Revisions is off the Culture
// Guide's board and on every other lettered one.
const NO_REVISIONS = new Set(["s2-memo"]);
export const bucketsFor = (asg) => (scaleOf(asg) === "complete" ? COMPLETE_BUCKETS
  : BUCKETS.filter(b => b.id !== "exceptional" && !(b.id === "revisions" && NO_REVISIONS.has(asg?.id))));

export const bucketOf = (id) => BUCKETS.find(b => b.id === id) || COMPLETE_BUCKETS.find(b => b.id === id) || null;

// A message somebody deleted is out of every screen and every count, and
// stays in the record with who deleted it and when.
export const alive = (log) => (log || []).filter(e => !e.deleted);

export const boardOf = (data, aid) => data?.gradeBoard?.[aid] || { cards: {}, released: null, seen: {} };

const withBoard = (data, aid, fn) => {
  const boards = { ...(data?.gradeBoard || {}) };
  boards[aid] = fn(boardOf(data, aid));
  return { ...data, gradeBoard: boards };
};

// A card moved into a column, or back out of every column when bucket is null.
export const placeCard = (data, aid, name, bucket, now = Date.now()) =>
  withBoard(data, aid, board => {
    const cards = { ...(board.cards || {}) };
    const prev = cards[name] || {};
    cards[name] = { ...prev, bucket: bucket || null, at: now };
    return { ...board, cards };
  });

// The two boxes on a card. `comment` reaches the student on release; `note`
// stays here.
export const writeCard = (data, aid, name, fields, now = Date.now()) =>
  withBoard(data, aid, board => {
    const cards = { ...(board.cards || {}) };
    cards[name] = { ...(cards[name] || {}), ...fields, at: now };
    return { ...board, cards };
  });

// ─── the comment, as the student reads it ───
//
// A card's comment is plain text with a little markup, and the student reads
// the HTML this makes of the text. Andrew, 2026-10-15, on the comments a
// grading transcript becomes: "I want them to look and go: okay here's the top
// line assessment, here are the things he liked, here are the things to work
// on. And I want it to look good." So: a blank line starts a paragraph, a line
// that starts with -, – or * is a bullet, **words** are bold, _words_ are
// italic, and a bare link is a link. The same text typed on the board reads
// the same way, and RichComment.jsx draws the result wherever a comment
// is read.
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const BULLET = /^\s*[-–*•]\s+/;
const inline = (line) => esc(line)
  .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
  .replace(/(^|[\s(])_([^_\n]+?)_(?=$|[\s.,;:!?)])/g, "$1<em>$2</em>")
  .replace(/(https?:\/\/[^\s<]*[^\s<.,;:!?)])/g, "<a href=\"$1\" target=\"_blank\" rel=\"noreferrer\">$1</a>");
export const toHtml = (text) => String(text || "").trim().split(/\n{2,}/).filter(Boolean).map(block => {
  const out = [];
  let para = [], list = [];
  const endPara = () => { if (para.length) { out.push("<p>" + para.map(inline).join("<br>") + "</p>"); para = []; } };
  const endList = () => { if (list.length) { out.push("<ul>" + list.map(l => "<li>" + inline(l) + "</li>").join("") + "</ul>"); list = []; } };
  block.split("\n").forEach(line => {
    if (BULLET.test(line)) { endPara(); list.push(line.replace(BULLET, "")); }
    else { endList(); para.push(line); }
  });
  endPara(); endList();
  return out.join("");
}).join("");

// The other way: a comment as HTML, whether from the markup above or the rich
// editor, as the plain text a preview line draws. A bullet comes back as a
// line that starts with –, so a preview reads like the comment was typed.
export const htmlToText = (html) => String(html || "")
  .replace(/<br\s*\/?>/gi, "\n")
  .replace(/<\/li>\s*<li[^>]*>/gi, "\n– ").replace(/<li[^>]*>/gi, "– ")
  .replace(/<\/(p|div|ul|ol|li)>\s*<(p|div|ul|ol)[^>]*>/gi, "\n\n").replace(/<[^>]+>/g, "")
  .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/&amp;/g, "&").trim();

// ─── a regrade, asked for ───
//
// Andrew, 2026-10-06: "Another feature I need is for students to be able to
// request a regrade." One per challenge, with a reason and a new link if
// they have one. It sits in the student's own log as { type: "regrade",
// text, link }. It is answered once anything of his lands after it: a new
// grade from a release, or a comment. A release that leaves the grade as it
// was keeps the old event, so that alone does not answer it.
export const regradeOf = (log) => (log || []).find(e => e.type === "regrade" && !e.deleted) || null;
export const regradePending = (log) => {
  const r = regradeOf(log);
  if (!r) return false;
  return !(log || []).some(e => !e.deleted && e.ts > r.ts && (e.type === "grade" || (e.type === "comment" && e.from !== "student")));
};

// The board's own events are the ones marked `board`, so Hide and a second
// Release can take out exactly what the board wrote and nothing a student
// posted or an earlier grading flow left behind.
const notBoard = (log) => (log || []).filter(e => !e.board);

let seq = 0;
const eid = (now) => "gb-" + now.toString(36) + "-" + (seq++).toString(36);

// The grade a student was last sent from this board: the board's event in
// their log, or the one Hide put aside.
// The score a card sends: its own when it has one (Andrew, 2026-11-03: "give
// him like 25% credit"), else the grade's.
export const scoreOf = (card, b) => card?.score != null ? card.score : signedScore(b, signOf(card));

// A plus or a minus is a different grade. Andrew, 2026-11-24: "you need to
// count the + and - as diff grades", after a B+, a B and a B- all counted 85
// in a student's standing. Three points either way on a letter from A to D:
// B+ 88, B 85, B- 82. Columns that are not letters have no sign.
export const SIGN_POINTS = 3;
export const signedScore = (b, sign) => {
  if (!b || b.score == null) return b ? b.score : null;
  if (!/^[A-D]$/.test(b.letter)) return b.score;
  return b.score + (sign === "+" ? SIGN_POINTS : sign === "-" ? -SIGN_POINTS : 0);
};
// What a grade in a log counts for. A grade released before signs counted
// holds the bare letter's score with the sign only in its letter, so the sign
// is read off the letter here. A score of the grade's own is left alone.
export const gradeScore = (g) => {
  if (!g || g.score == null || g.score === "") return null;
  const b = bucketOf(g.bucket), m = String(g.letter || "").match(/^[A-D]([+-])$/);
  return b && m && Number(g.score) === b.score ? signedScore(b, m[1]) : Number(g.score);
};

const sentTo = (board, log, name) => {
  const inLog = (log || []).filter(e => e.board);
  return inLog[inLog.length - 1] || board.hidden?.[name] || null;
};

// What a release would do for one student: "new" or "changed" when the card
// differs from what the student was last sent, "same" when the letter and the
// comment are what the student already has, "withdrawn" when the card was
// taken out of every column, and null when there is nothing to send.
export const releaseStateOf = (board, log, name) => {
  const card = board.cards?.[name] || {};
  const b = bucketOf(card.bucket);
  const sent = sentTo(board, log, name);
  if (!b) return sent && (log || []).some(e => e.board) ? "withdrawn" : null;
  if (!sent) return "new";
  const same = sent.bucket === b.id && (sent.letter || b.letter) === cardLetter(card, b) && (sent.html || null) === (toHtml(card.comment) || null) && gradeScore(sent) === scoreOf(card, b);
  return same ? "same" : "changed";
};

// Release: every sorted card becomes a grade in that student's log, with the
// comment on the grade.
//
// Andrew, 2026-09-15: "i don't want to have a grade released twice, unless i
// modified it or added a comment to it." A release used to rewrite every grade
// with a new time and wipe every seen stamp, so a second release after grading
// five more students put the same card in front of the thirty who had already
// read theirs. Now a grade whose letter and comment are unchanged keeps its
// original event, time and all, so the student's seen stamp still covers
// that grade and no card comes round again. The private note never counts
// as a change, because the student never sees the note.
// A grade this rough comes with a way to talk about it. Andrew, 2026-09-15:
// "make a meeting should automatically go into the chat with a student who
// gets an incomplete or a D or an F or a 0."
const NEEDS_MEETING = new Set(["d", "f", "incomplete", "incomplete-c", "notsubmitted", "nosub"]);
export const MEETING_LINE = "Automated message: here's a link to make a meeting with Dr. Ishak";

export const releasePatch = (data, aid, now = Date.now(), opts = {}) => {
  const board = boardOf(data, aid);
  const logs = { ...((data?.assignmentLog || {})[aid] || {}) };
  const names = new Set([...Object.keys(board.cards || {}), ...Object.keys(board.hidden || {})]);
  names.forEach(name => {
    const card = board.cards?.[name] || {};
    const b = bucketOf(card.bucket);
    const state = releaseStateOf(board, logs[name], name);
    const kept = notBoard(logs[name]);
    if (!b) { if (logs[name]) logs[name] = kept; return; }
    if (state === "same") {
      logs[name] = [...kept, sentTo(board, logs[name], name)];
      return;
    }
    const html = toHtml(card.comment);
    logs[name] = [...kept, { id: eid(now), ts: now, type: "grade", board: true,
      score: scoreOf(card, b), letter: cardLetter(card, b), bucket: b.id, html: html || null }];
    // An Incomplete, a D, an F or a zero brings the calendar with it, once
    // per grade, as a message of its own on the challenge.
    if (opts.meetingLink && (NEEDS_MEETING.has(b.id) || scoreOf(card, b) === 0)) {
      logs[name] = [...logs[name], { id: eid(now), ts: now + 1, type: "comment", from: "instructor", auto: true,
        text: MEETING_LINE + "\n" + opts.meetingLink }];
    }
  });
  const next = withBoard(data, aid, brd => {
    const { hidden, ...rest } = brd;
    return { ...rest, released: { at: now }, seen: brd.seen || {} };
  });
  return { ...next, assignmentLog: { ...(data?.assignmentLog || {}), [aid]: logs } };
};

// Hide: the board's events come out of every log and the release stamp goes.
// The cards stay sorted, and each taken-back grade is put aside on the board,
// so releasing the same grade again later is not a second card.
export const hidePatch = (data, aid) => {
  const board = boardOf(data, aid);
  const logs = { ...((data?.assignmentLog || {})[aid] || {}) };
  const hidden = { ...(board.hidden || {}) };
  Object.keys(logs).forEach(name => {
    const sent = (logs[name] || []).filter(e => e.board);
    if (sent.length) hidden[name] = sent[sent.length - 1];
    logs[name] = notBoard(logs[name]);
  });
  const next = withBoard(data, aid, brd => ({ ...brd, released: null, hidden }));
  return { ...next, assignmentLog: { ...(data?.assignmentLog || {}), [aid]: logs } };
};

// Who the next release would reach: the students getting a grade for the
// first time, the ones whose letter or comment changed, and the ones whose
// grade comes back out. Everyone else already has what the board says.
export const releaseCounts = (data, aid) => {
  const board = boardOf(data, aid);
  const logs = (data?.assignmentLog || {})[aid] || {};
  const out = { new: 0, changed: 0, same: 0, withdrawn: 0 };
  const names = new Set([...Object.keys(board.cards || {}), ...Object.keys(logs)]);
  names.forEach(name => {
    const s = releaseStateOf(board, logs[name], name);
    if (s) out[s]++;
  });
  return out;
};

// True when a release would change what any student has.
export const changedSinceRelease = (board, data, aid) => {
  if (!board?.released?.at) return false;
  if (data && aid) { const c = releaseCounts(data, aid); return c.new + c.changed + c.withdrawn > 0; }
  return Object.values(board.cards || {}).some(c => (c.at || 0) > board.released.at);
};

export const sortedCount = (board) => Object.values(board?.cards || {}).filter(c => c.bucket).length;

// ─── the student's side ───

// The released grades this student has not yet tapped through. One entry per
// assignment, in assignment order, carrying what the deck card shows: the
// letter and what the letter means, the comment and when the grade went out,
// and what the student turned in, with its link, note and time.
export const unseenGrades = (config, data, name) => {
  if (!name) return [];
  const assignments = assignmentsOf(config, data);
  return assignments.flatMap(asg => {
    const board = boardOf(data, asg.id);
    if (!board.released) return [];
    const log = alive(data?.assignmentLog?.[asg.id]?.[name]);
    // The card shows the grade the student was sent, not the board as it
    // stands. A card moved after a release and not released again is still
    // private, and the deck used to show the new letter anyway.
    const sentAll = log.filter(e => e.board);
    const sent = sentAll[sentAll.length - 1];
    const b = sent && bucketOf(sent.bucket);
    if (!b) return [];
    // The time on the student's own grade, not the time of the last release,
    // so a release that left this grade alone does not bring the card back.
    const gradedAt = sent.ts;
    const card = board.cards?.[name] || {};
    const comment = (sent.html || null) === (toHtml(card.comment) || null)
      ? String(card.comment || "").trim()
      : htmlToText(sent.html);
    // A comment on the student's assignment is a comment on the grade.
    // Andrew, 2026-09-15: "commenting on a grade for a student is the same as
    // commenting on their assignment." Posted from the Assignments page, a
    // comment went into the log and never brought the card back, so the
    // student only found the comment by opening the assignment. Every
    // instructor comment posted after the grade went out is on the card, and
    // the newest one decides whether the card is new to the student.
    const more = log.filter(e => e.type === "comment" && e.from !== "student" && e.ts > sent.ts)
      .map(e => ({ text: htmlToText(e.html || e.text), at: e.ts })).filter(m => m.text);
    const changedAt = more.length ? Math.max(gradedAt, more[more.length - 1].at) : gradedAt;
    // The seen stamp lives on the class row, which the student may write.
    // Stamps written before the split sit on the board and still count.
    const seenAt = Math.max(board.seen?.[name] || 0, data?.gradeSeen?.[asg.id]?.[name] || 0);
    if (seenAt >= changedAt) return [];
    const subs = log.filter(e => e.type === "submission");
    const last = subs[subs.length - 1] || null;
    const linked = [...subs].reverse().find(e => e.link) || null;
    return [{ aid: asg.id, title: asg.title, due: asg.due || "", letter: sent.letter || b.letter, bucket: b.id, means: b.means,
      comment, more, gradedAt,
      link: linked?.link || "", note: String(last?.text || "").trim(), submittedAt: last?.ts || null }];
  });
};

// Got it, written where a student can write it. The stamp used to go on the
// board, and the board moved to the plan row on 2026-09-29, which only an
// instructor may write. So every student's Got it was refused, the card came
// back on every visit, and Open the challenge reloaded into the card again:
// nobody but Andrew could get past it to the feedback. Students, 2026-09-30:
// they can't see feedback, only instructors can. `gradeSeen` is a class key.
export const markSeen = (data, aid, name, now = Date.now()) => ({
  ...(data || {}),
  gradeSeen: { ...((data || {}).gradeSeen || {}), [aid]: { ...(((data || {}).gradeSeen || {})[aid] || {}), [name]: now } },
});

// A number out of 100 as the word the columns would have given. The older
// grading flow wrote numbers, and the parade on the You card shows every
// grade as a letter, so those get the plain bands: 90 and up is an A.
export const letterOf = (score) => {
  if (score == null || score === "") return null;
  const n = Number(score);
  if (!Number.isFinite(n)) return null;
  return n >= 90 ? "A" : n >= 80 ? "B" : n >= 70 ? "C" : n >= 60 ? "D" : "F";
};

// What a grade event reads as on a card: the letter when the board wrote the
// grade, the score when the grading flow did.
// Andrew, 2026-10-06: "please remove scores from the classes. only need
// grades at the moment." A number from the older flow reads as its letter.
export const gradeText = (g) => (g ? (g.letter || letterOf(g.score) || "") : "");

// How a student has been doing so far: the weighted average of every grade
// they have been sent, leaving one challenge out (the one on the board, so a
// box's colour says how they came in, not how they did here). A grade with no
// number behind it, Completed with Revisions or Late but complete, is left
// out. With no weights on anything graded, every challenge counts the same.
// Null when there is nothing to go on. Andrew, 2026-11-17: "make the boxes
// colored by how they have been doing so far in class."
export const standingOf = (data, assignments, name, skipAid) => {
  let sum = 0, w = 0, flat = 0, n = 0;
  (assignments || []).forEach(asg => {
    if (asg.id === skipAid) return;
    const g = alive(data?.assignmentLog?.[asg.id]?.[name]).filter(e => e.type === "grade").pop();
    const s = gradeScore(g);
    if (s == null || !Number.isFinite(s)) return;
    const wt = Number(asg.weight) || 0;
    sum += s * wt; w += wt; flat += s; n++;
  });
  if (!n) return null;
  const score = Math.round(w ? sum / w : flat / n);
  return { score, letter: letterOf(score) };
};
