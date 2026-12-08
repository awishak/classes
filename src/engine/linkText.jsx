// Words with the addresses in them drawn as links.
//
// A message is plain text, and a student who pastes their Google Doc, or
// Andrew who points at a challenge, was leaving an address nobody could
// press. Andrew, 2026-11-13: "let us link to assignments and pages in the
// inbox." `onOpen(href)` gets first say on a press; when it returns true the
// press is its to handle (the inbox opens the file in the popup), otherwise
// the link opens in a tab of its own.

const ADDRESS = /(https?:\/\/[^\s<>"]*[^\s<>".,;:!?)\]'])/g;

// A challenge named in a message, drawn as a highlighted link to it.
//
// Andrew, 2026-12-08: "can we start doing highlights? when i or a student
// mentions a page or an assignment, can we turn that into a highlighted link
// ... if they mention their assignment, can we get a link that takes me
// straight there," and "allow them to tag assignments." A tag is the
// challenge's own title in the words (the Tag menu on the message box writes
// it). The first version took only a whole title, and he said: "we also need
// some key words like final or project."
//
// So any run of a title's words counts, down to one word: "final", "project",
// "pre production document", "turkey bowl". When a run is in more than one
// title, the challenge it names is the one it covers most of ("final" is
// half of Final project and a third of Final pre-production document), and
// between equals the one due nearest today. A single word has to be five
// letters or more and not one of the plain words in PLAIN, or every "week"
// and "team" in a message would light up. A plural s is allowed.
//
// A student's link opens the challenge. His opens Grade Flow on it, unless
// the screen takes the press itself (`onMention`) to open that student's work.
const PLAIN = new Set(["week", "weekly", "class", "check", "team", "teams", "communication", "concepts", "version", "language", "sport", "sports", "document", "about", "first", "second", "third", "their", "there", "which", "other"]);
const SMALL = new Set(["a", "an", "and", "the", "of", "in", "on", "to", "for", "with", "or"]);
const norm = (w) => String(w).toLowerCase().replace(/[\s-]+/g, " ").trim();
const loose = (words) => words.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[\s-]+/g, "[\\s-]+");
const dueAt = (asg) => { const d = asg.due ? Date.parse(asg.due + ", " + new Date().getFullYear()) : NaN; return Number.isNaN(d) ? 0 : d; };
// `workOf(asg)` is his, in a message from one student: the address of that
// student's own work on the challenge (theirWork.js), opened in a tab of its own.
export function mentionsOf(config, assignments, instructor, now = Date.now(), workOf = null) {
  const best = new Map();
  (assignments || []).forEach(asg => {
    const title = String(asg.title || "").trim();
    const words = title.split(/\s+/).map(w => w.replace(/^[^\w]+|[^\w]+$/g, "")).filter(Boolean);
    for (let n = words.length; n >= 1; n--) for (let i = 0; i + n <= words.length; i++) {
      const run = words.slice(i, i + n), key = norm(run.join(" "));
      if (SMALL.has(run[0].toLowerCase()) || SMALL.has(run[n - 1].toLowerCase())) continue;
      if (n === 1 && (key.length < 5 || PLAIN.has(key) || /^\d+$/.test(key))) continue;
      if (run.every(w => PLAIN.has(w.toLowerCase()) || SMALL.has(w.toLowerCase()) || /^\d+$/.test(w))) continue;
      const cand = { asg, share: n / words.length, far: Math.abs(dueAt(asg) - now) };
      const was = best.get(key);
      if (!was || cand.share > was.share || (cand.share === was.share && cand.far < was.far)) best.set(key, { ...cand, words: run.join(" ") });
    }
  });
  return [...best.entries()].map(([key, { asg, words }]) => ({
    key, words, aid: asg.id, title: asg.title, own: !!(workOf && workOf(asg)),
    href: workOf && workOf(asg) ? workOf(asg) : instructor ? "/grades/" + config.id + "/flow?a=" + encodeURIComponent(asg.id) : config.path + "/challenges/" + encodeURIComponent(asg.id),
  })).sort((x, y) => y.words.length - x.words.length);
}
const TAG = { background: "var(--pt-due, #fdf1e6)", color: "inherit", fontWeight: 600, textDecoration: "none", borderRadius: 6, padding: "1px 5px", boxShadow: "inset 0 -2px 0 rgba(124,58,5,.35)" };

function tagged(text, mentions, onMention, k) {
  if (!mentions || !mentions.length || !text) return text;
  const find = new RegExp("(?<![\\w-])((?:" + mentions.map(m => loose(m.words)).join("|") + ")s?)(?![\\w-])", "gi");
  const by = new Map(mentions.map(m => [m.key, m]));
  return text.split(find).map((part, i) => {
    if (!(i % 2)) return part;
    const m = by.get(norm(part)) || by.get(norm(part).replace(/s$/, ""));
    if (!m) return part;
    return <a key={k + "-" + i} href={m.href} title={m.title} style={TAG} target={m.own ? "_blank" : undefined} rel={m.own ? "noopener" : undefined} onClick={onMention ? (e) => { if (onMention(m)) e.preventDefault(); } : undefined}>{part}</a>;
  });
}

export function Linked({ text, onOpen, mentions, onMention }) {
  return String(text || "").split(ADDRESS).map((part, i) => i % 2 ? (
    <a key={i} href={part} target="_blank" rel="noopener" style={{ color: "inherit", textDecoration: "underline", overflowWrap: "anywhere" }}
      onClick={onOpen ? (e) => { if (onOpen(part)) e.preventDefault(); } : undefined}>{part}</a>
  ) : tagged(part, mentions, onMention, i));
}
