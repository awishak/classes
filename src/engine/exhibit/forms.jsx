// The forms for the blocks added on 2026-12-02 (blocks.jsx draws them).
//
// Andrew's worry about every one of these was the typing: "how would they
// input data?", and for filter cards, "if it's cumbersome, it's not gonna
// work". So:
//   - A chart and a table are one box each. A line is a row, a comma splits
//     the columns, and a paste from a spreadsheet works as is.
//   - Everything with several parts (cards, steps, questions) is the same
//     short form repeated, with Add and Remove.
//   - A filter card's labels are pressed from the labels already in use.
//
// builder.jsx hands this file its own pieces (kit), so the two never import
// each other: F, Marks, Upload, ImageFields, AUD, GLYPH, toast.

import { CHARTS, MAX_CARDS, chartRows, tableOf, tagsOf, numOf } from "./model.js";
import { clearVotes } from "./client.js";

const has = (s) => !!String(s || "").trim();
const CHECK = { display: "flex", gap: 10, alignItems: "center", minHeight: 44 };
const TWO = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 };

export const EXTRA_FORMS = ["divider", "person", "chart", "table", "guess", "flip", "tap", "cards", "more", "views", "scroll", "quizplus", "poll"];

export function ExtraEditor({ b, set, sources, classId, as, onNewSource, kit }) {
  const { F, Marks, Upload, ImageFields, AUD, GLYPH, toast } = kit;
  const M = { sources, onNewSource };   // what a box with Bold, Italic and the source link needs
  const named = sources.filter(s => s.title || s.author);
  const Source = ({ value, onPick, must }) => <>
    <label className="f"><span>Source</span><select value={value || ""} onChange={e => (e.target.value === "+" ? onNewSource() : onPick(e.target.value))}>
      <option value="">{must ? "Choose a source" : "None"}</option>
      {named.map(s => <option key={s.id} value={s.id}>{(s.author || s.title).slice(0, 50)}{s.year ? " " + s.year : ""}</option>)}
      <option value="+">Add a new source</option>
    </select></label>
    {must && !named.some(s => s.id === value) && <p className="err">This card needs a source.</p>}
  </>;

  // The same short form once for each card, step or question.
  const Rows = ({ k, blank, one, min = 1, max = MAX_CARDS, children }) => {   // called, never rendered: a component made here would be new on every key press
    const list = b[k] || [];
    const patch = (i, p) => set({ [k]: list.map((x, n) => (n === i ? { ...x, ...p } : x)) });
    const move = (i, d) => { const j = i + d; if (j < 0 || j >= list.length) return; const next = [...list]; [next[i], next[j]] = [next[j], next[i]]; set({ [k]: next }); };
    return <>
      {list.map((x, i) => <div className="item" key={i}><div className="bd" style={{ paddingTop: 12 }}>
        <div className="rowhd"><b>{one} {i + 1}</b>
          <button type="button" className="ic" aria-label={"Move " + one.toLowerCase() + " " + (i + 1) + " up"} disabled={i === 0} onClick={() => move(i, -1)}>{GLYPH.up}</button>
          <button type="button" className="ic" aria-label={"Move " + one.toLowerCase() + " " + (i + 1) + " down"} disabled={i === list.length - 1} onClick={() => move(i, 1)}>{GLYPH.down}</button>
          {list.length > min && <button type="button" className="ic" aria-label={"Remove " + one.toLowerCase() + " " + (i + 1)} onClick={() => set({ [k]: list.filter((_, n) => n !== i) })}>{GLYPH.x}</button>}
        </div>
        {children(x, i, p => patch(i, p))}
      </div></div>)}
      {list.length < max
        ? <button type="button" className="btn ghost" onClick={() => set({ [k]: [...list, { ...blank }] })}>{GLYPH.plus} Add {/^[aeiou]/i.test(one) ? "an" : "a"} {one.toLowerCase()}</button>
        : <p className="tip">{max} is the most this block holds.</p>}
    </>;
  };
  const Answers = ({ q, patch, name }) => { const os = q.options || [];
    return <>
      {os.map((o, i) => <label className="f" key={i}><span>Answer {i + 1}{name && <em><input type="radio" name={name} checked={q.right === i} onChange={() => patch({ right: i })} /> the right answer</em>}</span><input type="text" value={o} onChange={e => patch({ options: os.map((x, n) => (n === i ? e.target.value : x)) })} /></label>)}
      <div className="rowb" style={{ marginBottom: 12 }}>
        {os.length < 6 && <button type="button" className="btn ghost sm" onClick={() => patch({ options: [...os, ""] })}>Add an answer</button>}
        {os.length > 2 && <button type="button" className="btn ghost sm" onClick={() => patch({ options: os.slice(0, -1), ...(name ? { right: Math.min(q.right || 0, os.length - 2) } : {}) })}>Remove the last answer</button>}
      </div>
    </>; };
  const Units = () => <div style={TWO}><F label="Before each number" value={b.pre} onChange={v => set({ pre: v })} placeholder="$" /><F label="After each number" value={b.post} onChange={v => set({ post: v })} placeholder="%" /></div>;

  if (b.t === "divider") return <p className="say">A divider has nothing to fill in. Drag the divider to where one part of the page ends.</p>;

  if (b.t === "person") return <>
    <ImageFields classId={classId} as={as} url={b.url} alt={b.alt} credit={b.credit} noCap set={set} />
    <F label="Name" value={b.name} onChange={v => set({ name: v })} />
    <F label="Who the person is" value={b.role} onChange={v => set({ role: v })} placeholder="Senior, first in her family at college" />
    <F label="A few words about the person, or a line the person said" area value={b.text} onChange={v => set({ text: v })} />
    <label className="f"><span>A clip of the person talking<em>if you have one</em></span></label>
    {has(b.audio) && <audio controls preload="metadata" src={b.audio} style={{ width: "100%", marginBottom: 8 }} />}
    <Upload classId={classId} as={as} accept={AUD} what="Audio clip" say={b.audio ? "Replace the audio file" : "Choose an audio file: m4a, mp3, wav or aac"} onDone={o => set({ audio: o.url })} />
    {has(b.audio) && <button type="button" className="btn ghost sm" onClick={() => set({ audio: "" })}>Remove the clip</button>}
  </>;

  if (b.t === "chart") {
    const rows = chartRows(b.data), typed = String(b.data || "").split("\n").filter(l => l.trim()).length;
    return <>
      <label className="f"><span>Kind of chart</span></label>
      <div className="ptabs">{CHARTS.map(c => <button type="button" key={c.id} aria-current={(b.kind || "bar") === c.id} onClick={() => set({ kind: c.id })}>{c.name}</button>)}</div>
      <F label="Title" value={b.title} onChange={v => set({ title: v })} />
      <F label="Your numbers" area rows={7} value={b.data} onChange={v => set({ data: v })} hint={rows.length === 1 ? "1 row read" : rows.length + " rows read"} placeholder={"First-years, 42\nSophomores, 35\nJuniors, 28"} />
      {typed > rows.length && <p className="err">{typed - rows.length === 1 ? "1 line has" : typed - rows.length + " lines have"} no number yet. A line is a label, a comma, then a number.</p>}
      <p className="tip" style={{ margin: "-6px 0 14px" }}>A line for each row: the label, a comma, the number. Or copy two columns from a spreadsheet and paste them here.{(b.kind === "donut" || b.kind === "parts") && " This chart shows parts of a whole, so every number is a share of the total."}</p>
      {Units()}
      {Source({ value: b.source, onPick: v => set({ source: v }) })}
    </>;
  }

  if (b.t === "table") {
    const { head, rows } = tableOf(b.data);
    return <>
      <F label="Title" value={b.title} onChange={v => set({ title: v })} />
      <F label="Your table" area rows={8} value={b.data} onChange={v => set({ data: v })} hint={head.length ? `${rows.length} ${rows.length === 1 ? "row" : "rows"}, ${head.length} ${head.length === 1 ? "column" : "columns"}` : ""} placeholder={"School, Students, Tuition\nSanta Clara, 9015, $61,293\nGonzaga, 7381, $55,480"} />
      <p className="tip" style={{ margin: "-6px 0 14px" }}>The first line is the headings. Copy the cells from a spreadsheet and paste them here, or type a comma between columns. A cell with a comma inside has to come from a paste.</p>
      {Source({ value: b.source, onPick: v => set({ source: v }) })}
    </>;
  }

  if (b.t === "guess") return <>
    <F label="The question" value={b.q} onChange={v => set({ q: v })} placeholder="What share of students work a job during the school year?" />
    <F label="The answer, as a number" value={b.real} onChange={v => set({ real: v })} placeholder="43" />
    {has(b.real) && !Number.isFinite(numOf(b.real)) && <p className="err">The answer has to be a number.</p>}
    <div style={TWO}><F label="Lowest guess" value={b.min} onChange={v => set({ min: v })} /><F label="Highest guess" value={b.max} onChange={v => set({ max: v })} /></div>
    {Units()}
    <Marks {...M} label="What the reader sees after guessing" value={b.ans} onChange={v => set({ ans: v })} />
    {Source({ value: b.source, onPick: v => set({ source: v }) })}
  </>;

  if (b.t === "flip") return <>
    <label className="f" style={CHECK}><input type="checkbox" checked={!!b.pics} onChange={e => set({ pics: e.target.checked })} /> A round picture on the front of each card</label>
    <label className="f" style={CHECK}><input type="checkbox" checked={!!b.auto} onChange={e => set({ auto: e.target.checked })} /> Cards turn over when the reader scrolls to them</label>
    {Rows({ k: "cards", one: "Card", min: 1, max: MAX_CARDS, blank: { front: "", back: "", url: "", alt: "", credit: "" }, children: (c, i, p) => <>
      <F label="Front" value={c.front} onChange={v => p({ front: v })} placeholder="A question, a name or a term" />
      <Marks {...M} label="Back" value={c.back} onChange={v => p({ back: v })} />
      {b.pics && <ImageFields classId={classId} as={as} url={c.url} alt={c.alt} credit={c.credit} noCap set={p} />}
    </> })}
  </>;

  if (b.t === "tap") return <>
    <p className="say">The reader sees one card at a time and presses for the next. Every card names its source.</p>
    {Rows({ k: "cards", one: "Card", min: 1, max: MAX_CARDS, blank: { n: "", text: "", source: "" }, children: (c, i, p) => <>
      <F label="The number, or a word or two" value={c.n} onChange={v => p({ n: v })} placeholder="72%" />
      <F label="The line under the number" area rows={2} value={c.text} onChange={v => p({ text: v })} />
      {Source({ value: c.source, onPick: v => p({ source: v }), must: true })}
    </> })}
  </>;

  if (b.t === "cards") {
    const all = [...new Set((b.cards || []).flatMap(c => tagsOf(c.tags)))];
    return <>
      <p className="say">Give each card a label or two. The labels become buttons, and a reader presses one to see only those cards.</p>
      {Rows({ k: "cards", one: "Card", min: 1, max: 24, blank: { title: "", text: "", tags: "" }, children: (c, i, p) => { const mine = tagsOf(c.tags); return <>
        <F label="Title" value={c.title} onChange={v => p({ title: v })} />
        <Marks {...M} label="Text" rows={2} value={c.text} onChange={v => p({ text: v })} />
        <F label="Labels" value={c.tags} onChange={v => p({ tags: v })} placeholder="Housing, Money" hint="a comma between labels" />
        {all.length > 0 && <div className="ptabs">{all.map(t => <button type="button" key={t} aria-current={mine.includes(t)} onClick={() => p({ tags: (mine.includes(t) ? mine.filter(x => x !== t) : [...mine, t]).join(", ") })}>{t}</button>)}</div>}
      </>; } })}
    </>;
  }

  if (b.t === "more") return <>{Rows({ k: "rows", one: "Expander", min: 1, max: MAX_CARDS, blank: { title: "", text: "" }, children: (r, i, p) => <>
    <F label="The line the reader presses" value={r.title} onChange={v => p({ title: v })} />
    <Marks {...M} label="What opens underneath" rows={4} value={r.text} onChange={v => p({ text: v })} />
  </> })}</>;

  if (b.t === "views") return <>
    <p className="say">Two or three takes on one thing: two sides of an argument, then and now, three people on one question. The reader presses a button to change views.</p>
    {Rows({ k: "tabs", one: "View", min: 2, max: 3, blank: { name: "", text: "", url: "", alt: "", credit: "" }, children: (t, i, p) => <>
      <F label="Name on the button" value={t.name} onChange={v => p({ name: v })} placeholder={i === 0 ? "For" : i === 1 ? "Against" : ""} />
      <Marks {...M} label="Text" rows={4} value={t.text} onChange={v => p({ text: v })} />
      <ImageFields classId={classId} as={as} url={t.url} alt={t.alt} credit={t.credit} noCap set={p} />
    </> })}
  </>;

  if (b.t === "scroll") return <>
    <p className="say">Each step is a picture and a few sentences. As the reader scrolls, the sentences pass and the picture changes. A step with no picture keeps the last picture.</p>
    {Rows({ k: "steps", one: "Step", min: 1, max: 8, blank: { url: "", alt: "", credit: "", text: "" }, children: (s, i, p) => <>
      <Marks {...M} label="What the reader reads at this step" rows={3} value={s.text} onChange={v => p({ text: v })} />
      <ImageFields classId={classId} as={as} url={s.url} alt={s.alt} credit={s.credit} noCap set={p} />
    </> })}
  </>;

  if (b.t === "quizplus") return <>{Rows({ k: "qs", one: "Question", min: 1, max: 10, blank: { q: "", options: ["", ""], right: 0, ans: "" }, children: (q, i, p) => <>
    <F label="The question" value={q.q} onChange={v => p({ q: v })} />
    {Answers({ q: q, patch: p, name: "right-" + b.id + "-" + i })}
    <F label="What the reader sees after answering" area rows={2} value={q.ans} onChange={v => p({ ans: v })} />
  </> })}</>;

  if (b.t === "poll") return <>
    <F label="The question" value={b.q} onChange={v => set({ q: v })} />
    {Answers({ q: b, patch: set })}
    <p className="tip" style={{ margin: "0 0 14px" }}>A reader picks once and then sees how everyone voted. Votes are counted on the page a reader opens, never here in the builder. No names are kept.</p>
    <button type="button" className="btn ghost sm" onClick={() => clearVotes(classId, b.id, as).then(() => toast("Votes cleared")).catch(e => toast(e.message || "The votes did not clear"))}>Clear the votes so far</button>
  </>;

  return null;
}
