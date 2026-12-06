// The review of final project pre-production: what is checked in each class,
// the lines a team reads, and how Claude's read and his calls become the card
// a team gets back. Plain JS, no React: the server imports this file too.
//
// Andrew, 2026-12-03, on what to push COMM 3 to do: pages that are
// "interesting, thematic, conceptual, as opposed to 'one page for interviews,
// one page for sources'", a topic "strongly connected to social justice" ("clear
// connection to a marginalized group"), the "4 framing parts well defined?
// what's happening, why, who's good and bad, where do we go from here?", and
// "good ideas of sources and interviews". The four parts are labelled by
// Entman's four functions of a frame: "use entmanns framing therory."
//
// Three files in the private instructor bucket, beside the projects:
//   exhibits/<class>/_read.json   Claude's read, { reads: { [project id]: read } },
//                                 put there by scripts/final-pre-read-push.mjs
//   exhibits/<class>/_pre.json    his side, { [project id]: { note, work, his,
//                                 src, sent, approved, grade } }, written from
//                                 the review page
// A team sees nothing of either until he presses Send feedback or Approve.

export const PRE_AID = "final-pre";

// group: the heading a tile sits under. from: the answer a tile quotes.
const PAGES = { k: "pages", name: "Pages", group: "top" };
const INTERVIEW = { k: "interview", name: "Interview", group: "src" };
export const PRE_CHECKS = {
  comm3: [
    PAGES,
    { k: "justice", name: "Social justice", group: "top" },
    { k: "problem", name: "Define the problem", group: "frame" },
    { k: "cause", name: "Diagnose the cause", group: "frame" },
    { k: "moral", name: "Make a moral judgment", group: "frame" },
    { k: "remedy", name: "Suggest a remedy", group: "frame" },
    INTERVIEW,
    { k: "part", name: "Your part in this", group: "more" },
  ],
  // Andrew picked these seven for COMM 118 on 2026-12-03; "sources" is the line below.
  comm118: [
    PAGES,
    { k: "concepts", name: "Concepts from class", group: "concepts" },
    { k: "three", name: "Three concepts", group: "concepts" },
    { k: "define", name: "Definitions", group: "concepts" },
    { k: "unique", name: "What makes it unique", group: "more" },
    INTERVIEW,
  ],
};
export const checksOf = (cls) => PRE_CHECKS[cls] || PRE_CHECKS.comm3;
export const PRE_GROUPS = [
  ["top", "Your pages and your topic"],
  ["frame", "Your framing"],
  ["concepts", "Your concepts"],
  ["src", "Interviews and sources"],
  ["more", "The rest"],
];

// Andrew, 2026-12-03: "make it a box: 'reminder: while I didn't ask you yet
// about ... make sure to implement it into your story, at least in a subtle
// way' and if they did address it, give them credit." The words between are
// his name for the part. Later that day, of "who's good and bad": "actually it
// should be who we might want to root for or against, at least in a subtle way."
export const MORAL_REMINDER = "Reminder: while I didn't ask you yet about who we might want to root for or against in your story, make sure to implement it into your story, at least in a subtle way.";

// Andrew, 2026-12-03: a box that says "either something like good sources keep
// building, sources need work, or remember for the final you should be very
// well sourced", and "for all three mention I want many sources. well sourced."
export const SOURCE_LINES = {
  good: "Good sources, keep building. For the final I want many sources. Be well sourced.",
  work: "Your sources need work. For the final I want many sources. Be well sourced.",
  none: "Remember, for the final you should be very well sourced. I want many sources.",
};
export const SOURCE_SAY = { good: "Good sources", work: "Sources need work", none: "None named yet" };

// Andrew, 2026-12-03, on the fewest pages: "if they have fewer than 4, reminder".
export const PAGE_FLOOR = 4;
export const FEW_PAGES = "Reminder: an exhibit should have at least four pages.";

// His two lines to every team, combined in his own words on 2026-12-03: "This
// is a good start. At the same time, I want these projects to be as strong as
// possible and a green check..." The rest is his two earlier sentences.
export const KEEP_LINE = "This is a good start. At the same time, I want these projects to be as strong as possible, and a green check does not mean there isn't room for improvement in that area. Yes, I want you to update these, but there's a lot more to do for this project to be great work. Take all the things we've learned in class and make something that is high quality, creative work.";

// What the final needs, off each class's checklist. He said yes to reminding them.
export const FINAL_NEEDS = {
  comm3: "The final needs an audio clip, an interview, images or video, and at least 5 sources, 2 of them academic.",
  comm118: "The final needs 5 academic and 5 popular press sources, 3 concepts, an audio clip, and 10 images, graphics, videos or interactive things.",
};

// "or a not quite if it sucks, i'll say so". On time is Complete; a first
// submit after the deadline is Late but complete.
export const PRE_GRADES = [["complete", "Complete"], ["late-c", "Late but complete"], ["notquite", "Not quite"]];
export const gradeFor = (handedFirst, due) => (handedFirst && handedFirst > Date.parse(due) ? "late-c" : "complete");

/** A tile's mark once his call is counted: his.ok outranks the read's. */
export const okOf = (read, pre, k) => (typeof pre?.his?.[k]?.ok === "boolean" ? pre.his[k].ok : !!read?.checks?.[k]?.ok);

/** The things to work on as he left them, or Claude's draft when he has not touched the box. */
// Andrew, 2026-12-03: "overall is not something to work on. that's a good line
// to add to the top, but let's make 3 things to work on for all students." So
// a read carries `top`, one line of what is working, and it leads the card
// with no number; the three numbered things follow.
export const workOf = (read, pre) => (typeof pre?.work === "string" ? pre.work : [read?.top || "", ...(read?.work || []).map((w, i) => (i + 1) + ". " + w)].filter(Boolean).join("\n\n"));

/**
 * The card a team reads: his note, the things to work on, a mark and the
 * team's own words for each check, the sources line. None of Claude's read of
 * the team for him (`mine`) is in this.
 */
export function feedbackOf(cls, read, pre, { approved = false, pages = null } = {}) {
  if (!read && !pre) return null;
  const tiles = checksOf(cls).filter(c => read?.checks?.[c.k] || pre?.his?.[c.k]).map(c => {
    const r = read?.checks?.[c.k] || {};
    const ok = okOf(read, pre, c.k);
    return { k: c.k, name: c.name, group: c.group, ok, quote: r.quote || "", list: r.list || null, from: r.from || "", say: String(pre?.his?.[c.k]?.say || "").trim(),
      ...(c.k === "moral" && !ok ? { reminder: MORAL_REMINDER } : {}) };
  });
  const src = pre?.src || read?.sources || "none";
  return {
    approved, note: String(pre?.note || "").trim(), work: workOf(read, pre).trim(), tiles,
    sources: SOURCE_LINES[src] || SOURCE_LINES.none,
    few: pages != null && pages < PAGE_FLOOR ? FEW_PAGES : "",
    keep: KEEP_LINE, needs: FINAL_NEEDS[cls] || "",
  };
}

/** What a read was made from, to say later what a team changed: { field: text }. */
export function snapOf(p) {
  const out = { headline: p.headline || "", summary: p.summary || "", topic: [p.topic?.text, p.topic?.change].filter(Boolean).join(" | "), way: p.way || "" };
  (p.answers || []).forEach(a => { out["q_" + a.k] = a.text || ""; });
  if (p.part) out.part = p.part.text || "";
  // Trimmed, the way the pull and the TA read them: a space left after a page
  // name is not a change to the work (2026-12-06, a late hand-in read as changed).
  out.pages = (p.pages || []).map(g => String(g.name || "").trim() + ": " + String(g.plan || "").trim()).join("\n");
  return out;
}
