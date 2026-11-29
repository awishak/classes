// The tells of AI-style writing, counted in every COMM 3 audio story.
//
// Andrew, 2026-11-28: "put a page on there that shows me all the tells of
// chatgpt or claude style writing ... and show me how each student in the
// entire class matches up against it. like i don't know 10-25 types of tells.
// and then count the entire papers for them, and give me scores. and how many
// of the categories they hit."
//
// The count is made off the transcripts by scripts/comm3-audio-story-ai.mjs,
// one pattern a tell, and kept in the private instructor bucket because the
// file names students and this repo is public. /api/sitdown-sheet
// ?sheet=audio-story-ai hands the file to a signed-in instructor and nobody
// else. No student route reads the file. Every counted sentence is in the
// file, so the page shows what was counted and he can disagree with a line.

import { useMemo, useState } from "react";
import { Shell, useInstructorRead } from "./control.jsx";
import * as TOKENS from "../tokens.js";

// One measure against the count per 1,000 words, a dot a story. The dot is a
// button, so a story far from the rest can be opened.
function Scatter({ c, students, onPick }) {
  const rows = students.filter(s => s[c.x] != null);
  const W = 340, H = 230, L0 = 44, B0 = 34, T0 = 10, R0 = 12;
  const xs = rows.map(s => s[c.x]), ys = rows.map(s => s.per);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y1 = Math.max(...ys, 1);
  const px = (v) => L0 + (x1 === x0 ? 0.5 : (v - x0) / (x1 - x0)) * (W - L0 - R0);
  const py = (v) => H - B0 - (v / y1) * (H - B0 - T0);
  return (
    <figure className="aai-plot">
      <figcaption><strong>{c.name}</strong><span>Correlation {c.r.toFixed(2)}, by rank {c.rho.toFixed(2)}, {c.n} stories</span></figcaption>
      <svg viewBox={"0 0 " + W + " " + H} role="img" aria-label={c.name + " against the count per 1,000 words"}>
        <line x1={L0} y1={H - B0} x2={W - R0} y2={H - B0} className="aai-axis" />
        <line x1={L0} y1={T0} x2={L0} y2={H - B0} className="aai-axis" />
        <text x={L0} y={H - 12} className="aai-tick">{x0}</text>
        <text x={W - R0} y={H - 12} className="aai-tick" textAnchor="end">{x1}</text>
        <text x={L0 - 6} y={H - B0} className="aai-tick" textAnchor="end">0</text>
        <text x={L0 - 6} y={T0 + 10} className="aai-tick" textAnchor="end">{y1}</text>
        {rows.map(s => <circle key={s.id} cx={px(s[c.x])} cy={py(s.per)} r="5" className="aai-dot" onClick={() => onPick(s.id)}><title>{s.name + ": " + s[c.x] + ", " + s.per + " per 1,000 words"}</title></circle>)}
      </svg>
      <span>{c.what} Up the side is the count per 1,000 words.</span>
    </figure>
  );
}

const READ_SAY = { strong: "Sounds like ChatGPT", some: "Partly sounds like ChatGPT", little: "Sounds like the student" };
const RULES = [
  "Every tell is a pattern run over the counted sentences, so the count is the same on every run.",
  "A pattern cannot tell who wrote a sentence. A person says not just and can help too, so one hit means little and a pile of them across many tells means more.",
  "Interview is not counted, and neither is the last sentence before each interview stretch. The stretches come from the story's timeline on the review page. A broadcast clip is still counted.",
  "Per 1,000 words is the total count over the words in the counted sentences, so a short story and a long one compare.",
  "Tells hit is how many of the tells turn up at least once.",
  "The read column is the earlier judgment made by reading each transcript whole. The two do not always agree.",
  "A transcript with few full stops gives the sentence patterns less to find.",
  "A correlation runs from -1 to 1 and 0 is no link. With 56 stories, anything between -0.26 and 0.26 is what chance alone produces.",
  "Late challenges counts a challenge marked Late but complete or Completed with Revisions, plus a visual or audio story first submitted past its deadline. Work never turned in is not counted as late.",
];

const Bar = ({ n, max, children }) => <span className="aai-bar"><i style={{ width: Math.round((max ? n / max : 0) * 110) }} />{children}</span>;

export function AudioStoryAI({ config }) {
  const file = useInstructorRead(config, "audio-story-ai");
  const [sort, setSort] = useState("per");
  const [who, setWho] = useState("");
  const tells = useMemo(() => (file && Array.isArray(file.tells) ? file.tells : []), [file]);
  const corr = useMemo(() => (file && Array.isArray(file.corr) ? file.corr : []), [file]);
  const students = useMemo(() => (file && Array.isArray(file.students) ? file.students.filter(s => !s.none) : []), [file]);

  if (file === undefined) return <Shell config={config}><p className="aai-p">Loading the count.</p></Shell>;
  if (!file) return <Shell config={config}><p className="aai-p">No count is written for this class yet.</p></Shell>;

  const open = (id) => { setWho(id); setTimeout(() => { const el = document.getElementById("aai-detail"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 0); };
  const Name = ({ s }) => <button type="button" className="aai-name pt-focus" onClick={() => open(s.id)}>{s.name}</button>;
  const Th = ({ k, children }) => <th><button type="button" className="aai-th pt-focus" onClick={() => setSort(k)}>{children}</button></th>;
  const val = (s) => (sort === "name" ? s.name : sort === "read" ? ["strong", "some", "little", ""].indexOf(s.read || "") : -(s[sort] || 0));
  const rows = students.slice().sort((x, y) => { const a = val(x), b = val(y); return a < b ? -1 : a > b ? 1 : x.name.localeCompare(y.name); });
  const maxPer = Math.max(1, ...students.map(s => s.per)), maxCell = Math.max(1, ...students.flatMap(s => Object.values(s.counts)));
  // Each tell's example is the first counted sentence from the story that hits the tell most.
  const about = tells.map(t => {
    const hit = students.filter(s => s.counts[t.id]);
    const top = hit.slice().sort((x, y) => y.counts[t.id] - x.counts[t.id] || y.per - x.per)[0];
    return { ...t, stories: hit.length, total: hit.reduce((n, s) => n + s.counts[t.id], 0), example: top ? top.lines[t.id][0].s : "", from: top ? top.name : "" };
  });
  const picked = students.find(s => s.id === who);

  return (
    <Shell config={config}>
      <style>{CSS}</style>
      <header>
        <h1 className="pt-h1">AI style</h1>
      </header>

      <section className="aai-sec">
        <h2 className="aai-h">The tells</h2>
        <div className="aai-scroll"><table className="aai-t">
          <thead><tr><th>No.</th><th>Tell</th><th>From a story in this class</th><th>Stories</th><th>Count</th></tr></thead>
          <tbody>
            {about.map((t, i) => (
              <tr key={t.id}>
                <td>{i + 1}</td>
                <td className="aai-tell"><strong>{t.name}</strong><span>{t.what}</span></td>
                <td className="aai-ex">{t.example ? <><q>{t.example}</q><span>{t.from}</span></> : null}</td>
                <td><Bar n={t.stories} max={students.length}>{t.stories} of {students.length}</Bar></td>
                <td>{t.total}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </section>

      <section className="aai-sec">
        <h2 className="aai-h">Everyone</h2>
        <div className="aai-scroll"><table className="aai-t">
          <thead><tr><Th k="name">Student</Th><Th k="per">Per 1,000 words</Th><Th k="total">Count</Th><Th k="hit">Tells hit</Th><Th k="words">Words</Th><Th k="read">Read</Th></tr></thead>
          <tbody>
            {rows.map(s => (
              <tr key={s.id} className={s.id === who ? "on" : ""}>
                <td className="aai-nm"><Name s={s} /></td>
                <td><Bar n={s.per} max={maxPer}>{s.per}</Bar></td>
                <td>{s.total}</td>
                <td><Bar n={s.hit} max={tells.length}>{s.hit} of {tells.length}</Bar></td>
                <td>{s.words}</td>
                <td>{READ_SAY[s.read] || ""}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </section>

      {corr.length ? (
        <section className="aai-sec">
          <h2 className="aai-h">Against the rest of the term</h2>
          <div className="aai-plots">
            {corr.filter(c => c.y === "per").map(c => <Scatter key={c.x} c={c} students={students} onPick={open} />)}
          </div>
          <div className="aai-scroll"><table className="aai-t">
            <thead><tr><th>Measure</th><th>Against</th><th>Stories</th><th>Correlation</th><th>By rank</th></tr></thead>
            <tbody>
              {corr.map(c => (
                <tr key={c.x + c.y}>
                  <td className="aai-tell"><strong>{c.name}</strong><span>{c.what}</span></td>
                  <td>{c.yname}</td>
                  <td>{c.n}</td>
                  <td><Bar n={Math.abs(c.r)} max={1}>{c.r.toFixed(2)}</Bar></td>
                  <td><Bar n={Math.abs(c.rho)} max={1}>{c.rho.toFixed(2)}</Bar></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </section>
      ) : null}

      {picked ? (
        <section id="aai-detail" className="aai-detail">
          <h3 className="aai-h3">{picked.name}</h3>
          <p className="aai-hd"><strong>{String(picked.headline || "").trim()}</strong>. {picked.total} counted in {picked.words} words, {picked.per} per 1,000. {picked.hit} of {tells.length} tells. {picked.left ? picked.left.interview + " words of interview and " + picked.left.before.length + " lines before an interview left out. " : ""}{READ_SAY[picked.read] ? READ_SAY[picked.read] + ". " : ""}<a className="pt-focus" href={"?review&st=" + encodeURIComponent(picked.id)}>Open on the review page</a></p>
          {tells.filter(t => picked.counts[t.id]).sort((x, y) => picked.counts[y.id] - picked.counts[x.id]).map(t => (
            <div key={t.id} className="aai-group">
              <h4 className="aai-h4"><span className="aai-n">{picked.counts[t.id]}</span>{t.name}</h4>
              {picked.lines[t.id].map((l, i) => <p key={i}><span className="aai-at">{l.at}</span><q>{l.s}</q></p>)}
            </div>
          ))}
          {picked.left && picked.left.before.length ? (
            <div className="aai-group">
              <h4 className="aai-h4"><span className="aai-n">{picked.left.before.length}</span>Left out, the line before an interview</h4>
              {picked.left.before.map((l, i) => <p key={i}><span className="aai-at">{l.at}</span><q>{l.s}</q></p>)}
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="aai-sec">
        <h2 className="aai-h">Every student against every tell</h2>
        <div className="aai-scroll"><table className="aai-t aai-grid">
          <thead><tr><th>Student</th>{tells.map((t, i) => <th key={t.id} title={t.name}>{i + 1}</th>)}</tr></thead>
          <tbody>
            {rows.map(s => (
              <tr key={s.id} className={s.id === who ? "on" : ""}>
                <td className="aai-nm"><Name s={s} /></td>
                {tells.map(t => { const n = s.counts[t.id] || 0; return <td key={t.id} className={n ? "aai-cell" : ""} style={n ? { "--aai-k": Math.round(25 + 75 * Math.min(1, n / Math.min(6, maxCell))) + "%" } : undefined} title={t.name}>{n || ""}</td>; })}
              </tr>
            ))}
          </tbody>
        </table></div>
      </section>

      <section className="aai-sec">
        <h2 className="aai-h">Rules</h2>
        <ul className="aai-ul">{RULES.map(t => <li key={t}>{t}</li>)}</ul>
      </section>
    </Shell>
  );
}

const T = TOKENS.TEXT, S = TOKENS.SURFACE, L = TOKENS.LINE;
const CSS = `
.aai-p{font-size:17px;margin:0}
.aai-links{font-size:17px;margin:8px 0 0}
.aai-links a,.aai-hd a{color:var(--ca-accent-ink);font-weight:600}
.aai-sec{margin-top:40px;min-width:0}
.aai-h{font-family:${TOKENS.FONT.label};font-size:14px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;margin:0 0 10px;padding-bottom:8px;border-bottom:3px solid ${T.primary};color:${T.primary}}
.aai-scroll{overflow-x:auto}
.aai-t{border-collapse:collapse;width:100%;font-size:16px;line-height:1.4;font-variant-numeric:tabular-nums;color:${T.primary}}
.aai-t th{font-family:${TOKENS.FONT.label};font-size:12px;letter-spacing:.08em;text-transform:uppercase;text-align:left;padding:8px 10px 8px 0;border-bottom:1px solid ${T.primary};vertical-align:bottom}
.aai-t td{padding:9px 10px 9px 0;border-bottom:1px solid ${L.soft};vertical-align:top}
.aai-t tr.on td{background:${S.sunk}}
.aai-nm{font-weight:600;white-space:nowrap}
.aai-name,.aai-th{font:inherit;letter-spacing:inherit;text-transform:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:left;text-decoration:underline;text-underline-offset:3px}
.aai-tell{min-width:220px;max-width:320px}
.aai-tell strong,.aai-tell span,.aai-ex q,.aai-ex span{display:block}
.aai-ex{min-width:260px}
.aai-ex q{font-style:italic}
.aai-ex span{font-weight:600;margin-top:2px}
.aai-bar{display:flex;align-items:center;gap:8px;min-width:150px;white-space:nowrap}
.aai-bar i{display:block;height:8px;background:${T.primary};border-radius:1px;flex:none}
.aai-grid th,.aai-grid td{text-align:center;padding:6px 4px;min-width:26px}
.aai-grid th:first-child,.aai-grid td:first-child{text-align:left;padding-right:12px}
.aai-cell{font-weight:700;color:${S.page};background:color-mix(in srgb, ${T.primary} var(--aai-k), ${S.page})}
.aai-detail{margin-top:28px;border-top:3px solid ${T.primary};padding-top:16px;font-size:16px;line-height:1.45;color:${T.primary};display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:20px 36px}
.aai-detail>*{min-width:0}
.aai-detail p{margin:0 0 8px}
.aai-h3{font-family:var(--pt-serif);font-size:30px;font-weight:500;margin:0;line-height:1.05;grid-column:1/-1}
.aai-hd{grid-column:1/-1;font-size:18px}
.aai-h4{font-family:${TOKENS.FONT.label};font-size:13px;letter-spacing:.08em;text-transform:uppercase;margin:0 0 6px;display:flex;gap:10px;align-items:center}
.aai-n{display:inline-block;min-width:28px;text-align:center;font-size:15px;font-weight:700;color:${S.page};background:${T.primary};border-radius:4px;padding:2px 6px}
.aai-at{font-weight:600;margin-right:8px}
.aai-group q{font-style:italic}
.aai-plots{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:24px 32px;margin-bottom:24px}
.aai-plot{margin:0;min-width:0;font-size:16px;line-height:1.4;color:${T.primary}}
.aai-plot figcaption strong,.aai-plot figcaption span,.aai-plot>span{display:block}
.aai-plot svg{width:100%;height:auto;display:block;margin:6px 0}
.aai-axis{stroke:${T.primary};stroke-width:1}
.aai-tick{font-size:13px;fill:${T.primary}}
.aai-dot{fill:var(--ca-accent-ink);fill-opacity:.7;stroke:${S.page};stroke-width:1;cursor:pointer}
.aai-ul{margin:0;padding-left:20px;font-size:16px;line-height:1.45;color:${T.primary}}
.aai-ul li{margin:2px 0}
@media (max-width:640px){.aai-nm{white-space:normal}}
`;
