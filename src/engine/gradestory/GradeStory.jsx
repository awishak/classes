// /comm3/how-to-do-well: a visual story of the class's grades, for the projector.
//
// Andrew, 2026-12-01: "the takeaway is, if you just follow instructions and
// turn things in on time and do your work, you're probably doing pretty darn
// well in the class." And of the shape: a COMM 3 visual story, graphics down
// one column, "I don't need your text in between ... literally ask the
// question", with buttons that recolor the bars in two colors, did and did
// not. The headline is his.
//
// Everything drawn here is a count from data.json, written by
// scripts/comm3-grade-story-data.mjs. No names are in the file. The statement
// each chart answers is drawn inside the chart, at its top.

import { createContext, useContext, useEffect, useState } from "react";
import { authHeaders } from "../session.js";
import { savedPin } from "../../InstructorGate.jsx";

// The counts come from the private instructor bucket through
// /api/sitdown-sheet?sheet=grade-story, never from the repo, which is public.
// Every chart reads them from here.
const Counted = createContext(null);
const useCounts = () => useContext(Counted);

const LS = ["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "F"];
const PT = { A: 4, "A-": 3.7, "B+": 3.3, B: 3, "B-": 2.7, "C+": 2.3, C: 2, "C-": 1.7, "D+": 1.3, D: 1, F: 0 };
const total = (d) => d.reduce((a, b) => a + b, 0);
const avgOf = (d) => (total(d) ? d.reduce((a, c, i) => a + c * PT[LS[i]], 0) / total(d) : null);
const near = (x) => (x == null ? "" : LS.reduce((b, l) => (Math.abs(PT[l] - x) < Math.abs(PT[b] - x) ? l : b), "A"));
const people = (n) => n + (n === 1 ? " student" : " students");

// The five whole letters, each the sum of its signs.
const FIVE = [["A", ["A", "A-"]], ["B", ["B+", "B", "B-"]], ["C", ["C+", "C", "C-"]], ["D", ["D+", "D"]], ["F", ["F"]]];
const fold = (d, scale) => (scale === "five" ? FIVE.map(([, ls]) => ls.reduce((n, l) => n + d[LS.indexOf(l)], 0)) : d);
const namesOf = (scale) => (scale === "five" ? FIVE.map(f => f[0]) : LS);

const KIND = { audio: "Audio story grades", overall: "Overall grades so far", visual: "Visual story grades", s2: "Sit-Down 2 grades", guide: "Culture Guide grades", scout: "Scouting Report grades" };
// [row, the pill, the end of the statement]
const SPLITS = [
  ["ontime", "Late", "for on-time submissions versus late submissions"],
  ["pre", "No pre-production", "for pre-production marked Complete versus not Complete"],
  ["sources", "Fewer than two sources", "for stories with at least two sources versus fewer"],
  ["interview", "No interview", "for stories with an interview versus none"],
  ["reviews", "Fewer than five reviews", "for students who reviewed five classmates versus fewer"],
  ["all5", "All five", "for students who did all five versus students who missed at least one", "did"],
];

function Pills({ items, value, onPick, label }) {
  return (
    <div className="gs-pills" role="group" aria-label={label}>
      {items.map(([id, say]) => (
        <button key={String(id)} type="button" className={"gs-pill" + (value === id ? " on" : "")} aria-pressed={value === id} onClick={() => onPick(id)}>{say}</button>
      ))}
    </div>
  );
}

function Key({ items }) {
  return (
    <div className="gs-key">
      {items.map(([tone, say, d]) => (
        <span key={say} className="gs-key-item">
          <i className={"gs-sw gs-" + tone} />
          <b>{say}</b>
          <span>{people(total(d))}, average {near(avgOf(d))}</span>
        </span>
      ))}
    </div>
  );
}

// The spread of one grade, A to F, whole or split in two colors.
function Spread({ which, source, splits = SPLITS }) {
  const D = useCounts();
  const [scale, setScale] = useState("full");
  const [split, setSplit] = useState(null);
  const row = split ? D.rows.find(r => r.id === split) : null;
  const whole = D.all[which];
  // The group the pill names sits at the bottom of each bar in color, and the
  // rest sits above it, quiet. Andrew, 2026-12-01: "when something is late, it
  // should show on the bottom of each bar, and the rest should be less
  // highlighted." All five names the students who did, so they are the color.
  const focusDid = !!split && splits.find(s => s[0] === split)[3] === "did", tone = focusDid ? "gs-yes" : "gs-no";
  const focusOf = row ? (focusDid ? row.did : row.not)[which] : whole.map(() => 0), restOf = row ? (focusDid ? row.not : row.did)[which] : whole;
  const focus = fold(focusOf, scale), rest = fold(restOf, scale);
  const names = namesOf(scale), max = Math.max(...fold(whole, scale)), H = 340;
  const end = split ? splits.find(s => s[0] === split)[2] : "";
  return (
    <figure className="gs-fig">
      <div className="gs-panel">
        <h2 className="gs-q">{split ? KIND[which] + " " + end : "Distribution of " + (/^(s2|guide|scout)$/.test(which) ? KIND[which] : KIND[which].toLowerCase())}</h2>
        <div className="gs-controls">
          <Pills label="Split the bars" value={split} onPick={setSplit} items={[[null, "Everyone"], ...splits.map(s => [s[0], s[1]])]} />
          <Pills label="Letters" value={scale} onPick={setScale} items={[["full", "A, A-, B+"], ["five", "A, B, C, D, F"]]} />
        </div>
        <div className="gs-bars" style={{ height: H + 34 }}>
          {names.map((l, i) => {
            const a = focus[i], b = rest[i], n = a + b;
            return (
              <div key={l} className="gs-col">
                <span className="gs-n">{n || ""}</span>
                <div className={"gs-seg " + (row ? "gs-rest" : "gs-solo")} style={{ height: (b / max) * H }}>{row && b && (b / max) * H > 26 ? b : ""}</div>
                <div className={"gs-seg " + tone} style={{ height: (a / max) * H }}>{row && a && (a / max) * H > 26 ? a : ""}</div>
              </div>
            );
          })}
        </div>
        <div className="gs-axis">{names.map(l => <span key={l}>{l}</span>)}</div>
        {row
          ? <Key items={focusDid ? [["yes", row.yes, row.did[which]], ["rest", row.no, row.not[which]]] : [["no", row.no, row.not[which]], ["rest", row.yes, row.did[which]]]} />
          : <Key items={[["solo", "Everyone", whole]]} />}
      </div>
      <figcaption className="gs-src">Source: {source}</figcaption>
    </figure>
  );
}

// The average grade for students who did 5, 4, 3, 2 or 0 of the five. Andrew,
// 2026-12-01, of the first drawing: "makes no sense at all". The five were
// named under the chart, the bars had no scale, and a column stood empty. So
// the five are listed above the chart, every row says "of 5", and a count
// nobody had is left out. Then of bars rising to a grade: "i don't like grades
// moving to vertical ... grades always horizontal". So each row is its
// students as dots under the same letters as the first chart, A on the left.
const THE_FIVE = ["Story on time", "Pre-production Complete", "Two or more sources", "An interview of your own", "Five classmates reviewed"];
function ByFive({ which = "audio", list = THE_FIVE, title, source }) {
  const D = useCounts(), N = list.length;
  return (
    <figure className="gs-fig">
      <div className="gs-panel">
        <h2 className="gs-q">{title || "If you did all five of these, what is your average audio story grade?"}</h2>
        <ol className="gs-fivelist">{list.map(t => <li key={t}>{t}</li>)}</ol>
        <div className="gs-strips">
          <div className="gs-strip gs-strip-head">
            <span />
            <div className="gs-strip-cols">{LS.map(l => <span key={l} className="gs-strip-l">{l}</span>)}</div>
            <span className="gs-strip-avg-h">Average</span>
          </div>
          {D.five.filter(f => f.n).map(f => (
            <div key={f.of} className="gs-strip">
              <div className="gs-strip-say">
                <b>{f.of === N ? "All " + N : f.of === 0 ? "None" : f.of + " of " + N}</b>
                <span>{people(f.n)}</span>
              </div>
              <div className="gs-strip-cols">
                {f[which].map((n, i) => (
                  <div key={LS[i]} className="gs-strip-col">{Array.from({ length: n }, (_, k) => <i key={k} className={"gs-t" + (f.of === N ? 5 : f.of === 0 ? 0 : Math.max(1, Math.round((f.of / N) * 5)))} />)}</div>
                ))}
              </div>
              <span className="gs-strip-avg">{near(avgOf(f[which]))}</span>
            </div>
          ))}
        </div>
      </div>
      <figcaption className="gs-src">Source: {source || "COMM 3 gradebook, " + D.all.n + " audio story grades, both sections"}</figcaption>
    </figure>
  );
}

// The same drawing for any set of groups: a row a group, its students as dots
// under the letters, the average at the end. Tones run from green down to red.
const TONES = { 2: [5, 1], 3: [5, 3, 0], 4: [5, 4, 2, 0] };
// `choices` puts pills over the chart, each its own set of rows: [id, the pill,
// the rows, words added to the statement].
function Strips({ title, rows: given, choices, source, which = "audio" }) {
  const [pick, setPick] = useState(choices ? choices[0][0] : null);
  const chosen = choices ? choices.find(c => c[0] === pick) : null, rows = chosen ? chosen[2] : given;
  const live = rows.filter(r => r.n), tones = TONES[rows.length] || [5, 4, 3, 2, 0];
  return (
    <figure className="gs-fig">
      <div className="gs-panel">
        <h2 className="gs-q">{title}{chosen && chosen[3] ? ", " + chosen[3] : ""}</h2>
        {choices ? <div className="gs-controls"><Pills label="Which students" value={pick} onPick={setPick} items={choices.map(c => [c[0], c[1]])} /></div> : null}
        <div className="gs-strips">
          <div className="gs-strip gs-strip-head">
            <span />
            <div className="gs-strip-cols">{LS.map(l => <span key={l} className="gs-strip-l">{l}</span>)}</div>
            <span className="gs-strip-avg-h">Average</span>
          </div>
          {live.map(r => (
            <div key={r.label} className="gs-strip">
              <div className="gs-strip-say">
                <b className="gs-strip-b">{r.label}</b>
                <span>{people(r.n)}</span>
              </div>
              <div className="gs-strip-cols">
                {r[which].map((n, i) => (
                  <div key={LS[i]} className="gs-strip-col">{Array.from({ length: n }, (_, k) => <i key={k} className={"gs-t" + tones[rows.indexOf(r)]} />)}</div>
                ))}
              </div>
              <span className="gs-strip-avg">{near(avgOf(r[which]))}</span>
            </div>
          ))}
        </div>
      </div>
      <figcaption className="gs-src">Source: {source}</figcaption>
    </figure>
  );
}

const GROUPS = [["work", "The work"], ["story", "The story"], ["quarter", "The quarter"], ["who", "The class"]];
const noteOf = (D) => ({
  work: "COMM 3 gradebook, " + D.all.n + " audio story grades, both sections",
  story: "the 56 stories handed in. Opener, claim and closer are from a read of each transcript",
  quarter: "COMM 3 gradebook and the listening record. The hand-in row counts on-time stories only",
  who: "COMM 3 gradebook and student profiles",
  asked: "the notes released after pre-production, set against each final story. A row counts only the students asked for that thing who reviewed at least one classmate. Dynamism counts as done when a quarter or more of the story is not narration",
});

// One row a comparison: two dots on a line from F to A, and the bar between.
function Gaps({ only, title, which = "audio", groups = GROUPS, notes }) {
  const D = useCounts(), NOTE = notes || noteOf(D);
  const [picked, setGroup] = useState(groups[0][0]);
  const group = only || picked;
  const rows = D.rows.filter(r => r.group === group);
  // Andrew, 2026-12-01: "please flip third chart. start with A". A is on the left.
  const at = (x) => ((4 - x) / 4) * 100 + "%", wide = (x) => (x / 4) * 100 + "%";
  return (
    <figure className="gs-fig">
      <div className="gs-panel">
        <h2 className="gs-q">{title || "Difference between average audio story grades for students who did each thing and students who did not"}</h2>
        {only ? null : (
          <div className="gs-controls">
            <Pills label="Which comparisons" value={group} onPick={setGroup} items={groups} />
          </div>
        )}
        <div className="gs-gaps">
          <div className="gs-gap gs-gap-head">
            <span />
            <div className="gs-track">{["F", "D", "C", "B", "A"].map((l, i) => <span key={l} className="gs-tick" style={{ left: at(i) }}>{l}</span>).reverse()}</div>
          </div>
          {rows.map(r => {
            const y = avgOf(r.did[which]), n = avgOf(r.not[which]), lo = Math.min(y, n), hi = Math.max(y, n);
            const neutral = group === "who";
            return (
              <div key={r.id} className="gs-gap">
                <div className="gs-gap-say">
                  <span><i className={"gs-sw " + (neutral ? "gs-a" : "gs-yes")} /><b>{r.yes}</b> <em>{r.did.n}</em></span>
                  <span><i className={"gs-sw " + (neutral ? "gs-b" : "gs-no")} />{r.no} <em>{r.not.n}</em></span>
                </div>
                <div className="gs-track">
                  {[0, 1, 2, 3, 4].map(i => <span key={i} className="gs-grid" style={{ left: at(i) }} />)}
                  <span className="gs-link" style={{ left: at(hi), width: wide(hi - lo) }} />
                  <span className={"gs-dot " + (neutral ? "gs-b" : "gs-no")} style={{ left: at(n) }}><u className={n <= y ? "r" : "l"}>{near(n)}</u></span>
                  <span className={"gs-dot " + (neutral ? "gs-a" : "gs-yes")} style={{ left: at(y) }}><u className={y < n ? "r" : "l"}>{near(y)}</u></span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <figcaption className="gs-src">Source: {NOTE[group]}</figcaption>
    </figure>
  );
}

// How many students did a thing, as squares out of the class, and their grade.
function Counts({ which = "audio", title, list, source }) {
  const D = useCounts(), all = D.everyone.n;
  return (
    <figure className="gs-fig">
      <div className="gs-panel">
        <h2 className="gs-q">{title || "How many students did the work, and their average audio story grade"}</h2>
        <div className="gs-counts">
          {D.counts.map(c => {
            const a = avgOf(c[which]), tone = a >= 2.5 ? "gs-yes" : "gs-no";
            return (
              <div key={c.label} className="gs-count">
                <b className="gs-count-say">{c.label}</b>
                <div className="gs-units">{Array.from({ length: all }, (_, i) => <i key={i} className={i < c.n ? tone : "gs-off"} />)}</div>
                <span className="gs-count-n">{c.n} of {all}</span>
                <span className={"gs-count-l " + tone}>{near(a)}</span>
              </div>
            );
          })}
        </div>
        <p className="gs-list">{list || "The eight smaller challenges: four exercises, two pre-productions, audio story ideas, final project preferences. Complete means all there and on time."}</p>
      </div>
      <figcaption className="gs-src">Source: {source || "COMM 3 gradebook, " + all + " students, both sections"}</figcaption>
    </figure>
  );
}

// When each story came in against the letter it got. Andrew, 2026-12-01:
// "scatter plot with time submitted and grades on audio story and visual
// story. put them all together on one chart and let me toggle. time should go
// down." Letters run across, A on the left; time runs down, early at the top,
// the deadline a line, late under it. The time scale is squeezed (a log of
// the hours each way) so a story a minute early and a story two weeks late
// both fit.
const squeeze = (h) => Math.sign(h) * Math.log10(1 + Math.abs(h));
const WHENS = [[-168, "1 week early"], [-24, "1 day early"], [-6, "6 hours early"], [-1, "1 hour early"], [0, "Deadline"], [1, "1 hour late"], [6, "6 hours late"], [24, "1 day late"], [168, "1 week late"], [504, "3 weeks late"]];
const STORIES_3 = [["audio", "Audio story"], ["visual", "Visual story"]];
// A steady nudge sideways inside a letter's column, so dots do not stack.
const nudge = (i, k) => (((i * 37 + k * 17) % 21) / 20 - 0.5) * 0.66;
function Scatter({ stories: STORIES = STORIES_3, what = "stories", source, proper = false }) {
  const D = useCounts();
  const [show, setShow] = useState("both");
  const H = 720, lo = squeeze(-330), hi = squeeze(900);
  const y = (h) => ((squeeze(h) - lo) / (hi - lo)) * 100 + "%";
  const x = (l, i, k) => ((LS.indexOf(l) + 0.5 + nudge(i, k)) / LS.length) * 100 + "%";
  const late = (k) => D.scatter[k].filter(p => p[1] > 0.5).length;
  return (
    <figure className="gs-fig">
      <div className="gs-panel">
        <h2 className="gs-q">Time submitted and grade, {(show === "both" ? STORIES : STORIES.filter(st => st[0] === show)).map(st => (proper ? st[1] : st[1].charAt(0).toLowerCase() + st[1].slice(1))).join(" and ")}</h2>
        <div className="gs-controls">
          <Pills label="Which story" value={show} onPick={setShow} items={[["both", "Both"], ...STORIES]} />
        </div>
        <div className="gs-sc">
          <div className="gs-sc-head"><span /><div className="gs-strip-cols">{LS.map(l => <span key={l} className="gs-strip-l">{l}</span>)}</div></div>
          <div className="gs-sc-body" style={{ height: H }}>
            <div className="gs-sc-times">{WHENS.map(([h, say]) => <span key={h} className={h === 0 ? "due" : ""} style={{ top: y(h) }}>{say}</span>)}</div>
            <div className="gs-sc-plot">
              <span className="gs-sc-late" style={{ top: y(0) }} />
              {WHENS.map(([h]) => <span key={h} className={"gs-sc-line" + (h === 0 ? " due" : "")} style={{ top: y(h) }} />)}
              {LS.slice(1).map((l, i) => <span key={l} className="gs-sc-vline" style={{ left: ((i + 1) / LS.length) * 100 + "%" }} />)}
              {STORIES.map(([k], n) => D.scatter[k].map((p, i) => (
                <i key={k + i} className={"gs-sc-dot gs-sc-" + n + (show === "both" || show === k ? "" : " off")} style={{ left: x(p[0], i, n), top: y(p[1]) }} />
              )))}
            </div>
          </div>
        </div>
        <div className="gs-key">
          {STORIES.map(([k, say], n) => (show === "both" || show === k ? (
            <span key={k} className="gs-key-item"><i className={"gs-sw gs-sc-" + n} /><b>{say}</b><span>{D.scatter[k].length} {what}, {late(k)} late</span></span>
          ) : null))}
        </div>
      </div>
      <figcaption className="gs-src">Source: {source || "COMM 3 gradebook and hand-in times, both sections. One dot is one story. Stories never handed in are not shown"}</figcaption>
    </figure>
  );
}

// COMM 3's charts, in the order he built them up on 2026-12-01.
export function Story3() {
  const D = useCounts();
  return (
    <>
        <Spread which="audio" source={"COMM 3 gradebook, " + D.all.n + " audio story grades, both sections"} />
        <ByFive />
        <Gaps />
        <Counts />
        <Scatter />
        <Strips title="Audio story grades for students who did what was asked for after pre-production versus students who did not"
          choices={[["all", "Total", D.strips.asked, ""], ["on", "On time", D.strips.askedOn, "stories handed in on time"], ["late", "Late", D.strips.askedLate, "stories handed in late or not at all"]]}
          source={"the notes released after pre-production, set against each final story, " + D.strips.asked.reduce((n, r) => n + r.n, 0) + " students with a note who reviewed at least one classmate"} />
        <Gaps only="asked" title="Difference between average audio story grades for each thing asked for after pre-production, did versus did not" />
        <Strips title="Audio story grades by the mark on pre-production" rows={D.strips.pre} source={"COMM 3 gradebook, " + D.all.n + " audio story grades, both sections"} />
        <Strips title="Audio story grades by the mark on the audio exercise" rows={D.strips.exercise} source={"COMM 3 gradebook, " + D.all.n + " audio story grades, both sections"} />
        <Spread which="visual" splits={[["vLate", "Late", "for on-time submissions versus late submissions, or Submit never pressed"]]}
          source={"COMM 3 gradebook, " + total(D.all.visual) + " visual story grades, both sections. Stories never handed in are not shown"} />
    </>
  );
}

// COMM 118's charts. Andrew, 2026-12-01: "can do some similar stuff with comm
// 118. make me like 20 charts, similar in nature." The graded pieces are
// Sit-Down 2, the Culture Guide written for it, and the Scouting Report.
const FOUR_118 = ["Culture Guide on time", "Class readings on every concept", "Weekly Challenge 1 Complete", "Six or more of the seven smaller challenges Complete"];
const SPLITS_118 = [
  ["readEvery", "No class readings on every concept", "for guides with class readings on every concept versus not"],
  ["readAny", "Outside sources only", "for guides that use the class readings versus outside sources only"],
  ["guideOn", "Guide late", "for Culture Guides on time versus late"],
  ["wc1", "Weekly Challenge 1 not Complete", "for Weekly Challenge 1 Complete versus not"],
  ["all4", "All four", "for students who did all four versus students who missed at least one", "did"],
];
const GROUPS_118 = [["guide", "The guide"], ["quarter", "The quarter"], ["who", "The class"]];
export function Story118() {
  const D = useCounts();
  const src = "COMM 118 gradebook, " + D.all.n + " students who met for Sit-Down 2. Two students who have not met are not shown";
  const read = src + ". How a guide used the class readings is from a read of each guide";
  const notes = { guide: read, quarter: src, who: "COMM 118 gradebook and student profiles, " + D.all.n + " students who met for Sit-Down 2" };
  const seven = "The seven smaller challenges: four weekly challenges, Concepts in Team Communication, the Week 4 check-in, final project preferences. Complete means all there and on time.";
  return (
    <>
      <Spread which="s2" splits={SPLITS_118} source={read} />
      <ByFive which="s2" list={FOUR_118} title="If you did all four of these, what is your average Sit-Down 2 grade?" source={read} />
      <Gaps which="s2" groups={GROUPS_118} notes={notes} title="Difference between average Sit-Down 2 grades for students who did each thing and students who did not" />
      <Strips which="s2" title="Sit-Down 2 grades by the grade on the Culture Guide" rows={D.strips.byGuide} source={src} />
      <Strips which="s2" title="Sit-Down 2 grades by how the Culture Guide used the class readings" rows={D.strips.byRead} source={read} />
      <Strips which="s2" title="Sit-Down 2 grades by how many of the seven smaller challenges are Complete" rows={D.strips.bySmall} source={src} />
      <Strips which="s2" title="Sit-Down 2 grades by the mark on Weekly Challenge 1" rows={D.strips.byWc1} source={src} />
      <Strips which="s2" title="Sit-Down 2 grades by the length of the Culture Guide" rows={D.strips.byLength} source={src} />
      <Counts which="s2" title="How many students did the work, and their average Sit-Down 2 grade" list={seven} source={"COMM 118 gradebook, " + D.everyone.n + " students"} />
      <Spread which="guide" splits={SPLITS_118} source={read} />
      <ByFive which="guide" list={FOUR_118} title="If you did all four of these, what is your average Culture Guide grade?" source={read} />
      <Gaps which="guide" groups={GROUPS_118} notes={notes} title="Difference between average Culture Guide grades for students who did each thing and students who did not" />
      <Strips which="guide" title="Culture Guide grades by how the guide used the class readings" rows={D.strips.byRead} source={read} />
      <Strips which="guide" title="Culture Guide grades for guides on time versus late" rows={D.strips.byOnTime} source={src} />
      <Strips which="guide" title="Culture Guide grades by how many of the seven smaller challenges are Complete" rows={D.strips.bySmall} source={src} />
      <Strips which="guide" title="Culture Guide grades by the mark on Weekly Challenge 1" rows={D.strips.byWc1} source={src} />
      <Strips which="guide" title="Culture Guide grades by the length of the guide" rows={D.strips.byLength} source={src} />
      <Counts which="guide" title="How many students did the work, and their average Culture Guide grade" list={seven} source={"COMM 118 gradebook, " + D.everyone.n + " students"} />
      <Spread which="scout" splits={[["scoutOn", "Late", "for on-time submissions versus late submissions"]]} source={"COMM 118 gradebook, " + total(D.all.scout) + " Scouting Report grades"} />
      <Scatter proper stories={[["scout", "Scouting Report"], ["guide", "Culture Guide"]]} what="handed in" source="COMM 118 gradebook and hand-in times. One dot is one piece of work. Work never handed in on the site is not shown" />
    </>
  );
}

const STORY = { comm3: Story3, comm118: Story118 };
export function StoryPage({ id, data }) {
  const Story = STORY[id];
  return (
    <div className="gs">
      <style>{CSS}</style>
      <article className="gs-in">
        <h1 className="gs-h">How can you do well on assignments in this class?</h1>
        {data && Story ? <Counted.Provider value={data}><Story /></Counted.Provider> : null}
      </article>
    </div>
  );
}

export default function GradeStory({ config }) {
  const [data, setData] = useState(null);
  useEffect(() => { document.title = config.code + " · How to do well"; }, [config]);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const pin = savedPin();
        const r = await fetch("/api/sitdown-sheet?sheet=grade-story&class=" + encodeURIComponent(config.id) + (pin ? "&pin=" + encodeURIComponent(pin) : ""), { headers: await authHeaders() });
        const out = r.ok ? await r.json().catch(() => null) : null;
        if (alive) setData(out && out.rows ? out : null);
      } catch { if (alive) setData(null); }
    })();
    return () => { alive = false; };
  }, [config.id]);
  return <StoryPage id={config.id} data={data} />;
}

const SERIF = "'Fraunces', 'Iowan Old Style', Georgia, serif", SANS = "'Outfit', -apple-system, BlinkMacSystemFont, sans-serif";
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Outfit:wght@400;500;600;700&display=swap');
.gs{--ink:#16213a;--line:#dcd6c8;--paper:#f7f3ea;--yes:#149a5b;--no:#f0652f;--one:#2d4fa3;--a:#2d4fa3;--b:#8a94ad;
  min-height:100vh;background:#fff;color:var(--ink);font-family:${SANS};padding:56px 24px 120px}
.gs-in{max-width:1080px;margin:0 auto;display:flex;flex-direction:column;gap:64px}
.gs-h{margin:0;font-family:${SERIF};font-size:68px;font-weight:600;line-height:1.04;letter-spacing:-.02em;max-width:16ch}
.gs-fig{margin:0;display:flex;flex-direction:column;gap:10px}
.gs-panel{background:var(--paper);border-radius:22px;padding:36px 40px 32px;display:flex;flex-direction:column;gap:22px}
.gs-q{margin:0;font-family:${SERIF};font-size:34px;font-weight:600;line-height:1.16;letter-spacing:-.01em;max-width:30ch;min-height:2.32em}
.gs-src{align-self:flex-start;font-size:12.5px;letter-spacing:.04em;text-transform:uppercase;color:var(--ink);background:var(--paper);border-radius:14px;padding:6px 14px;font-weight:600}
.gs-controls{display:flex;flex-wrap:wrap;gap:12px 28px;justify-content:space-between}
.gs-pills{display:flex;flex-wrap:wrap;gap:8px}
.gs-pill{font:600 15.5px ${SANS};color:var(--ink);background:#fff;border:1.5px solid var(--line);border-radius:999px;padding:9px 16px;min-height:42px;cursor:pointer;transition:background .18s,color .18s,border-color .18s,transform .12s}
.gs-pill:hover{border-color:var(--ink)}
.gs-pill:active{transform:scale(.96)}
.gs-pill.on{background:var(--ink);border-color:var(--ink);color:#fff}
.gs-pill:focus-visible{outline:3px solid var(--one);outline-offset:2px}
.gs-bars,.gs-five{display:flex;align-items:flex-end;gap:10px;border-bottom:2px solid var(--ink)}
.gs-col{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-width:0}
.gs-n{font:700 22px ${SANS};margin-bottom:6px;font-variant-numeric:tabular-nums}
.gs-seg{width:100%;display:flex;align-items:center;justify-content:center;color:#fff;font:700 17px ${SANS};overflow:hidden;transition:height .55s cubic-bezier(.3,1.2,.4,1),background .35s}
.gs-col .gs-seg:first-of-type{border-radius:8px 8px 0 0}
.gs-solo{background:var(--one)}.gs-yes{background:var(--yes)}.gs-no{background:var(--no)}.gs-a{background:var(--a)}.gs-b{background:var(--b)}.gs-rest{background:#d6cfbd;color:var(--ink)}
.gs-axis{display:flex;gap:10px;margin-top:-12px}
.gs-axis span{flex:1;text-align:center;font:600 24px ${SERIF}}
.gs-key{display:flex;flex-wrap:wrap;gap:10px 34px;font-size:19px;min-height:28px}
.gs-key-item{display:inline-flex;align-items:center;gap:9px}
.gs-key-item span{color:var(--ink);background:#fff;border:1.5px solid var(--line);border-radius:999px;padding:2px 11px;font-weight:600;font-size:16px}
.gs-sw{display:inline-block;width:16px;height:16px;border-radius:5px;flex:none}
.gs-five{gap:22px;border-bottom:0;flex:1;align-items:flex-start}
.gs-scaled{display:flex;gap:14px;padding-top:64px}
.gs-scale{position:relative;width:100%;flex:none;margin-right:-100%;pointer-events:none}
.gs-scale span{position:absolute;left:0;right:0;border-bottom:1px solid var(--line)}
.gs-scale span:last-child{border-bottom:2px solid var(--ink)}
.gs-scale b{position:absolute;left:0;bottom:4px;font:600 22px ${SERIF};color:var(--ink)}
.gs-scaled .gs-five{padding-left:56px;position:relative}
.gs-rise{width:100%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end}
.gs-rise>*{flex:none}
.gs-sc{display:flex;flex-direction:column;gap:8px}
.gs-sc-head,.gs-sc-body{display:grid;grid-template-columns:150px 1fr;gap:16px}
.gs-sc-times,.gs-sc-plot{position:relative}
.gs-sc-times span{position:absolute;right:0;transform:translateY(-50%);font-size:14.5px;white-space:nowrap;color:var(--ink);background:#fff;border:1.5px solid var(--line);border-radius:999px;padding:2px 11px;font-weight:600}
.gs-sc-times span.due{font-weight:700;font-size:17px;color:#fff;background:var(--ink);border-color:var(--ink)}
.gs-sc-plot{background:#fff;border-radius:12px;overflow:hidden}
.gs-sc-late{position:absolute;left:0;right:0;bottom:0;background:#fdebe2}
.gs-sc-line{position:absolute;left:0;right:0;border-top:1px solid var(--line)}
.gs-sc-line.due{border-top:3px solid var(--ink)}
.gs-sc-vline{position:absolute;top:0;bottom:0;border-left:1px solid #efeadd}
.gs-sc-dot{position:absolute;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;box-shadow:0 0 0 2px #fff;transition:opacity .35s,transform .35s}
.gs-sc-dot.off{opacity:0;transform:scale(.3)}
.gs-sc-0{background:var(--one)}.gs-sc-1{background:#e0a100}
@media (max-width:760px){.gs-sc-head,.gs-sc-body{grid-template-columns:78px 1fr;gap:6px}.gs-sc-times span{font-size:10.5px}.gs-sc-times span.due{font-size:12px}.gs-sc-dot{width:10px;height:10px;margin:-5px 0 0 -5px}}
.gs-strips{display:flex;flex-direction:column}
.gs-strip{display:grid;grid-template-columns:150px 1fr 110px;gap:20px;align-items:center;padding:14px 0;border-top:1px solid var(--line)}
.gs-strip-head{border-top:0;padding:0 0 6px}
.gs-strip-say{display:flex;flex-direction:column}
.gs-strip-say b{font:700 25px ${SANS}}
.gs-strip-say b.gs-strip-b{font-size:19px;line-height:1.2}
.gs-strip-say{align-items:flex-start;gap:5px}
.gs-strip-say span{font-size:14.5px;color:var(--ink);background:#fff;border:1.5px solid var(--line);border-radius:999px;padding:2px 11px;font-weight:600}
.gs-strip-cols{display:grid;grid-template-columns:repeat(11,1fr);gap:8px;align-items:center}
.gs-strip-l{text-align:center;font:600 23px ${SERIF}}
.gs-strip-col{display:flex;flex-wrap:wrap;gap:4px;justify-content:center;align-content:center;min-height:40px}
.gs-strip-col i{width:15px;height:15px;border-radius:50%}
.gs-strip-avg{font:600 44px ${SERIF};text-align:right;line-height:1}
.gs-strip-avg-h{justify-self:end;font-size:14.5px;color:var(--ink);background:#fff;border:1.5px solid var(--line);border-radius:999px;padding:2px 11px;font-weight:600}
@media (max-width:760px){.gs-strip{grid-template-columns:70px 1fr 48px;gap:8px}.gs-strip-say b{font-size:16px}.gs-strip-say span{font-size:11px}.gs-strip-l{font-size:13px}.gs-strip-cols{gap:2px}.gs-strip-col i{width:7px;height:7px}.gs-strip-col{gap:2px}.gs-strip-avg{font-size:24px}.gs-strip-avg-h{font-size:11px}}
.gs-fivelist{margin:0;padding:0;list-style:none;counter-reset:five;display:flex;flex-wrap:wrap;gap:10px 30px;font-size:21px;font-weight:600}
.gs-fivelist li{counter-increment:five;display:flex;align-items:baseline;gap:9px}
.gs-fivelist li::before{content:counter(five);font:600 24px ${SERIF};color:var(--yes)}
.gs-five .gs-seg{border-radius:10px 10px 0 0}
.gs-letter{font:600 46px ${SERIF};line-height:1;margin-bottom:8px}
.gs-of{font:700 24px ${SANS};margin-top:10px}
.gs-who{font-size:15.5px;color:var(--ink);margin-top:2px}
.gs-t5{background:#149a5b}.gs-t4{background:#5fae4a}.gs-t3{background:#d9a521}.gs-t2{background:#ee8a2c}.gs-t1{background:#f0652f}.gs-t0{background:#d9432b}
.gs-list{margin:0;font-size:17.5px;line-height:1.5;color:var(--ink);max-width:70ch}
.gs-gaps{display:flex;flex-direction:column}
.gs-gap{display:grid;grid-template-columns:minmax(260px,36%) 1fr;gap:28px;align-items:center;padding:13px 0;border-top:1px solid var(--line)}
.gs-gap-head{border-top:0;padding:0 0 4px}
.gs-gap-say{display:flex;flex-direction:column;gap:3px;font-size:17px;line-height:1.3}
.gs-gap-say span{display:flex;align-items:center;gap:8px;color:var(--ink)}
.gs-gap-say b{color:var(--ink);font-weight:600}
.gs-gap-say em{font-style:normal;font-size:13.5px;font-variant-numeric:tabular-nums;color:var(--ink);background:#fff;border:1.5px solid var(--line);border-radius:999px;padding:2px 11px;font-weight:600;padding:0 9px}
.gs-gap-say .gs-sw{width:12px;height:12px;border-radius:50%}
.gs-track{position:relative;height:44px;margin:0 44px 0 44px}
.gs-gap-head .gs-track{height:30px}
.gs-tick{position:absolute;top:0;transform:translateX(-50%);font:600 22px ${SERIF}}
.gs-grid{position:absolute;top:0;bottom:0;width:1px;background:var(--line)}
.gs-link{position:absolute;top:50%;height:8px;margin-top:-4px;border-radius:4px;background:#cfc8b6;transition:left .5s cubic-bezier(.3,1.1,.4,1),width .5s cubic-bezier(.3,1.1,.4,1)}
.gs-dot{position:absolute;top:50%;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;box-shadow:0 0 0 3px var(--paper);transition:left .5s cubic-bezier(.3,1.1,.4,1)}
.gs-dot u{position:absolute;top:50%;transform:translateY(-50%);text-decoration:none;font:700 17px ${SANS};color:var(--ink);white-space:nowrap}
.gs-dot u.r{left:31px}.gs-dot u.l{right:31px}
.gs-counts{display:flex;flex-direction:column}
.gs-count{display:grid;grid-template-columns:minmax(220px,30%) 1fr 84px 64px;gap:22px;align-items:center;padding:16px 0;border-top:1px solid var(--line)}
.gs-count:first-child{border-top:0}
.gs-count-say{font-size:18px;font-weight:600;line-height:1.3}
.gs-units{display:grid;grid-template-columns:repeat(30,1fr);gap:4px}
.gs-units i{aspect-ratio:1;border-radius:4px}
.gs-off{background:#e6dfcf}
.gs-count-n{justify-self:end;font-size:14.5px;font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--ink);background:#fff;border:1.5px solid var(--line);border-radius:999px;padding:2px 11px;font-weight:600}
.gs-count-l{font:600 38px ${SERIF};text-align:right;background:none!important}
.gs-count-l.gs-yes{color:var(--yes)}.gs-count-l.gs-no{color:var(--no)}
@media (max-width:760px){
  .gs{padding:28px 14px 72px}.gs-in{gap:40px}.gs-h{font-size:40px}.gs-panel{padding:22px 16px}.gs-q{font-size:23px}
  .gs-bars{gap:4px}.gs-axis{gap:4px}.gs-axis span{font-size:15px}.gs-n{font-size:14px}.gs-five{gap:8px}.gs-letter{font-size:28px}.gs-who{font-size:12px;text-align:center}
  .gs-gap{grid-template-columns:1fr;gap:6px}.gs-gap-head span:first-child{display:none}
  .gs-count{grid-template-columns:1fr 60px;gap:8px 12px}.gs-units{grid-column:1/-1;order:3}.gs-count-n{display:none}
}
@media (prefers-reduced-motion:reduce){.gs-seg,.gs-link,.gs-dot,.gs-pill{transition:none}}
`;
