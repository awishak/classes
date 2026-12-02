// What each block is for, and its small picture. The block list in the
// builder and the guide (guide.jsx) both read these.

export const SAY = {
  text: "Paragraphs, with bold, italic and source links", heading: "A title for a part of the page", quote: "One line, set very large", concept: "A concept, its definition and its source", number: "One statistic, set very large",
  photo: "An image or a graphic you made", gallery: "Several photos a reader flips through", slider: "Two images under one handle",
  audio: "A clip that plays on the page", video: "YouTube, Vimeo or Google Drive", embed: "TikTok, Instagram, Datawrapper or Canva",
  timeline: "Moments down a line", quiz: "A question the reader answers", map: "Places on a real map", link: "A link out, as a card",
  divider: "A line between two parts of the page", person: "A face, a name and a few words about one person",
  chart: "Type your numbers and pick one of five charts", table: "Paste rows from a spreadsheet. A reader sorts by any column", guess: "The reader guesses a number, then sees the answer",
  flip: "A question on the front, the answer on the back", tap: "One big number on each card, pressed through like a story", cards: "A set of cards the reader narrows by label",
  more: "A line that opens to show more", views: "Two or three takes on one thing, a button for each",
  scroll: "A picture stays put while the words scroll past", quizplus: "Several questions and a score at the end", poll: "Readers vote, then see how everyone voted",
};
const P = (d) => <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
export const GLYPH = {
  text: P("M3 5h14M3 9h14M3 13h9"), heading: P("M4 4v12M12 4v12M4 10h8M15 8l2-1v9"), quote: P("M4 12c0-4 1-6 4-7M11 12c0-4 1-6 4-7M4 12h3v3H4zM11 12h3v3h-3z"), concept: P("M10 3a5 5 0 0 0-3 9v2h6v-2a5 5 0 0 0-3-9zM8 17h4"), number: P("M6 16l5-12M11 16l5-12M4 8h13M3 12h13"),
  photo: P("M3 5h14v10H3zM3 13l4-4 3 3 3-2 4 3M13 8h.01"), gallery: P("M5 6h12v9H5zM3 4h12M5 13l3-3 3 2 2-1 4 3"), slider: P("M3 5h14v10H3zM10 3v14M7 9l-2 1.5L7 12M13 9l2 1.5L13 12"),
  audio: P("M4 8v4M7 5v10M10 7v6M13 4v12M16 8v4"), video: P("M3 5h14v10H3zM8.5 8v4l4-2z"), embed: P("M7 6l-4 4 4 4M13 6l4 4-4 4M11 4l-2 12"),
  timeline: P("M6 3v14M6 6h.01M6 10h.01M6 14h.01M9 6h8M9 10h6M9 14h8"), quiz: P("M7.5 7.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M10 14.5h.01M3 4h14v12H3z"), map: P("M10 17s5-4.5 5-8.5a5 5 0 0 0-10 0C5 12.500 10 17 10 17zM10 8.500h.01"), link: P("M8 12l4-4M7 9l-2 2a2.800 2.800 0 0 0 4 4l2-2M13 11l2-2a2.800 2.800 0 0 0-4-4L9 7"),
  divider: P("M3 10h14M8 6h4M8 14h4"), person: P("M10 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 17c.5-3 3-4.5 6-4.5s5.5 1.5 6 4.5"),
  chart: P("M4 16V9M8 16V4M12 16v-5M16 16V7M3 17h14"), table: P("M3 4h14v12H3zM3 8h14M3 12h14M8 4v12"), guess: P("M3 10h2M10 10h7M7.5 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"),
  flip: P("M3 5h8v10H3zM14 7l3 3-3 3M11 10h6"), tap: P("M4 6h9v11H4zM7 3h9v11"), cards: P("M3 4h6v5H3zM11 4h6v5h-6zM3 11h6v5H3zM11 11h6v5h-6z"),
  more: P("M4 6h12M4 10h12M4 14h7M14 13l1.5 1.5L17 13"), views: P("M3 7h14v9H3zM3 7V4h5v3M8 4h5v3"), scroll: P("M4 4h7v8H4zM14 5h3M14 9h3M14 13h3M7 14v3M5.5 15.5L7 17l1.5-1.5"),
  quizplus: P("M4 5l1.5 1.5L8 4M4 11l1.5 1.5L8 10M11 5.5h6M11 11.5h6M4 16h13"), poll: P("M3 5h9M3 10h14M3 15h6"),
  grip: P("M7 5h.01M7 10h.01M7 15h.01M13 5h.01M13 10h.01M13 15h.01"), up: P("M10 15V5M5.500 9.500L10 5l4.500 4.500"), down: P("M10 5v10M5.500 10.500L10 15l4.500-4.500"), x: P("M5 5l10 10M15 5L5 15"), plus: P("M10 4v12M4 10h12"), check: P("M4 10.500l4 4 8-9"),
  desk: P("M3 4h14v9H3zM7 16h6M10 13v3"), phone: P("M6.500 2.500h7v15h-7zM9.500 15h1"), out: P("M8 12l7-7M10 5h5v5M13 12v4H4V7h4"),
};
