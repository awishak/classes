// The block guide: what each block is, what a maker can do with one, and a
// working sample of each.
//
// Andrew, 2026-12-02: "make a pop up tht shows students what each thing is and
// what they can do. i want to pull that up in class and show them". So the
// guide is two things with one body. In the builder, Guide opens the popup
// over the whole screen. At /<class>/exhibits/blocks the same guide is a page
// with no sign-in, for the projector. The type is large for the back row, and
// the arrow keys walk from one block to the next.
//
// The one-line descriptions are the block list's own (say.jsx). The lines under
// "What you can do" were written by Claude from each block's form, and the
// samples reuse the sample exhibit's topic and pictures.

import { useEffect, useMemo, useRef, useState } from "react";
import { BLOCKS, GROUPS, CHARTS } from "./model.js";
import { SAY, GLYPH } from "./say.jsx";
import { SAMPLE } from "./sample.js";
import Reader, { useExhibitFonts } from "./reader.jsx";

const P = "/exhibits/sample/";
const at = 1;
const DATA = "First quarter, 12\nSecond quarter, 18\nThird quarter, 9\nFourth quarter, 31";

// What a maker can do with each block.
const DO = {
  text: ["Make words bold or italic.", "Link words to a source. A reader presses the words and the source opens.", "Add a note to a word. A reader presses the word and your note opens."],
  heading: ["Name a part of the page, so a reader knows where a new part starts."],
  quote: ["Type the line.", "Say who said the line."],
  concept: ["Name the concept.", "Write the definition.", "Pick the source the definition comes from."],
  number: ["Type the number.", "Say what the number counts.", "Pick the source."],
  photo: ["Upload an image, or a graphic you made.", "Pick a size: column width, full width, two side by side, or beside the text below.", "Add a caption and a credit.", "Describe the image for a reader who can't see the page."],
  gallery: ["Add as many photos as you like, each with a caption and a credit.", "Show one photo at a time with arrows, or every photo at once as a wall.", "On a wall, a reader presses a photo and the caption opens on the picture."],
  slider: ["Upload two images.", "Label each image.", "A reader drags the handle to compare the two."],
  audio: ["Upload a clip: m4a, mp3, wav or aac.", "Give the clip a title.", "Add a transcript."],
  video: ["Paste a link from YouTube, Vimeo or Google Drive.", "Add a caption."],
  embed: ["Paste a link to a TikTok or Instagram post, or to a Datawrapper or Canva chart.", "Add a caption."],
  timeline: ["Add a moment: when, what happened, and a few words more.", "Add as many moments as the story needs."],
  quiz: ["Write one question with two to five answers.", "Mark the right answer.", "Write what a reader sees after answering."],
  map: ["Type a city or an address and press Find.", "Name each place.", "Add a caption under the map."],
  link: ["Paste a link.", "Give the card a title and a line under the title."],
  divider: ["Nothing to fill in. Drag the divider to where one part of the page ends."],
  person: ["Upload a photo of the person.", "Add a name and who the person is.", "Add a few words about the person, or a line the person said.", "Add a clip of the person talking, if you have one."],
  chart: ["Type a label, a comma and a number on each line. Or paste two columns from a spreadsheet.", "Pick a kind: " + CHARTS.map(c => c.name.toLowerCase()).join(", ") + ".", "Add a title, a unit such as $ or %, and a source."],
  table: ["Paste cells from a spreadsheet. The first line is the headings.", "A reader presses a heading to sort by that column.", "Add a title and a source."],
  guess: ["Ask a question with a number for an answer.", "Set the lowest and the highest guess.", "A reader guesses, then sees the real number and your explanation."],
  flip: ["Write a front and a back for each card.", "Turn on a round picture on the front of each card.", "Set the cards to turn over on their own when a reader scrolls down to the block."],
  tap: ["Put one number, or a word or two, on each card, with a line under.", "Pick a source for every card.", "A reader presses through the cards one at a time."],
  cards: ["Write a title and a few words for each card.", "Give each card a label or two.", "The labels become buttons. A reader presses a label and sees only those cards."],
  more: ["Write the line a reader presses.", "Write what opens underneath."],
  views: ["Write two or three takes on one thing: two sides of an argument, then and now, three people on one question.", "Name the button for each view.", "Add a picture to any view."],
  scroll: ["Build the story in steps. Each step is a picture and a few sentences.", "As a reader scrolls, the sentences pass and the picture changes.", "A step with no picture keeps the last picture."],
  quizplus: ["Write up to ten questions, each with a right answer.", "Write what a reader sees after each answer.", "A reader gets a score at the end."],
  poll: ["Ask a question and write the answers.", "A reader picks once, then sees how everyone voted.", "No names are kept, and you can clear the votes."],
};

// A filled-in block or two for each kind. The older blocks come from the sample exhibit.
const old = (t) => SAMPLE.pages.flatMap(p => p.blocks).find(b => b.t === t);
const chart = (kind) => ({ id: "g-chart-" + kind, t: "chart", at, kind, title: "Timeouts called, by quarter", data: DATA, pre: "", post: "", source: "s2" });
const SHOW = {
  text: [{ id: "g-text", t: "text", at, text: "A paragraph with a {{timeout|A stop in play that a coach or a player asks for. In the NBA a full timeout lasts 75 seconds.}} explained in a note, a [[s1|linked source]], and words in **bold** and _italic_. Press the underlined words." }],
  heading: [old("heading")], quote: [old("quote")], concept: [old("concept")], number: [old("number")],
  photo: [{ ...old("photo"), size: "col" }],
  gallery: [old("gallery"), { ...old("gallery"), id: "g-wall", show: "wall" }],
  slider: [old("slider")], audio: [old("audio")], timeline: [old("timeline")], quiz: [old("quiz")], map: [old("map")], link: [old("link")],
  divider: [{ id: "g-t1", t: "text", at, text: "One part of the page ends here." }, { id: "g-divider", t: "divider", at }, { id: "g-t2", t: "text", at, text: "The next part starts here." }],
  person: [{ id: "g-person", t: "person", at, url: P + "talk.jpg", alt: "A coach talking to players", credit: "Photo: Sample", name: "Jordan Sample", role: "Point guard, third year", text: "I don't remember the play he drew. I remember he was calm.", audio: "" }],
  chart: [chart("column"), chart("donut")],
  table: [{ id: "g-table", t: "table", at, title: "Timeouts by league", data: "League\tFull timeouts\tLength\tSince\nNBA\t7\t75 seconds\t2017\nWNBA\t5\t100 seconds\t2020\nNCAA men\t4\t75 seconds\t2015\nNCAA women\t4\t60 seconds\t2015\nFIBA\t5\t60 seconds\t2010", source: "s2" }],
  guess: [{ id: "g-guess", t: "guess", at, q: "What share of late timeouts are followed by a score?", min: "0", max: "100", real: "43", pre: "", post: "%", ans: "Fewer than half. The stop helps a team agree on a plan more than the stop helps the plan work.", source: "s1" }],
  flip: [{ id: "g-flip", t: "flip", at, pics: true, auto: false, cards: [
    { front: "Reorientation", back: "A group stopping to agree again on what is going on and what to do next.", url: P + "talk.jpg", alt: "" },
    { front: "Sensemaking", back: "How people build a shared picture of a moment that is moving quickly.", url: P + "bench.jpg", alt: "" },
    { front: "Who talks?", back: "In most huddles one voice carries the first twenty seconds.", url: P + "above.jpg", alt: "" },
  ] }],
  tap: [{ id: "g-tap", t: "tap", at, cards: [{ n: "75", text: "seconds in a full NBA timeout", source: "s2" }, { n: "7", text: "timeouts a team gets in a game", source: "s2" }, { n: "43%", text: "of late timeouts are followed by a score", source: "s1" }] }],
  cards: [{ id: "g-cards", t: "cards", at, cards: [
    { title: "The reset", text: "Called to stop the other team's run.", tags: "Defense, Momentum" }, { title: "The draw-up", text: "Called to set one play.", tags: "Offense" },
    { title: "The breather", text: "Called because five players are tired.", tags: "Defense, Offense" }, { title: "The icing", text: "Called to make a shooter wait.", tags: "Momentum" },
  ] }],
  more: [{ id: "g-more", t: "more", at, rows: [{ title: "Why do timeouts exist at all?", text: "Every sport with a clock gives teams a way to stop the clock." }, { title: "Who decides how many a team gets?", text: "The league's competition committee." }, { title: "Has the number changed?", text: "Yes, in 2017." }] }],
  views: [{ id: "g-views", t: "views", at, tabs: [{ name: "The coach", text: "A timeout is the one moment I get all five of them looking at the same thing.", url: P + "talk.jpg", alt: "" }, { name: "The player", text: "Half the time I am just catching my breath.", url: "", alt: "" }, { name: "The official", text: "My job is the clock.", url: P + "scoreboard.jpg", alt: "" }] }],
  scroll: [{ id: "g-scroll", t: "scroll", at, steps: [{ url: P + "above.jpg", alt: "", credit: "Photo: Sample", text: "The whistle blows. Ten players walk to two benches." }, { url: P + "talk.jpg", alt: "", text: "For twenty seconds one person talks." }, { url: "", alt: "", text: "Then the questions start. The picture stays while this step passes." }, { url: P + "scoreboard.jpg", alt: "", text: "The horn sounds and everyone looks up at the clock." }] }],
  quizplus: [{ id: "g-quizplus", t: "quizplus", at, qs: [{ q: "How long is a full NBA timeout?", options: ["30 seconds", "75 seconds", "2 minutes"], right: 1, ans: "75 seconds since 2017." }, { q: "Who may call a timeout?", options: ["Only the coach", "A coach or a player with the ball"], right: 1, ans: "" }] }],
  poll: [{ id: "g-poll", t: "poll", at, q: "Should a team be able to call a timeout while the ball is loose?", options: ["Yes", "No", "Only in the last two minutes"] }],
};

// How the builder itself works, the guide's first screen.
const START = [
  ["Add a block", "Press Add a block. Drag a block onto your page and let go where the block belongs. Or press a block and the block lands on your page."],
  ["Fill the block in", "Press a block on your page. The block's form opens on the left, and the page on the right changes as you type."],
  ["Move or remove a block", "A picked block has a small bar on its corner: drag, up, down and remove."],
  ["Leave a note", "Notes, at the top, holds to-dos and questions for you and your partner. Notes never show on your finished page."],
  ["See the page as a reader", "The right side is your page as a reader sees the page. Charts, cards and quizzes all work there."],
];

const CSS = `
.xg{--xa:#4c1d95;--serif:'Lora',Georgia,serif;--ink:var(--text-primary,#1c1917);--ink2:var(--text-secondary,#57534e);
  --page:var(--surface-page,#fafaf9);--card:var(--surface-card,#fff);--sunk:var(--surface-sunk,#f6f4f1);--ls:var(--line-soft,#f0edea);--lst:var(--line-strong,#e3ded8);
  position:fixed;inset:0;z-index:200;display:grid;grid-template-rows:auto minmax(0,1fr);background:var(--page);color:var(--ink);font:17px/1.45 var(--font-body,'Outfit',-apple-system,BlinkMacSystemFont,sans-serif);text-align:left}
.xg *{box-sizing:border-box}
.xg button,.xg select{font-family:inherit}
.xg .gh{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 24px;border-bottom:1px solid var(--lst);background:var(--card)}
.xg .gh h2{margin:0;font:600 26px/1.15 var(--serif)}
.xg .gb{font-size:16px;font-weight:600;border:0;border-radius:12px;min-height:44px;padding:0 18px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;background:var(--card);color:var(--ink);box-shadow:inset 0 0 0 1px var(--lst);text-decoration:none}
.xg .gb:hover:not(:disabled){background:var(--sunk)}
.xg .gb.go{background:var(--xa);color:#fff;box-shadow:none}
.xg .gb.go:hover{background:var(--xa);filter:brightness(1.1)}
.xg .gb:disabled{opacity:.4;cursor:default}
.xg .gb:focus-visible,.xg .rail button:focus-visible{outline:3px solid var(--xa);outline-offset:2px}
.xg .gbody{display:grid;grid-template-columns:300px minmax(0,1fr);min-height:0}
.xg .rail{overflow-y:auto;border-right:1px solid var(--lst);padding:12px 12px 32px}
.xg .rail .grp{font-size:15px;font-weight:600;color:var(--ink2);margin:16px 10px 6px}
.xg .rail button{display:flex;align-items:center;gap:12px;width:100%;min-height:44px;padding:4px 10px;border:0;border-radius:12px;background:none;color:var(--ink);font-size:17px;font-weight:500;text-align:left;cursor:pointer}
.xg .rail button:hover{background:var(--sunk)}
.xg .rail button[aria-current="true"]{background:var(--xa);color:#fff;font-weight:600}
.xg .rail button .g{flex:none;width:32px;height:32px;border-radius:10px;display:grid;place-items:center;background:color-mix(in srgb,var(--xa) 10%,var(--card));color:var(--xa)}
.xg .rail button[aria-current="true"] .g{background:rgba(255,255,255,.2);color:#fff}
.xg .main{overflow-y:auto;min-width:0}
.xg .in{max-width:980px;margin:0 auto;padding:32px 32px 80px}
.xg .where{font-size:16px;font-weight:600;color:var(--ink2);margin:0 0 8px}
.xg h1{font:600 46px/1.08 var(--serif);margin:0 0 10px;display:flex;align-items:center;gap:16px}
.xg h1 .g{flex:none;width:60px;height:60px;border-radius:16px;display:grid;place-items:center;background:color-mix(in srgb,var(--xa) 10%,var(--card));color:var(--xa)}
.xg h1 .g svg{width:32px;height:32px}
.xg .lead{font-size:24px;line-height:1.3;margin:0 0 24px;color:var(--ink)}
/* Inside the builder its own h3 is a serif; the guide's is the body face. */
.xg .in h3{font:600 18px/1.3 var(--font-body,'Outfit',-apple-system,BlinkMacSystemFont,sans-serif);color:var(--ink2);margin:28px 0 10px}
.xg ul.do{margin:0;padding:0;list-style:none;display:grid;gap:8px}
.xg ul.do li{font-size:21px;line-height:1.35;background:var(--card);box-shadow:0 0 0 1px var(--ls);border-radius:14px;padding:12px 16px}
.xg ul.do li b{display:block;font-size:22px}
/* overflow:clip, since a scroll story needs its picture to stick inside the frame. */
.xg .frame{border-radius:16px;box-shadow:0 0 0 1px var(--lst);overflow:clip;background:#faf6ee}
.xg .frame .xr{min-height:0;padding:0 0 28px}
.xg .frame .xr .blk{margin-top:28px}
.xg .frame .xr section > :first-child .blk{margin-top:28px}
.xg .none{font-size:19px;background:var(--sunk);border-radius:14px;padding:16px;margin:0}
.xg .foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:28px}
.xg .foot .pair{display:flex;gap:8px}
.xg .pickm{display:none}
@media (max-width:860px){
  .xg .gbody{grid-template-columns:minmax(0,1fr)}
  .xg .rail{display:none}
  .xg .pickm{display:block;width:100%;min-height:48px;font-size:17px;font-weight:600;border-radius:12px;border:1.5px solid var(--lst);background:var(--card);color:var(--ink);padding:0 12px;margin-bottom:20px}
  .xg .in{padding:20px 16px 64px}
  .xg h1{font-size:34px}.xg h1 .g{width:48px;height:48px}
  .xg .lead{font-size:20px}.xg ul.do li{font-size:18px}.xg ul.do li b{font-size:19px}
  .xg .gh{padding:10px 16px}.xg .gh h2{font-size:21px}
}
`;

/**
 * The guide. With onClose it is a popup with a Close button; without, a page
 * with a way back to the class. onAdd, when given, puts the block on the
 * maker's page. start names the block to open on.
 */
export default function Guide({ classId, accent, start = "", onClose, onAdd }) {
  useExhibitFonts();
  // COMM 3 has no Concept block, the same as its block list.
  const list = useMemo(() => GROUPS.flatMap(g => BLOCKS.filter(b => b.group === g && (b.t !== "concept" || classId !== "comm3"))), [classId]);
  const [at, setAt] = useState(() => (list.some(b => b.t === start) ? start : ""));
  const main = useRef(null);
  const i = list.findIndex(b => b.t === at);
  const go = (t) => { setAt(t); if (main.current) main.current.scrollTo({ top: 0 }); };
  const step = (d) => { const n = i + d; if (n < -1 || n >= list.length) return; go(n === -1 ? "" : list[n].t); };
  useEffect(() => {
    const key = (e) => {
      if (e.target.closest && e.target.closest("input,textarea,select,[contenteditable]")) return;
      if (e.key === "Escape" && onClose) onClose();
      // Arrows on a slider or a set of answers belong to the sample.
      if (e.target.closest && e.target.closest(".frame")) return;
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", key); return () => document.removeEventListener("keydown", key);
  });
  useEffect(() => { if (!onClose) document.title = "What each block does"; }, [onClose]);
  const b = i >= 0 ? list[i] : null;
  // The sample exhibit's id, so a poll here shows its result and saves no vote.
  const doc = b && SHOW[b.t] ? { ...SAMPLE, sample: false, layout: "scroll", pages: [{ id: "g", name: "", plan: "", at: 1, orderAt: 1, blocks: SHOW[b.t] }] } : null;

  return <div className="xg" role={onClose ? "dialog" : undefined} aria-label="What each block does" style={accent ? { "--xa": accent } : undefined}>
    <style>{CSS}</style>
    <div className="gh"><h2>What each block does</h2>{onClose ? <button type="button" className="gb" onClick={onClose}>Close</button> : <a className="gb" href={"/" + classId}>Back to class</a>}</div>
    <div className="gbody">
      <nav className="rail" aria-label="Blocks">
        <button type="button" aria-current={!b} onClick={() => go("")} style={{ marginTop: 4 }}><span className="g">{GLYPH.plus}</span>Start here</button>
        {GROUPS.map(g => <div key={g}><div className="grp">{g}</div>
          {list.filter(x => x.group === g).map(x => <button type="button" key={x.t} aria-current={at === x.t} onClick={() => go(x.t)}><span className="g">{GLYPH[x.t]}</span>{x.name}</button>)}</div>)}
      </nav>
      <div className="main" ref={main}><div className="in">
        <select className="pickm" aria-label="Pick a block" value={at} onChange={e => go(e.target.value)}>
          <option value="">Start here</option>
          {GROUPS.map(g => <optgroup key={g} label={g}>{list.filter(x => x.group === g).map(x => <option key={x.t} value={x.t}>{x.name}</option>)}</optgroup>)}
        </select>
        {!b ? <>
          <h1>How the builder works</h1>
          <p className="lead">Your page is made of blocks. A block is one thing on the page: a paragraph, a photo, a chart, a quiz.</p>
          <ul className="do">{START.map(([head, say]) => <li key={head}><b>{head}</b>{say}</li>)}</ul>
        </> : <>
          <p className="where">{b.group}</p>
          <h1><span className="g">{GLYPH[b.t]}</span>{b.name}</h1>
          <p className="lead">{SAY[b.t]}.</p>
          <h3>What you can do</h3>
          <ul className="do">{(DO[b.t] || []).map(l => <li key={l}>{l}</li>)}</ul>
          <h3>{doc ? "What a reader sees. Try the sample." : "What a reader sees"}</h3>
          {doc ? <div className="frame" key={b.t}><Reader doc={doc} bare scrollEl={main} /></div>
            : <p className="none">The post or the video you link shows here, playing on your page.</p>}
        </>}
        <div className="foot">
          <div className="pair"><button type="button" className="gb" disabled={!b} onClick={() => step(-1)}>Back</button><button type="button" className="gb" disabled={i === list.length - 1} onClick={() => step(1)}>{b ? "Next block" : "See the blocks"}</button></div>
          {b && onAdd && <button type="button" className="gb go" onClick={() => onAdd(b.t)}>Add this block to my page</button>}
        </div>
      </div></div>
    </div>
  </div>;
}
