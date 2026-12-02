// TA mode for COMM 3's audio stories: the proposed grade for every story, in
// four parts, with the calls that are his to make listed first.
//
// Andrew, 2026-11-28, on grading the audio story the way the visual story was
// graded: "propose a letter." Then, of the first copy of this page: "i don't
// want it on claude.ai. i want it on my site."
//
// The proposal names students and this repo is public, so the file is in the
// private instructor bucket (scripts/comm3-audio-story-ta-push.mjs puts a new
// copy up with no deploy) and comes out through /api/sitdown-sheet
// ?sheet=audio-story-ta, to a signed-in instructor and nobody else. A letter
// he changes here is saved through ?sheet=audio-story-moves, and the grade
// script reads that file before anything is written to the board. No student
// route reads either file.

import { useEffect, useMemo, useState } from "react";
import { authHeaders } from "../session.js";
import { savedPin } from "../../InstructorGate.jsx";
import { Shell, useInstructorRead } from "./control.jsx";
import * as TOKENS from "../tokens.js";
import { schedulingLinkOf } from "../../instructors.js";

const LS = ["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "F"];
const PT = { A: 4, "A-": 3.7, "B+": 3.3, B: 3, "B-": 2.7, "C+": 2.3, C: 2, "C-": 1.7, "D+": 1.3, D: 1, F: 0, INC: 0 };
// Andrew, 2026-12-01, of a story far under the length: "For directions, don't
// give her an F. Give her an INC, like incomplete." Directions alone can be INC.
const lettersFor = (k) => (k === "dir" ? [...LS, "INC"] : LS);
const PARTS = [["sound", "Sound"], ["story", "Storytelling"], ["dir", "Directions"], ["work", "Work"]];
const LATE = [["none", "On time"], ["one", "One letter"], ["two", "Two letters"]];
const STYLE_SAY = { strong: "Sounds like ChatGPT", some: "Partly sounds like ChatGPT", little: "Sounds like the student" };
const SOUND_KEYS = [["professional", "Professional", "a"], ["clean", "Clean", "b"], ["fine", "Fine", "c"], ["hard", "Hard to hear", "d"]];
// Andrew, 2026-11-28, of sound at 35: "seems way too high. i think directions
// work and story should be like 25-30% each." The file carries the weights,
// so they change with a new copy of the file and no deploy.
//
// Later that day: "i think work needs to be maybe 40 percent, and if someone
// didn't turn in their pre-production they can't get higher than a D ... they
// have to do pre-production to do well on this assignment", settled at D+.
// Of sources: "you have to account for source type ... no sources is really
// bad for this. the point is: you might have ideas to share, but if they are
// just your ideas, where does your trustworthiness come from? so it should be
// a dock of some sort ... it should lower directions i think. storytelling is
// the components and 4-6 chapters." A student's row carries `cap` when the
// overall has a ceiling. Then: "a story cannot be above a B- with no sources
// ... an interviewee does count as a source. weak sources overall, cannot be
// higher than a B+ overall. More than 6 chapters, not a huge deal."
const WEIGHTS = { sound: 0.15, story: 0.25, dir: 0.2, work: 0.4 };
const weightsSay = (w) => PARTS.map(([k, t]) => t + " " + Math.round(w[k] * 100)).join(", ") + ". Each letter counts A 4, A- 3.7, B+ 3.3, B 3, B- 2.7, C+ 2.3, C 2, and the overall is the nearest letter.";
const RULES = [
  "Sound starts from classmates' answers to the sound question: Professional 4, Clean 3, Fine 2, Hard to hear 1. An average of 3.5 is A, 3.2 A-, 2.9 B+, 2.6 B, 2.3 B-, 2.0 C+. With fewer than three ratings it starts at B.",
  "Sound drops one step for a measured problem: 9 dB or more under the class's usual level, an interview or clip 9 dB off the narration, music 6 dB over the narration, or loud and at the ceiling. It drops one more step when the narrator's voice is the only sound.",
  "Storytelling is the transcript read against the board: opener, thesis, closer, interview, structure, new information. No interview of their own lowers the letter. Fewer than four chapters lowers it one step. More than six is not lowered.",
  "Directions is A unless the story runs under three minutes, which is D. Then sources: two or more that count keeps the letter, one lowers it a letter, none lowers it two.",
  "A source that counts is academic work, news reporting, a record (government, archive, data), or a person, and an individual's YouTube, TikTok or Instagram counts as a person. The subject's own site, a blog or marketing page, a clip used as material, music, images and places to record do not count. Each source was sorted from its title and site as listed on the sheet; the links were not opened.",
  "The interviewee in a story counts as one person, listed under sources or not.",
  "With no source that counts the overall is no higher than B-. With one, no higher than B+.",
  "With no pre-production the overall is no higher than D+, and a late lowering comes off that D+ and stops at D.",
  "Work is the pre-production grade (Complete 2, late or not quite 1, not submitted 0) plus reviews of classmates (5 or more 2, 3 or 4 is 1, 1 or 2 is half, none 0). 4 is A, 3 is B, 2 is C, under 2 is D.",
  "Late by 30 minutes or less is on time. Late by up to one day drops the overall one letter. Past one day drops it two, and a minute past the one-day line is past it.",
  "Nothing here was heard. Sound letters come from classmates' ratings and measured levels.",
];

const tone = (l) => (!l ? "n" : l[0] === "A" ? "a" : l[0] === "B" ? "b" : l[0] === "C" ? "c" : "d");
const down = (l, n) => LS[Math.min(LS.length - 1, LS.indexOf(l) + n)];
const near = (x) => LS.reduce((b, l) => (Math.abs(PT[l] - x) < Math.abs(PT[b] - x) ? l : b), "A");
const mmss = (n) => Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
const startLate = (s) => (s.late === "call" ? "one" : s.late);
const lettersOf = (s, m = {}) => ({ sound: m.sound || s.letters.sound, story: m.story || s.letters.story, dir: m.dir || s.letters.dir, work: m.work || s.letters.work, late: m.late || startLate(s) });
const finalOf = (s, m, w) => {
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
const NOTICE_OPEN = "Here's an explanation of your grade. Your work needs to be held to the standards of a university class, because the people you will work for after this will hold you to deadlines and directions too.";
// Andrew, 2026-12-01: "don't say a story with one source cannot be above a B
// plus. Say it's hard for me to give something with one source an A, because
// we need more new information."
const ONE_SOURCE = "It's hard for me to give a story with one source an A, because we need more new information.";
const noticeOf = (s, m, w, due) => {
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
  const late = (after) => add("Late", "Your story came in " + s.handed + ". It was due " + due + ". A late assignment is supposed to be capped at 50%, which is an F. I lowered your grade by this guideline instead: 30 minutes or less is no change, up to one day is one letter down, more than one day is two letters down.", "With the late lowering", after);
  if (short) add("Length", "The directions asked for at least three minutes. Your story runs " + mmss(s.secs) + ".", "", over(moved ? c.dir : (s.base && s.base.dir) || c.dir));
  if (pre) {
    if (n < 2) sources(ceil(b, n ? "B+" : "B-"));
    add("No pre-production", "I am not supposed to grade this at all if you do not complete pre-production. I graded it, with the overall no higher than D+.", "Without pre-production", ceil(cur, "D+"));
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
    if (x.tail && x.after !== x.from) { text += (said ? " " : " Your story graded at " + x.from + ". ") + x.tail + " it is " + x.after + "."; said = true; }
    return { h: x.h, text };
  });
};
const Notice = ({ parts, link }) => (
  <div className="ata-note">
    <p>{NOTICE_OPEN}</p>
    {parts.map(x => <div key={x.h}><h4 className="ata-h4">{x.h}</h4><p>{x.text}</p></div>)}
    <p><a className="pt-focus" href={link}>Meet with me</a></p>
  </div>
);

const Chip = ({ l }) => <span className={"ata-l ata-" + tone(l)}>{l || "NS"}</span>;
// The same letter, larger: "big" on a row of the review, "huge" on a card.
// Andrew, 2026-11-30, of the review page: "make the grades bigger."
export const Grade = ({ l, size = "" }) => <span className={"ata-l ata-" + tone(l) + (size ? " ata-" + size : "")}>{l || "NS"}</span>;
const NameBtn = ({ s, onPick }) => <button type="button" className="ata-name pt-focus" onClick={() => onPick(s.id)}>{s.name}</button>;

// The proposal, the letters he changed and the way to change one, for any
// page that shows them. Andrew, 2026-11-30, of the review page and this one:
// "no need to have it on two separate pages ... keep the structure of the
// cards per person, make the grades bigger, incorporate the TA stuff." So the
// review reads the same file through this and draws the pieces below.
export function useTa(config) {
  const file = useInstructorRead(config, "audio-story-ta");
  const [moves, setMoves] = useState({});
  const [said, setSaid] = useState("");
  const students = useMemo(() => (file && Array.isArray(file.students) ? file.students : []), [file]);
  const byEmail = useMemo(() => new Map(students.map(s => [String(s.email || "").trim().toLowerCase(), s])), [students]);
  const ask = async (method, body) => {
    const pin = savedPin();
    const r = await fetch("/api/sitdown-sheet?sheet=audio-story-moves&class=" + encodeURIComponent(config.id) + (pin ? "&pin=" + encodeURIComponent(pin) : ""), { method, headers: { "Content-Type": "application/json", ...(await authHeaders()) }, body: body ? JSON.stringify(body) : undefined });
    const out = await r.json().catch(() => null);
    if (!r.ok || !out || !out.ok) throw new Error((out && out.error) || "The server said " + r.status + ".");
    return out;
  };
  useEffect(() => {
    let alive = true;
    ask("GET").then(out => { if (alive) setMoves(out.moves || {}); }).catch(() => {});
    return () => { alive = false; };
  }, [config.id]);
  const move = async (s, key, value) => {
    const next = { ...(moves[s.id] || {}), [key]: value };
    setMoves(m => ({ ...m, [s.id]: next }));
    setSaid("Saving " + s.name + ".");
    try { await ask("POST", { id: s.id, move: next }); setSaid("Saved " + s.name + "."); }
    catch (e) { setSaid("Not saved. " + e.message); }
  };
  const weights = (file && file.weights) || WEIGHTS;
  return {
    file, students, byEmail, moves, said, move, weights, link: schedulingLinkOf(config),
    fin: (s) => finalOf(s, moves[s.id], weights),
    letters: (s) => lettersOf(s, moves[s.id]),
    notice: (s) => noticeOf(s, moves[s.id], weights, file && file.due),
  };
}

// Every overall letter as one bar, a block as wide as its count.
export function TaBar({ ta, students = ta.students }) {
  const counts = {};
  students.forEach(s => { const f = s.letters ? ta.fin(s) : "NS"; counts[f] = (counts[f] || 0) + 1; });
  return (
    <div className="ata-seg" role="img" aria-label="Overall grades by the rules">
      {[...LS, "NS"].filter(l => counts[l]).map(l => <div key={l} className={"ata-" + tone(l === "NS" ? "" : l)} style={{ flex: counts[l] + " 1 0" }}>{l} {counts[l]}</div>)}
    </div>
  );
}

// The four part letters in a line, for a row of the review.
export function TaParts({ ta, s }) {
  if (!s || !s.letters) return null;
  const c = ta.letters(s);
  return (
    <span className="ata-parts">
      {PARTS.map(([k, t]) => <span key={k} className="ata-part">{t} <Chip l={c[k]} /></span>)}
      {s.hoursLate > 0.5 && c.late !== "none" ? <span className="pt-gpill late">{c.late === "one" ? "Late, one letter down" : "Late, two letters down"}</span> : null}
    </span>
  );
}

// Directions and Work as the student reads them, said from what the proposal
// holds. Sound and Storytelling are written for each student and come in as
// `say` (scripts/comm3-audio-story-notes-push.mjs).
const dirSay = (s) => {
  const n = s.sources ? s.sources.count : 2, short = s.secs < 180, out = [];
  if (short) out.push("The directions asked for at least three minutes, and your story runs " + mmss(s.secs) + ".");
  if (n < 2) out.push("The directions asked for sources that count: academic work, news reporting, a record, or a person. Your story has " + (n ? "one." : "none."));
  return out.length ? out : ["Everything I asked for is here."];
};
const PRE_SAY = { Complete: "Your pre-production was in on time", "Late but complete": "Your pre-production came in late", "Not quite": "Your pre-production was missing a piece", Incomplete: "Your pre-production was incomplete", "Not submitted": "You didn't turn in pre-production" };
const workSay = (s) => {
  const r = s.reviews || 0;
  return [(PRE_SAY[s.pre] || "Your pre-production: " + s.pre) + ", and " + (r >= 5 ? "you reviewed " + r + " classmates' stories." : r > 0 ? "you reviewed " + r + " classmates' " + (r === 1 ? "story" : "stories") + ". I asked for 5." : "you didn't review any classmates' stories. I asked for 5.")];
};
// The comment a student will read. Andrew, 2026-12-01: "i want it to start
// with: things i liked (and keep each one pretty brief) and things I'll
// encourage you to work on (and then list some in my language, all
// encouraging)." Then the explanation when the overall was lowered, and the
// four parts, each with its letter. `say.liked` and `say.work` come from
// scripts/comm3-audio-story-opens-push.mjs.
// The explanation is headed Flags and set in a tinted box. Andrew, 2026-12-01,
// of late work and no pre-production: "yeah i do want those to stand out."
// It stays under the two lists, since he also asked that a comment start
// with what he liked.
function Comment({ s, c, notice, say, link, brief = false }) {
  // Sound and Storytelling show their letters alone. The paragraphs that sat
  // here (say.sound, say.story) were Claude's own read of each story written
  // in his voice. Andrew, 2026-12-01, of one of them: "how did you come up
  // with this", after "the things i liked should be less of your
  // interpretation and more of what my rules are." They are still in the
  // read file and are no longer shown.
  const lines = { sound: [], story: [], dir: dirSay(s), work: workSay(s) };
  return (
    <div className="ata-note">
      {/* The explanation leads when a grade was lowered. Andrew, 2026-12-01:
          "the whole red section of, like, flags ... Here is an explanation of
          your grade ... I want you to put that up top for students who have
          flags." */}
      {notice ? <div className="ata-flagged"><h4 className="ata-h4 ata-flagh">Flags</h4><p>{NOTICE_OPEN}</p>{notice.map(x => <div key={x.h}><h4 className="ata-h4 ata-flagp">{x.h}</h4><p>{x.text}</p></div>)}</div> : null}
      {/* His own words about this story, as a block ahead of the lists. Andrew,
          2026-12-01: "you need to give a larger block of info up top, don't leave
          everything for the bullet points. also, change all bullet points to
          number lists." */}
      {say && say.top ? String(say.top).split("\n\n").map(x => <p key={x}>{x}</p>) : null}
      {say && say.liked && say.liked.length ? <div><h4 className="ata-h4">Things I liked</h4><ol className="ata-ul">{say.liked.map(x => <li key={x}>{x}</li>)}</ol></div> : null}
      {say && say.work && say.work.length ? <div><h4 className="ata-h4">Things I'll encourage you to work on</h4><ol className="ata-ul">{say.work.map(x => <li key={x}>{x}</li>)}</ol></div> : null}
      {brief ? null : PARTS.map(([k, t]) => <div key={k}><h4 className="ata-h4">{t}: {c[k]}</h4>{lines[k].map(x => <p key={x}>{x}</p>)}</div>)}
      {notice ? <p><a className="pt-focus" href={link}>Meet with me</a></p> : null}
    </div>
  );
}

// The comment on a student's row of the review list, so every comment can be
// read down one page. Andrew, 2026-12-01, of the list: "yeah i want to see
// all comments, i don't see that here." The two lists and the explanation;
// the four letters are already on the row, and the card has the whole comment.
export function TaComment({ ta, s, say = null }) {
  if (!s || !s.letters || !say || !(say.liked || []).length) return null;
  return <Comment s={s} c={ta.letters(s)} notice={ta.notice(s)} say={say} link={ta.link} brief />;
}

// One student's grade on their card of the review. Andrew, 2026-12-01: "what
// is the overall grade, and what are the flags for me to pay attention to,
// and then show me what their comment will look like." So those three come
// first, in that order, with the four letters and the late lowering beside
// the overall (each his to change). The reasons for each letter and what is
// around the story sit folded under them.
export function TaCard({ ta, s, say = null }) {
  if (!s) return null;
  // The proposal's late flag was written before he settled two letters past
  // one day; the line about waiting on his ruling is dropped here.
  const all = [...(s.need || []), ...(s.flags || [])].map(x => x.replace(" Shown at one letter down until you rule.", ""));
  const flags = <div><h4 className="ata-h4">Flags</h4>{all.length ? <ol className="ata-ul">{all.map(x => <li key={x}>{x}</li>)}</ol> : <p className="ata-hd">None.</p>}</div>;
  if (s.none || !s.letters) {
    return (
      <div className="ata-card">
        <div className="ata-top"><Grade l="" size="huge" /><p className="ata-hd">No audio story. Pre-production: {s.pre}. Reviews of classmates: {s.reviews}. Visual story: {s.visual.grade}, {s.visual.handed}.</p></div>
        {flags}
      </div>
    );
  }
  const c = ta.letters(s), notice = ta.notice(s);
  return (
    <div className="ata-card">
      <div className="ata-top">
        <Grade l={ta.fin(s)} size="huge" />
        <div className="ata-parts">
          {PARTS.map(([k, t]) => (
            <label key={k} className="ata-part">{t}
              <select className={"ata-l ata-pick pt-focus ata-" + tone(c[k]) + (c[k] !== s.letters[k] ? " moved" : "")} value={c[k]} onChange={e => ta.move(s, k, e.target.value)}>
                {lettersFor(k).map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </label>
          ))}
          <label className="ata-part">Overall
            <select className={"ata-late pt-focus" + ((ta.moves[s.id] || {}).overall ? " moved" : "")} value={(ta.moves[s.id] || {}).overall || ""} onChange={e => ta.move(s, "overall", e.target.value)}>
              <option value="">From the parts</option>
              {LS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </label>
          {s.hoursLate > 0.5 ? (
            <label className="ata-part">Late
              <select className="ata-late pt-focus" value={c.late} onChange={e => ta.move(s, "late", e.target.value)}>
                {LATE.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            </label>
          ) : null}
          <span className="ata-said" role="status">{ta.said}</span>
        </div>
      </div>
      {flags}
      <div><h4 className="ata-h4">Comment</h4><Comment s={s} c={c} notice={notice} say={say} link={ta.link} /></div>
      <details className="aic-fold">
      <summary className="pt-focus">Behind the grade</summary>
      <div className="ata-detail ata-in">
        {PARTS.map(([k, t]) => <div key={k}><h4 className="ata-h4"><Chip l={c[k]} />{t}</h4>{s.why[k].map(x => <p key={x}>{x}</p>)}</div>)}
        <div>
          <h4 className="ata-h4">Around the story</h4>
          <p>Handed in {s.handed}{s.replaced ? ", file replaced " + s.replaced : ""}.</p>
          <p>Pre-production: {s.pre}.</p>
          <p>Reviews of classmates: {s.reviews}{s.heard.length ? ". Share of each story played: " + s.heard.map(x => (x == null ? "no record" : x + "%")).join(", ") : ""}.</p>
          <p>Visual story: {s.visual.grade}, {s.visual.handed}.</p>
          {s.read && s.read.style && STYLE_SAY[s.read.style.level] ? <p>Writing: {STYLE_SAY[s.read.style.level]}.</p> : null}
        </div>
        <div>
          <h4 className="ata-h4">Classmates on sound</h4>
          {s.peerN ? (
            <>
              <div className="ata-seg ata-mini">{SOUND_KEYS.filter(([k]) => s.peerCnt[k]).map(([k, t, tn]) => <div key={k} className={"ata-" + tn} style={{ flex: s.peerCnt[k] + " 1 0" }}>{t} {s.peerCnt[k]}</div>)}</div>
              <p>Average {s.peer.toFixed(1)} of 4 from {s.peerN}.</p>
            </>
          ) : <p>No ratings.</p>}
        </div>
      </div>
      </details>
    </div>
  );
}

// The tables under the list: the calls that are his, the watch group, the
// other flags, the sound question and the rules.
export function TaNeeds({ ta, students = ta.students, onPick }) {
  const rows = students.flatMap(s => s.need.map((t, i) => <tr key={s.id + i}><td className="ata-nm">{i ? null : <NameBtn s={s} onPick={onPick} />}</td><td>{t}</td></tr>));
  if (!rows.length) return null;
  return (
    <section className="ata-sec">
      <h2 className="ata-h">Needs his call</h2>
      <div className="ata-scroll"><table className="ata-t"><tbody>{rows}</tbody></table></div>
    </section>
  );
}
export function TaWatch({ ta, students = ta.students, onPick }) {
  const watch = students.filter(s => s.group.length).sort((x, y) => (y.group.includes("named") - x.group.includes("named")) || x.name.localeCompare(y.name));
  if (!watch.length) return null;
  return (
    <section className="ata-sec">
      <h2 className="ata-h">Sofie Collet, Whitaker Tollmann and the visual story late group</h2>
      <div className="ata-scroll"><table className="ata-t">
        <thead><tr><th>Student</th><th>Visual story</th><th>Audio story</th><th>Pre-production</th><th>Reviews</th><th>Writing</th><th>Proposed</th></tr></thead>
        <tbody>
          {watch.map(s => (
            <tr key={s.id}>
              <td className="ata-nm"><NameBtn s={s} onPick={onPick} /></td>
              <td>{s.group.includes("visual") ? s.visual.grade + ", " + s.visual.handed : s.visual.grade + ", on time"}</td>
              <td>{s.none ? "No audio" : s.handed + (s.hoursLate > 0.5 ? ", late" : "") + (s.replaced ? ", file replaced " + s.replaced : "")}</td>
              <td>{s.pre}</td>
              <td>{s.reviews}</td>
              <td>{s.none ? "" : STYLE_SAY[s.read.style?.level] || ""}</td>
              <td><Chip l={s.none ? "" : ta.fin(s)} /></td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </section>
  );
}
export function TaFlags({ students, onPick }) {
  const rows = students.flatMap(s => s.flags.map((t, i) => <tr key={s.id + i}><td className="ata-nm">{i ? null : <NameBtn s={s} onPick={onPick} />}</td><td>{t}</td></tr>));
  if (!rows.length) return null;
  return (
    <section className="ata-sec">
      <h2 className="ata-h">Other flags</h2>
      <div className="ata-scroll"><table className="ata-t"><tbody>{rows}</tbody></table></div>
    </section>
  );
}
export function TaSound({ students, onPick }) {
  return (
    <section className="ata-sec">
      <p className="ata-q">How was the sound quality?</p>
      <div className="ata-scroll"><table className="ata-t">
        <thead><tr><th>Student</th><th>{SOUND_KEYS.map(([k, t, c]) => <span key={k} className={"ata-l ata-key ata-" + c}>{t}</span>)}</th><th>Average</th></tr></thead>
        <tbody>
          {students.filter(s => s.letters).sort((x, y) => (x.peer || 9) - (y.peer || 9)).map(s => (
            <tr key={s.id}>
              <td className="ata-nm"><NameBtn s={s} onPick={onPick} /></td>
              <td>{s.peerN ? <div className="ata-seg ata-mini">{SOUND_KEYS.filter(([k]) => s.peerCnt[k]).map(([k, t, c]) => <div key={k} className={"ata-" + c} title={t} style={{ flex: s.peerCnt[k] + " 1 0" }}>{s.peerCnt[k]}</div>)}</div> : "No ratings"}</td>
              <td>{s.peerN ? s.peer.toFixed(1) : ""}</td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </section>
  );
}
export function TaRules({ ta }) {
  return (
    <section className="ata-sec">
      <h2 className="ata-h">Rules</h2>
      <ol className="ata-ul">{[weightsSay(ta.weights), ...RULES].map(t => <li key={t}>{t}</li>)}</ol>
    </section>
  );
}
export { LS as TA_LETTERS };

export function AudioStoryTA({ config }) {
  const file = useInstructorRead(config, "audio-story-ta");
  const [moves, setMoves] = useState({});
  const [said, setSaid] = useState("");
  const [sort, setSort] = useState("need");
  const [show, setShow] = useState("all");
  const [who, setWho] = useState("");
  const students = useMemo(() => (file && Array.isArray(file.students) ? file.students : []), [file]);

  const ask = async (method, body) => {
    const pin = savedPin();
    const r = await fetch("/api/sitdown-sheet?sheet=audio-story-moves&class=" + encodeURIComponent(config.id) + (pin ? "&pin=" + encodeURIComponent(pin) : ""), { method, headers: { "Content-Type": "application/json", ...(await authHeaders()) }, body: body ? JSON.stringify(body) : undefined });
    const out = await r.json().catch(() => null);
    if (!r.ok || !out || !out.ok) throw new Error((out && out.error) || "The server said " + r.status + ".");
    return out;
  };
  useEffect(() => {
    let alive = true;
    ask("GET").then(out => { if (alive) setMoves(out.moves || {}); }).catch(() => {});
    return () => { alive = false; };
  }, [config.id]);

  const move = async (s, key, value) => {
    const next = { ...(moves[s.id] || {}), [key]: value };
    setMoves(m => ({ ...m, [s.id]: next }));
    setSaid("Saving " + s.name + ".");
    try { await ask("POST", { id: s.id, move: next }); setSaid("Saved " + s.name + "."); }
    catch (e) { setSaid("Not saved. " + e.message); }
  };
  const open = (id) => { setWho(id); setTimeout(() => { const el = document.getElementById("ata-detail"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 0); };
  const Name = ({ s }) => <button type="button" className="ata-name pt-focus" onClick={() => open(s.id)}>{s.name}</button>;

  if (file === undefined) return <Shell config={config}><p className="ata-p">Loading the proposal.</p></Shell>;
  if (!file) return <Shell config={config}><p className="ata-p">No proposal is written for this class yet.</p></Shell>;

  const weights = file.weights || WEIGHTS;
  const fin = (s) => finalOf(s, moves[s.id], weights);
  const link = schedulingLinkOf(config);
  const notice = (s) => noticeOf(s, moves[s.id], weights, file.due);
  const counts = {};
  students.forEach(s => { const f = s.letters ? fin(s) : "NS"; counts[f] = (counts[f] || 0) + 1; });
  const watch = students.filter(s => s.group.length).sort((x, y) => (y.group.includes("named") - x.group.includes("named")) || x.name.localeCompare(y.name));
  const shown = students.filter(s => show === "all" || (show === "late" && s.letters && s.hoursLate > 0.5) || (show === "watch" && s.group.length) || (show === "moved" && moves[s.id]));
  const rank = (s) => sort === "name" ? s.name : sort === "need" ? -(s.need.length * 10 + s.flags.length) : sort === "peer" ? -(s.peer || 0) : !s.letters ? 99 : sort === "final" ? LS.indexOf(fin(s)) : LS.indexOf(lettersOf(s, moves[s.id])[sort]);
  shown.sort((x, y) => { const a = rank(x), b = rank(y); return a < b ? -1 : a > b ? 1 : x.name.localeCompare(y.name); });
  const picked = students.find(s => s.id === who);
  const Th = ({ k, children }) => <th><button type="button" className="ata-th pt-focus" onClick={() => setSort(k)}>{children}</button></th>;

  return (
    <Shell config={config}>
      <style>{CSS}</style>
      <header>
        <h1 className="pt-h1">Audio story, TA mode</h1>
        <div className="ata-seg" role="img" aria-label="Proposed overall grades">
          {[...LS, "NS"].filter(l => counts[l]).map(l => <div key={l} className={"ata-" + tone(l === "NS" ? "" : l)} style={{ flex: counts[l] + " 1 0" }}>{l} {counts[l]}</div>)}
        </div>
      </header>

      <section className="ata-sec">
        <h2 className="ata-h">Needs his call</h2>
        <div className="ata-scroll"><table className="ata-t"><tbody>
          {students.flatMap(s => s.need.map((t, i) => <tr key={s.id + i}><td className="ata-nm">{i ? null : <Name s={s} />}</td><td>{t}</td></tr>))}
        </tbody></table></div>
      </section>

      <section className="ata-sec">
        <h2 className="ata-h">Sofie Collet, Whitaker Tollmann and the visual story late group</h2>
        <div className="ata-scroll"><table className="ata-t">
          <thead><tr><th>Student</th><th>Visual story</th><th>Audio story</th><th>Pre-production</th><th>Reviews</th><th>Writing</th><th>Proposed</th></tr></thead>
          <tbody>
            {watch.map(s => (
              <tr key={s.id}>
                <td className="ata-nm"><Name s={s} /></td>
                <td>{s.group.includes("visual") ? s.visual.grade + ", " + s.visual.handed : s.visual.grade + ", on time"}</td>
                <td>{s.none ? "No audio" : s.handed + (s.hoursLate > 0.5 ? ", late" : "") + (s.replaced ? ", file replaced " + s.replaced : "")}</td>
                <td>{s.pre}</td>
                <td>{s.reviews}</td>
                <td>{s.none ? "" : STYLE_SAY[s.read.style?.level] || ""}</td>
                <td><Chip l={s.none ? "" : fin(s)} /></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </section>

      <section className="ata-sec">
        <h2 className="ata-h">Everyone</h2>
        <div className="ata-pills">
          {[["all", "Everyone"], ["watch", "Watch group"], ["late", "Late"], ["moved", "Moved"]].map(([k, t]) => <button key={k} type="button" className="ata-pill pt-focus" aria-pressed={show === k} onClick={() => setShow(k)}>{t}</button>)}
          <span className="ata-said" role="status">{said}</span>
        </div>
        <div className="ata-scroll"><table className="ata-t">
          <thead><tr><Th k="name">Student</Th>{PARTS.map(([k, t]) => <Th key={k} k={k}>{t}</Th>)}<Th k="peer">Classmates on sound</Th><th>Late</th><Th k="final">Overall</Th></tr></thead>
          <tbody>
            {shown.map(s => {
              if (!s.letters) return <tr key={s.id} className={s.id === who ? "on" : ""}><td className="ata-nm"><Name s={s} /></td><td colSpan={6}>Not submitted</td><td><Chip l="" /></td></tr>;
              const c = lettersOf(s, moves[s.id]);
              return (
                <tr key={s.id} className={s.id === who ? "on" : ""}>
                  <td className="ata-nm"><Name s={s} /></td>
                  {PARTS.map(([k, t]) => (
                    <td key={k}>
                      <select className={"ata-l ata-pick pt-focus ata-" + tone(c[k]) + (c[k] !== s.letters[k] ? " moved" : "")} aria-label={t + " for " + s.name} value={c[k]} onChange={e => move(s, k, e.target.value)}>
                        {LS.map(l => <option key={l} value={l}>{l}</option>)}
                      </select>
                    </td>
                  ))}
                  <td>{s.peer ? <span className="ata-bar"><i style={{ width: Math.round(s.peer / 4 * 90) }} />{s.peer.toFixed(1)} from {s.peerN}</span> : "none"}</td>
                  <td>{s.hoursLate > 0.5 ? (
                    <select className="ata-late pt-focus" aria-label={"Late penalty for " + s.name} value={c.late} onChange={e => move(s, "late", e.target.value)}>
                      {LATE.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                    </select>
                  ) : null}</td>
                  <td><Chip l={fin(s)} /></td>
                </tr>
              );
            })}
          </tbody>
        </table></div>
      </section>

      {picked ? <Detail s={picked} c={picked.letters ? lettersOf(picked, moves[picked.id]) : null} notice={notice(picked)} link={link} /> : null}

      <section className="ata-sec">
        <h2 className="ata-h">Grade explanations</h2>
        {students.filter(s => notice(s)).sort((x, y) => x.name.localeCompare(y.name)).map(s => (
          <div key={s.id} className="ata-noterow"><h3 className="ata-h3"><Name s={s} /> <Chip l={fin(s)} /></h3><Notice parts={notice(s)} link={link} /></div>
        ))}
      </section>

      <section className="ata-sec">
        <h2 className="ata-h">Other flags</h2>
        <div className="ata-scroll"><table className="ata-t"><tbody>
          {students.flatMap(s => s.flags.map((t, i) => <tr key={s.id + i}><td className="ata-nm">{i ? null : <Name s={s} />}</td><td>{t}</td></tr>))}
        </tbody></table></div>
      </section>

      <section className="ata-sec">
        <p className="ata-q">How was the sound quality?</p>
        <div className="ata-scroll"><table className="ata-t">
          <thead><tr><th>Student</th><th>{SOUND_KEYS.map(([k, t, c]) => <span key={k} className={"ata-l ata-key ata-" + c}>{t}</span>)}</th><th>Average</th></tr></thead>
          <tbody>
            {students.filter(s => s.letters).sort((x, y) => (x.peer || 9) - (y.peer || 9)).map(s => (
              <tr key={s.id}>
                <td className="ata-nm"><Name s={s} /></td>
                <td>{s.peerN ? <div className="ata-seg ata-mini">{SOUND_KEYS.filter(([k]) => s.peerCnt[k]).map(([k, t, c]) => <div key={k} className={"ata-" + c} title={t} style={{ flex: s.peerCnt[k] + " 1 0" }}>{s.peerCnt[k]}</div>)}</div> : "No ratings"}</td>
                <td>{s.peerN ? s.peer.toFixed(1) : ""}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </section>

      <section className="ata-sec">
        <h2 className="ata-h">Rules</h2>
        <ol className="ata-ul">{[weightsSay(weights), ...RULES].map(t => <li key={t}>{t}</li>)}</ol>
      </section>
    </Shell>
  );
}

function Detail({ s, c, notice, link }) {
  const all = [...s.need, ...s.flags];
  const flags = all.length ? <div><h4 className="ata-h4">Flags</h4><ol className="ata-ul">{all.map(x => <li key={x}>{x}</li>)}</ol></div> : null;
  if (s.none) {
    return (
      <section id="ata-detail" className="ata-detail">
        <h3 className="ata-h3">{s.name}</h3>
        <p className="ata-hd">No audio story. Pre-production: {s.pre}. Reviews of classmates: {s.reviews}. Visual story: {s.visual.grade}, {s.visual.handed}.</p>
        {flags}
      </section>
    );
  }
  const r = s.read;
  const part = (t, o) => <p><strong>{t}{o.kind ? ", " + o.kind : ""}: {{ meets: "meets", partly: "partly", not: "not there" }[o.verdict]}{o.at ? ", " + o.at : ""}. </strong>{o.quote ? <q>{o.quote}</q> : null}</p>;
  return (
    <section id="ata-detail" className="ata-detail">
      <h3 className="ata-h3">{s.name}</h3>
      <p className="ata-hd"><strong>{s.headline.trim()}</strong>. {mmss(s.secs)}, handed in {s.handed}. <a className="pt-focus" href={"?review&st=" + encodeURIComponent(s.id)}>Open on the review page</a></p>
      {notice ? <div className="ata-wide"><h4 className="ata-h4">Grade explanation</h4><Notice parts={notice} link={link} /></div> : null}
      {PARTS.map(([k, t]) => <div key={k}><h4 className="ata-h4"><Chip l={c[k]} />{t}</h4>{s.why[k].map(x => <p key={x}>{x}</p>)}</div>)}
      <div><h4 className="ata-h4">The read</h4><p>{r.summary}</p>{part("Opener", r.opener)}{part("Thesis", r.thesis)}{part("Closer", r.closer)}</div>
      <div><h4 className="ata-h4">Reporting</h4><p><strong>Interview. </strong>{r.interview.say}</p><p><strong>Structure. </strong>{r.structure.say}</p><p><strong>New information. </strong>{r.news.say}</p><p>{r.gaps}</p></div>
      {r.style ? <div><h4 className="ata-h4">{STYLE_SAY[r.style.level]}</h4><p>{r.style.say}</p>{(r.style.quotes || []).map(x => <p key={x}><q>{x}</q></p>)}</div> : null}
      <div>
        <h4 className="ata-h4">Around the story</h4>
        <p>Pre-production: {s.pre}.</p>
        <p>Reviews of classmates: {s.reviews}{s.heard.length ? ". Share of each story played: " + s.heard.map(x => (x == null ? "no record" : x + "%")).join(", ") : ""}.</p>
        <p>Visual story: {s.visual.grade}, {s.visual.handed}.</p>
      </div>
      {flags}
    </section>
  );
}

const T = TOKENS.TEXT, S = TOKENS.SURFACE, L = TOKENS.LINE, ST = TOKENS.STATE;
const CSS = `
.ata-p{font-size:17px;margin:0}
.ata-sec{margin-top:40px;min-width:0}
.ata-h{font-family:${TOKENS.FONT.label};font-size:14px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;margin:0 0 10px;padding-bottom:8px;border-bottom:3px solid ${T.primary};color:${T.primary}}
.ata-seg{display:flex;gap:2px;height:44px;margin-top:16px}
.ata-seg div{display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;color:${S.page};min-width:0;overflow:hidden;white-space:nowrap}
.ata-mini{height:22px;margin:0;min-width:220px}
.ata-scroll{overflow-x:auto}
.ata-t{border-collapse:collapse;width:100%;font-size:16px;font-variant-numeric:tabular-nums;color:${T.primary}}
.ata-t th{font-family:${TOKENS.FONT.label};font-size:12px;letter-spacing:.08em;text-transform:uppercase;text-align:left;padding:8px 10px 8px 0;border-bottom:1px solid ${T.primary};vertical-align:bottom}
.ata-t td{padding:9px 10px 9px 0;border-bottom:1px solid ${L.soft};vertical-align:top}
.ata-t tr.on td{background:${S.sunk}}
.ata-nm{font-weight:600;white-space:nowrap}
.ata-name,.ata-th{font:inherit;letter-spacing:inherit;text-transform:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:left;text-decoration:underline;text-underline-offset:3px}
.ata-l{display:inline-block;min-width:38px;text-align:center;font-weight:700;font-size:15px;color:${S.page};padding:3px 6px;border-radius:4px}
.ata-key{margin-right:6px;font-size:12px;letter-spacing:0;text-transform:none}
.ata-pick{appearance:none;-webkit-appearance:none;border:0;cursor:pointer;min-width:46px;text-align-last:center;font-family:inherit}
.ata-pick.moved{outline:3px solid ${T.primary};outline-offset:1px}
.ata-a{background:${ST.ok}}.ata-b{background:var(--ca-accent-ink)}.ata-c{background:${ST.warn}}.ata-d{background:${ST.late}}.ata-n{background:${T.secondary}}
.ata-late{font-family:inherit;font-weight:600;font-size:14px;color:${T.primary};background:${S.sunk};border:1px solid ${L.strong};border-radius:4px;padding:3px 4px}
.ata-bar{display:flex;align-items:center;gap:8px;min-width:130px}
.ata-bar i{display:block;height:8px;background:${T.primary};border-radius:1px}
.ata-pills{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px}
.ata-pill{font-family:inherit;font-weight:600;font-size:15px;color:${T.primary};background:${S.sunk};border:1px solid ${L.strong};border-radius:999px;min-height:36px;padding:0 14px;cursor:pointer}
.ata-pill[aria-pressed="true"]{background:${T.primary};color:${S.page};border-color:${T.primary}}
.ata-said{font-size:15px;font-weight:600;color:${T.primary}}
.ata-detail{margin-top:28px;border-top:3px solid ${T.primary};padding-top:16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:22px 36px;font-size:16px;line-height:1.45;color:${T.primary}}
.ata-detail>*{min-width:0}
.ata-detail p{margin:0 0 8px}
.ata-h3{font-family:var(--pt-serif);font-size:30px;font-weight:500;margin:0;line-height:1.05;grid-column:1/-1}
.ata-hd{grid-column:1/-1;font-size:18px}
.ata-wide{grid-column:1/-1}
.ata-note{max-width:720px;font-size:16px;line-height:1.5;color:${T.primary};border-left:3px solid ${L.strong};padding-left:16px}
.ata-flagged{background:color-mix(in srgb,${ST.late} 9%,transparent);border-left:5px solid ${ST.late};border-radius:8px;padding:14px 18px 6px}
.ata-flagged .ata-flagh{color:${ST.late};font-size:15px;margin-bottom:8px}.ata-flagged .ata-flagp{font-size:15px;font-weight:700;color:${T.primary};margin-top:4px}
.ata-rowmain{flex:1;min-width:0;display:flex;flex-direction:column;gap:12px}.ata-rowmain .ata-note{margin:0 0 4px}
.ata-note p{margin:0 0 12px}.ata-note>div{margin:0 0 16px}.ata-note .ata-ul{margin-top:4px}.ata-note a{color:var(--ca-accent-ink);font-weight:600}
.ata-noterow{margin:0 0 30px}.ata-noterow .ata-h3{display:flex;gap:10px;align-items:center;margin:0 0 10px}
.ata-hd a{color:var(--ca-accent-ink);font-weight:600}
.ata-h4{font-family:${TOKENS.FONT.label};font-size:13px;letter-spacing:.08em;text-transform:uppercase;margin:0 0 6px;display:flex;gap:10px;align-items:center}
.ata-q{font-family:var(--pt-serif);font-size:28px;font-weight:500;margin:0 0 12px;line-height:1.1;color:${T.primary}}
.ata-ul{margin:0;padding-left:26px;font-size:16px;line-height:1.45;color:${T.primary}}
.ata-ul li{margin:2px 0}
.ata-big{font-size:24px;min-width:60px;padding:6px 10px;border-radius:10px}
.ata-huge{font-size:44px;min-width:104px;padding:10px 16px;border-radius:16px;line-height:1.1}
.ata-card{display:flex;flex-direction:column;gap:18px;min-width:0;color:${T.primary}}
.ata-top{display:flex;flex-wrap:wrap;align-items:center;gap:16px 24px}
.ata-top .ata-hd{margin:0;flex:1 1 300px}
.ata-parts{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px}
.ata-part{display:inline-flex;align-items:center;gap:6px;font-size:15px;font-weight:600;color:${T.primary}}
.ata-in{margin-top:0;border-top:0;padding-top:0}
.ata-mini div{padding:0 6px}
.aic .ata-card select.ata-pick{color:${S.page}}
.aic .ata-card select.ata-pick option{color:${T.primary};background:${S.card}}
@media (max-width:640px){.ata-nm{white-space:normal}}
`;

export const TA_CSS = CSS;
