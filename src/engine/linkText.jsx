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
// it), so a title somebody typed by hand is found the same way. Only the
// whole title counts, or the name after its colon ("Turkey Bowl" of "Weekly
// Challenge 4: Turkey Bowl"); a looser match would light up "class" and
// "final" in every other message.
//
// A student's link opens the challenge. His opens Grade Flow on it, unless
// the screen takes the press itself (`onMention`) to open that student's work.
const loose = (words) => words.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/[\s-]+/g, "[\\s-]+");
export function mentionsOf(config, assignments, instructor) {
  const out = [], seen = new Set();
  (assignments || []).forEach(asg => {
    const title = String(asg.title || "").trim(), tail = title.includes(":") ? title.split(":").slice(1).join(":").trim() : "";
    [title, tail].filter(w => w.length >= 6).forEach(words => {
      const key = words.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ words, aid: asg.id, title, href: instructor ? "/grades/" + config.id + "/flow?a=" + encodeURIComponent(asg.id) : config.path + "/challenges/" + encodeURIComponent(asg.id) });
    });
  });
  return out.sort((x, y) => y.words.length - x.words.length);
}
const TAG = { background: "var(--pt-due, #fdf1e6)", color: "inherit", fontWeight: 600, textDecoration: "none", borderRadius: 6, padding: "1px 5px", boxShadow: "inset 0 -2px 0 rgba(124,58,5,.35)" };

function tagged(text, mentions, onMention, k) {
  if (!mentions || !mentions.length || !text) return text;
  const find = new RegExp("(?<![\\w-])(" + mentions.map(m => loose(m.words)).join("|") + ")(?![\\w-])", "gi");
  const same = (x) => x.toLowerCase().replace(/[\s-]+/g, " ");
  return text.split(find).map((part, i) => {
    if (!(i % 2)) return part;
    const m = mentions.find(x => same(x.words) === same(part));
    if (!m) return part;
    return <a key={k + "-" + i} href={m.href} style={TAG} onClick={onMention ? (e) => { if (onMention(m)) e.preventDefault(); } : undefined}>{part}</a>;
  });
}

export function Linked({ text, onOpen, mentions, onMention }) {
  return String(text || "").split(ADDRESS).map((part, i) => i % 2 ? (
    <a key={i} href={part} target="_blank" rel="noopener" style={{ color: "inherit", textDecoration: "underline", overflowWrap: "anywhere" }}
      onClick={onOpen ? (e) => { if (onOpen(part)) e.preventDefault(); } : undefined}>{part}</a>
  ) : tagged(part, mentions, onMention, i));
}
