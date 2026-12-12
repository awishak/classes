# The final project builder: the brief

Read this before touching anything in `src/engine/exhibit` or `api/exhibit.js`.
It is written so a session on any machine can pick the work up cold. Last
brought up to date 2026-11-23.

## What this is

Andrew, 2026-11-23: "for both my comm 3 and comm 118 classes, we have to build
a website builder ... Most importantly, it should just be pretty on its face."
The final project in COMM 3 and COMM 118 is one of three things:

- an **exhibit**, built on the site ("It's like a museum exhibit": a front
  page, then pages behind it, or one long scroll),
- a **film**, one linked video,
- the student's **own HTML** file, hosted here.

Every one of them carries a headline, a summary and sources.

## Where it stands

Live on main since 2026-11-23. Open to COMM 999, and to COMM 118 since
2026-11-24 (see Opening it, below). COMM 3 is closed. A Claude session can
push once Andrew says to (he said so on 2026-11-24, and `git push origin
HEAD:main` went through). If a push is ever blocked, hand him:

    git -C ~/Projects/classes push ssh://git@ssh.github.com:443/awishak/classes.git HEAD:main

Addresses:

| Address | What |
| --- | --- |
| `/<class>/worksheets/final-project` | the builder (a student's own project; Andrew gets a project of his own, marked `staff`, never in the gallery) |
| `/<class>/worksheets/final-project?review` | every project: outline, checklist, words, Release, Reopen for a day |
| `/<class>/worksheets/final-project?control` | how every rule works, in sentences |
| `/<class>/exhibits` | the class gallery, empty until Release |
| `/<class>/exhibits/<id>-<headline>` | one project; `?preview=<token>` opens a draft and takes notes |
| `/<class>/exhibits/sample` | the sample exhibit |

## The files

- `model.js`: plain JS, no React. Block list, `emptyDoc`, the checklist for
  each class, `mergeDocs` (two partners' saves), `lockedAt`, link parsing for
  video and embeds, `safeUrl`. The server imports this file too.
- `reader.jsx`: the page a visitor sees, and the builder's live preview. All
  of the design is its `CSS` string, scoped under `.xr`, with `data-pal` and
  `data-type` choosing the palette and the type style. Type is sized in `cqi`
  (the reader's own width), so a narrow pane reads like a phone. The builder
  passes `still` to turn the motion off.
- `builder.jsx`: the builder, `.xb`. Steps: Outline, Build, Sources, Look,
  Checklist, Share.
- `pages.jsx`: `ExhibitPage` (one project, notes on a preview link),
  `GalleryPage`, `ExhibitReview`, `ExhibitControl`.
- `client.js`: the calls to the route, and the upload.
- `sample.js`: the sample exhibit. Its photos are in `public/exhibits/sample`.
- `api/exhibit.js`: the only thing that reads or writes a project.

## The look, second pass (2026-11-23, later the same day)

Andrew: "make it look way better." What changed, and the rule behind each:

- **The builder, the gallery, the review and the control page are the class
  site's look now**, not a dark and yellow one of their own. The builder's
  `CSS` reads the theme's variables (paper, cards, greys, state colours), Lora
  for a title, Outfit for the rest, 16 of rounding on a card and 12 on anything
  pressed. `--xa` is the class's own accent from its config. The review and
  control pages are `Shell` with `Sec`, `Row`, `Btn` and `Chip` from
  `portal/bits.jsx`; a project row is green when its checklist is done and
  amber while the outline is not.
- **No small caps and no type under 13px in the builder.** The checklist's two
  big numbers became one sentence.
- **The reader is larger.** Body 22px (news) or 20px, a 740px column, captions
  15.5px with the credit on a line of its own. The number, the timeline and the
  quiz each sit on a wash panel; the audio clip has a drawn wave that fills as
  the clip plays; a heading opens on a rule. The first pass's rules are still
  in the stylesheet and the second pass sits after them, before the phone rules.
- **The gallery** puts a topic area's name beside its cards.

Seen as pictures only, in headless Chrome: all four sample pages, a phone
width, the builder's Outline, Build, Look and Checklist steps, the gallery,
the review. Not seen: night mode, the film and own-HTML pages, the control
page, the note box on a preview link.

## The order things open in (2026-11-24)

Andrew: "i don't want students to see the full builder yet. i haven't even
given them teams or topics approved. so the first step is for me to do that."
Three rules came out of that, all his picks:

- **No project until the decisions are released.** `?mine=1` answers
  `{ waiting: true }` to a student while `<class>-final-prefs.json` is not
  `released`, and a save is refused. The builder shows one line. He is never
  held back, and a practice class (no decisions file) is always open.
- **The approved topics come with the project.** The route sends `topics`,
  every topic approved for the team (a pair's six at most), read the way
  `api/final-project.js` reads them. The outline lists them; the team picks
  one and can write under it: "show all and allow a 'modification' write in".
  The pick is `doc.topic = { key, text, change }`, kept out of the public file.
  A student with none approved gets the write-in box alone.
- **The outline is the whole builder until he marks it complete**, "for each
  team once complete". Mark outline complete is a chip on each row of
  `?review`; the marks are `outlines` in `_state.json`; the route sends `full`.
  The builder asks again every 20 seconds while it is outline-only, so the
  other steps appear without a reload. The steps are hidden in the browser
  only: the server does not refuse a save that carries blocks.

Two more from the same day. The step is called **Pre-production** wherever a
person reads it, the word on the plan; the code still says `outline`. And
pre-production counts as done only with a topic picked or written in, beside
the headline, the summary and a plan on every page.

Not done: the mark does not write a grade on the plan row. Nothing here was
run against the live store; it was seen on the demo page (`&waiting=1`,
`&stage=outline`, `&topics=0`, and `v=review&marked=1`). Existing COMM 999
practice projects are outline-only until marked.

## COMM 3 opened (2026-11-30)

Andrew, before class: "give them all their topics", marked "approved or not
approved", with who they work with, and "that pre production document can now
be open." He had approved no COMM 3 topic.

- `ALL_TOPICS = ["comm3"]` in `model.js`: the route sends every topic off the
  team's sheets with `ok` (his approval mark). The tile says Approved or Not
  approved yet ("yet" is Claude's word). COMM 118 still gets approved topics only.
- Above the list: "You're working in a pair with ..." or "You're working
  individually.", the preferences sheet's own sentences.
- One more question, `PART_SAY`, saved as `doc.part`, kept out of the public
  file, shown on `?review` as Their part. Not required for Done. His words:
  "how are you going to be a part of this? Like, how is it gonna be special to
  you? Where are you bringing to this that makes the site unique, that nobody
  else would do?"
- Released by `scripts/comm3-final-release.mjs --write` (11 pairs, 14 set to
  individual; the 23 others in the 10:30 section are in no pair, all asked to
  work alone or picked nobody who picked back, and get a project alone).
  Opened by `scripts/final-project-open.mjs --write comm3` (class last: the
  script drops a class given first when there is no --title).
- The day plan for Nov 30 became "Today is about topics."
  (`scripts/comm3-nov30-topics.mjs`; the editing-day text it replaced is in
  the script's header).

## How it is stored

No SQL was needed, and none should be added without a reason: files in
`classes/sql` are not migrations and have to be run by hand.

- One project is one JSON file, `exhibits/<class>/<id>.json`, in the private
  `instructor` bucket. Notes from readers are `<id>.notes.json` beside it.
  Release and reopenings are `exhibits/<class>/_state.json`.
- `<id>` is a hash of the class and the makers' emails. Who is a pair comes
  from `<class>-final-prefs.json`, the file the preferences review writes. If
  two students are paired after one started, the pair's file begins as the
  fuller of their two.
- Images, audio and HTML go to the public `notes` bucket under `exhibits/`, on
  an upload link the route signs. The bucket does not take `text/html`, so an
  HTML file goes up as `text/plain` and the reader runs the text inside a
  sandboxed `srcdoc` frame with no same-origin access.
- A save sends the whole file. The server merges the incoming file with what
  is stored: the newer copy of each page, block and source wins (`at` on each),
  a deleted thing stays deleted (`gone`), and each top-level field goes to
  whoever changed the field last (`doc.at`).

## The rules, and the answer of Andrew's that set each one

He answered 78 questions on 2026-11-23. In his words where quoted.

**Dates.** Builder opens Monday, November 30. The outline is the builder's
first step, graded Complete or Not quite, due Thursday, December 3, at 11:59
PM ("let's make pre-pro due thursday not friday"). Everything is due "Thursday
at 12 pm Dec 10", both classes, and "locks at noon". Both plan rows carry
these dates already (`scripts/final-due-dec10.mjs`, `final-pre-dec3.mjs`,
`comm118-final-pre.mjs`).

**No hand-in.** The builder saves as they type and the deadline takes whatever
is there. A student can switch between exhibit, film and own HTML any time
before the deadline.

**Pairs.** One shared exhibit, either partner edits. Who did what goes in a
box only he sees.

**The look.** Each student chooses pages or one scroll. Three type styles to
pick from ("give them each of these three options": news feature, museum
signage, magazine) and five palettes, all light, the same in both classes; the
two picks are separate. A cover image under the headline. Page names across
the top and a next link at the bottom; on a scroll, a chapter bar that follows.
Up to six pages. Text takes bold, italic and links.

**Sources.** Entered one at a time in fields, tagged academic or popular
press. No small citation numbers: "more of a fan of when they click on a link
(which is text), it expands or pops up the source." Every link inside a
paragraph is a source ("those are all source links"); any other link is a link
card. The popup shows the citation, a link out, and the student's note.

**Photos.** Any image with a credit. A credit and a description are required
on every image. Sizes: column, full width, two side by side, and beside text.
The site shrinks a big photo on upload.

**Sound and video.** Video by link only (YouTube, Vimeo, Drive). TikTok,
Instagram, Datawrapper and Canva play inside the page. A transcript is
required on every audio clip. A film has no length limit and needs captions.

**The extra blocks.** All six: photo gallery, timeline, big number, before and
after slider, map (a real map, OpenStreetMap), quiz. A quiz saves nothing.

**The checklist.** A student sees it; it never blocks anything; it shows a
word count with no minimum.
- COMM 3: an audio clip, an interview, images or video, "5 sources minimum",
  "at least 2 academic sources".
- COMM 118: 5 academic and 5 popular press sources, three concepts, "at least
  one audio clip. at least 10 graphics or images or videos or interactive
  things". Every image counts toward the ten, so a gallery of four is four.
  Audio does not count.

**The public.** Full names on the public page. Nobody opts out of the
gallery. Nothing is public until he presses Release, one button a class. A
gallery per class; each card is the cover, headline, names and summary;
grouped by topic area and shuffled inside a group. The gallery keeps past
terms (not built). "students will disclose in what way they used AI to assist
them in their work", as a line on the public page. Exhibits move to
clarisa.app later, "not important now".

**Reviews.** A private preview link. Anyone holding the link can leave a note
on any block; nobody is required to; only the makers and he read the notes.
No presenting view. One comment an exhibit when he grades.

**Own HTML.** One .html file.

**The builder.** Laptop for building. Undo for a deleted block or page.

## The sample

`/<class>/exhibits/sample`, on "timeouts as a form of reorientation" (his
topic, in place of the female referees example). Every sentence is Claude's
stand-in for him to rewrite. The photographs are real, from Wikimedia Commons;
each caption says only what the photographer's own description says, and each
credit names the photographer and the license. The two academic sources are
stand-ins and say "Sample source" in their titles. The AI line on the sample
says plainly that Claude wrote the sample, after he caught the first version
claiming otherwise.

He called the first sample "not great" without saying why. The rebuild around
real photographs and a photo cover was a guess. His reaction to the rebuild is
not known.

## Open, and owed

- **The concept block.** He said a ready-made one could be "good, but also
  limiting and boring". What is built is a definition card (concept,
  definition, source) with the examples left to ordinary blocks. COMM 118 only;
  hidden in COMM 3. He has not said yes or no.
- **A COMM 3 sample.** He wants a second sample for COMM 3; "leave comm 3
  sample topic out for now".
- **Opening it.** COMM 118 was opened on 2026-11-24, the day he released its
  teams and topics ("probably now", then "yeah let's do all"):
  `scripts/final-project-open.mjs comm118 --title "Sports Comm Exhibit"
  --write` set `worksheetsOpen["final-project"]` to true, opened `final-pre`
  with the builder as its link, and renamed the `final` challenge from The
  Field Guide to Sports Comm Exhibit, his name, leaving the challenge marked
  not open. His syllabus files still say Field Guide. COMM 3 is next: release
  on the preferences review first, then the same script with `comm3`.
  `scripts/final-project-state.mjs <class>` prints where a class stands, and
  `scripts/final-project-topics-check.mjs <class>` names who has no approved
  topic. On 2026-11-24 all 40 of COMM 118's approved topics read back with
  their words, and one student on the roster was in no pair and not set to
  individual, so the builder gives that student a project alone.
- **Not built:** his "Edit the words" on the builder's labels; a shelf for
  past terms in the gallery; a set list of topic areas (the student types
  one); a video in the sample.
- **The builder's words are Claude's.** Every label, the four layout names
  (An opening, A case study, By the numbers, Listen and look), the tip under
  the text box and the sentences on `?control` are his to rewrite.
- **Not tried by hand in a browser:** an upload of any kind, drag to reorder,
  the film and own-HTML pages, the gallery with real cards, leaving a note on
  a preview link, phone widths, two partners editing at once. The motion in
  the reader has only been seen as still pictures.
- **One report from him, not reproduced:** "i can't go back on the 'build'
  tab". The Build tab opened and Back worked when Claude tried the live
  builder. The fix made was a Close button on the block chooser, which had no
  way back once open. Ask him what he clicked if the report comes up again.

## How to check a change

- `npm run build` has to pass: the checks, the smoke run, the bundle. Never
  pipe the build into grep before committing.
- `node private/exhibit-builder/api-test.mjs` runs the route against the live
  store as two COMM 999 practice students and removes what the run made. It
  needs `.env.local`. The file is under `private/`, which is not in the repo,
  so on a new machine the test has to be written again from the route's
  header comment.
- To look at the builder without signing in, mount `mountExhibit` in a page
  that answers `/api/exhibit` itself. `private/exhibit-builder/demo.html` does
  this on both machines (each wrote its own; `private/` is not in the repo).
  On the second machine: `node_modules/.bin/vite --port 5199`, then
  `private/exhibit-builder/shot.sh <name> "v=builder&click=Look"` takes a
  picture. `v` is sample, builder, gallery, review, control or film.
- Headless Chrome takes the pictures:
  `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --screenshot=out.png --window-size=1440,1000 <address>`.
  It will not go narrower than about 500 px.
- After a push, wait about a minute and a half for Vercel, then open the live
  page before saying anything is live.

## How Andrew wants the work done

Short turns. Present the plan before code when the request is new; when he
says "keep going", build. Questions go on a page with options and a text box,
never as a bare list. No em dashes, no emojis, plain sentences, no invented
copy on his pages, no commentary. Student tools have to look designed on the
first pass: render the page and look at the picture before showing him. Say
what was checked and what was not.

## COMM 118 questions and Submit (2026-12-02)

Andrew: "make comm 118 pre-production more robust ... add 5 questions", and
"add a submit button to this and comm 3". Built, seen on the demo page only
(`private/exhibit-builder/demo-pre.html?answered=1&bottom=1&press=1`), not run
against the live store.

- `PRE_ASKS_118` in `model.js`, five questions, his words. `asksOf(cls)` gives
  a class its list; the builder, the review page and `outlineDone` all read
  it. All five are required for pre-production to count as done. Four COMM 118
  teams read as done before this and flip back until they answer.
- **Submit pre-production** sits at the bottom of the step in every class,
  never greyed. Unfinished, it asks his "Are you sure?" sentence first, with
  Submit now and Keep working (his change, the same day). A press saves `handed` through the normal save;
  the server sees a newer `at.handed` and writes its own
  time (`handed`, and `handedFirst` once). Nothing locks, so a press after
  December 3 goes through and the time shows it ("let them submit after dec
  3"). The review row says Submitted with the time, or Not submitted.
- Not done: a submit does not reach the class work log, so the Final
  pre-production challenge card and To Grade do not know about it. The partner
  check is 3 seconds now, not 20 (Parker Fryberger asked).
- **Film, any and all of three** (Andrew, the same day: "allow all people to
  upload a transcript or long description of their film instead of the film.
  also an audio file if they want. explain they can do any and all of these").
  `film.text` is a box and `film.audio` an uploaded file, beside `film.url`.
  `filmParts` in `model.js`; the checklist counts the film with any one and
  asks for captions only on a link; the reader shows film, audio, then words.
  The builder's film section was seen as a picture; the reader's was not.


## 2 December 2026: thirteen more blocks, and blocks dragged onto the page

Andrew had every COMM 3 and COMM 118 student name three sites they like and say
why (the Final project preferences sheet). He asked for blocks "pulled from what
they said they liked about these sites", the same set in both classes, and
picked from sixteen on a page of working samples. His answers are quoted in the
headers of blocks.jsx, forms.jsx and builder.jsx.

**Files.** blocks.jsx draws the new blocks for a reader. forms.jsx holds their
forms. Neither imports reader.jsx or builder.jsx: each is handed a kit of the
pieces it needs, so there is no circle of imports. model.js holds their
defaults, word counts, pictures and whether each counts toward the ten.

**The blocks.** Divider, Person card, Chart (bars, columns, line, donut, one bar
in parts), Sortable table, Guess first, Flip cards (round pictures and turning
on scroll are switches), Story cards (every card asks for a source), Filter
cards, Expanders (his name), Views, Scroll story, Scored quiz, Poll. The photo
gallery can show as a wall, where a press puts the caption on the photo. A text
block takes a note on words, written into the text as `{{words|note}}`.

**Not built, his call.** Comments ("nah"), Spotify ("nah"), choose a path
("eh"), a separate big-text block ("fine" as is). Interactive blocks are not
required.

**Typing.** His worry was the typing: "if it's cumbersome, it's not gonna work".
A chart and a table are one box each, a line a row, a comma or a tab between
columns, so a paste from a spreadsheet works. model.js chartRows and tableOf
read the box. A cell with a comma inside has to arrive by paste.

**Numbers.** "numbers should never feature as so small. they should always be
center justified or right justified in some cases." A number in these blocks is
the largest thing in the block, centred, or right-aligned in a column.

**The ten.** "Does each new block count as one?" "yeah". model.js blockFilled
says when a block holds enough to count. A divider and a person card do not
count; a person's photo counts as an image.

**The poll saves votes.** He said a block may save what readers answer. One
file a project, `<id>.votes.json`, a count for each answer and nothing else.
`op: "vote"` needs no sign-in but does need the page to be released, or the
preview token, or a maker or the instructor. The browser remembers the pick.
There is no guard against a reader clearing their browser and voting again.
`op: "votesGone"` lets a maker clear one poll. Votes are never counted in the
builder's preview or on the sample.

**Adding and moving.** His words are at the top of builder.jsx. Add a block
opens the list over the outline. A block is dragged onto the page and a line
shows where the block will land; a press adds the block at the end, or below
the picked block. The picked block carries a bar on the page: drag, up, down,
remove. Dragging is HTML5 drag, so a phone or tablet presses to add and uses
the arrows. While a block is dragged, nothing inside the page takes the
pointer, so a video frame cannot swallow the drop.

**Small words and colour.** The accent colour on the wash, and the "on" colour
over the accent, do not clear 4.5:1 for small type in every palette. The new
blocks put small words in ink, or in an ink-on-paper pill over a coloured card.
The older quiz label ("Question") still uses the accent on the wash.

**Checking.** private/exhibit-builder/demo.html takes `&new=1` (a page of every
new block), `&only=chart,poll`, `&click=css:<selector>`, and
`&drag=Poll&onto=2&drop=1` or `&drag=handle` to act out a drag.
private/exhibit-builder/test-model.mjs checks the model.

## 2 December 2026, later: the door, his progress door, the notes drawer

Andrew: "you have to make it really easy for students to get in to the builder
once they can. put a pinned link on the front page. and also always allow me
to see their progress. also allow them to leave notes for their partner or
themselves. a notes drawer".

- **The door.** portal/StudentHome.jsx FinalProjectDoor is the bright bar at
  the top of a student's home, from when the sheet is open to the class until
  the lock. It shows on his home too.
- **His progress door.** The same component with `review` is a row on his home
  that opens the sheet's `?review` page. It stands whether the sheet is open or
  not. The review row now says how many blocks sit on each page.
- **Notes.** A Notes button in the builder's top row opens a drawer over the
  left panel. Notes are `doc.memos`, each `{ id, by, text, done, at }`, merged
  one by one like sources (model.js mergeDocs) and cut from publicDoc. A dot on
  the button means a note is still open. Asked whether he wants to read the
  notes, he said "yes": the review row shows open notes in full and counts the
  finished ones (api/exhibit.js cardOf sends `memos` to him alone).

## 2 December 2026, evening: the block guide

Andrew: "make a pop up that shows students what each thing is and what they
can do. i want to pull that up in class and show them".

- **guide.jsx** is the guide: a first screen on how the builder works, then
  every block with its one line, what a maker can do, and a working sample.
  Back and Next, or the arrow keys, walk through the blocks.
- **In the builder** the Guide button in the top row, and "See what each block
  does" above the block list, open the guide over the whole screen. "Add this
  block to my page" puts the block on the page and closes the guide.
- **For the projector** the same guide is a page with no sign-in at
  `/<class>/exhibits/blocks`. His review and control pages link to the page.
- **say.jsx** now holds SAY and GLYPH, which the block list and the guide share.
- **Reader `bare`** shows one page's blocks with no cover, bar or sources. The
  guide's samples run on the sample exhibit's id, so a poll there saves no vote.
- The lines under "What you can do", the first screen and the samples are
  Claude's words. A new block needs a line in DO and a sample in SHOW.

## 2 December 2026, night: changing between exhibit, film and own HTML

Andrew: "what if students are doing film? can they change? that's a question
to think about". Offered: free until pre-production is marked complete, then
set, with a button for him to reopen one project ("okay"), and the review page
saying when a project changed kind ("yeah"). Blocks under a film: "hmm, not
sure", so not built.

That lock went out and came back off the same night. Andrew: "you know what,
allow them to change on their own, don't get rid of their old material. but
have them give a reason for changing."

- **No lock.** The three tiles always work until the project locks.
- **The reason.** Once pre-production has been submitted (`doc.handed`), a
  press on another tile opens a box asking why, and the change waits for an
  answer. Before that the choice is a draft and changes freely; that line is
  Claude's reading of "give a reason", not his words. The reason rides in
  `doc.wayWhy`, and the server takes no change of kind without one.
- **The record.** A change adds `{ from, to, why, at, by }` to `doc.wayLog` on
  the server (the last twenty), shown on the review row. Both are cut from
  publicDoc.
- **Old material.** A change sets `way` and nothing else: pages, blocks, the
  film link and the HTML file stay in the file and come back on a change back.

## 3 December 2026: the pre-production review

Andrew asked for what the audio story pre-production got: Claude reads every
team, he approves in batches, and a team reads feedback at the top of the
builder. His answers to 37 questions are on an artifact (the address is in
Claude's memory, `final-pre-review`); the ones that set a rule are quoted in
`premodel.js` and `prefeedback.jsx`.

- **premodel.js** holds the checks for each class, the lines a team reads (the
  moral judgment reminder, the three sources lines, his line to every team,
  the four-page reminder), and `feedbackOf`, which turns a read and his calls
  into a team's card. The server imports the file.
- **prefeedback.jsx** is `PreCard` (the team's card, the audio feedback card's
  look), `PreRead` (his panel above a team on `?review`) and `PreSummary`.
- **Three files** in the instructor bucket: `exhibits/<class>/_read.json`
  (Claude's reads), `_pre.json` (his note, things to work on, calls, sent,
  approved, grade), and `_state.json` as before (`outlines` opens the builder).
- **The loop.** `node scripts/final-pre-pull.mjs <class>` writes
  `~/Projects/final-pre-grading/<class>/data.json`. Claude writes
  `claude-read.json` there, keyed by project id. `node
  scripts/final-pre-read-push.mjs <class> --write` checks every quote against
  the team's words and merges the reads into the bucket. The push is safe to
  run again: it never touches `_pre.json`.
- **Approve** (`op: "pre"`) sends the card, sets `outlines[id]`, and writes and
  releases the `final-pre` grade through `placeCard` and `releasePatch`, board
  on the plan row and log on the class row. It releases nothing when other
  sorted cards on that board are unreleased.
- **Claude's words on the card:** "Not approved yet. Update your
  pre-production and submit again.", "Approved. The rest of the builder is
  open.", the four-page reminder, the group headings, and the wording of the
  three sources lines past his own phrases. His to change.
- **Restyled the same day.** Andrew, on the first version: "why is this
  visually different than what we did for the audio story pre-production? you
  should be using the same template style each time," and "i have told you how
  i feel about small gray text. i am banning it. never again." So `?review` is
  now the audio review's page (audiostory/prepages.jsx): the summary as
  `apr-sum` with bars, the `StudentPicker` menu with Previous and Next (one
  team at a time, `st=` in the address, opening on the first team waiting on
  him), and one `aic-card`: faces and state, the team's headline and summary,
  grades so far, his notes, Claude's read as `apr-row`s, the presses, then the
  team's work as written. Nothing new there is written in the secondary ink or
  under 16px. The team's card uses the audio card's tile grids.
- **Their summary at the top.** His ask: "i also want to see their summary of
  their idea at the top, make it clear, and you highlight the interesting
  parts of it ... but i want to see their words." The card opens with the
  headline and the summary as written; `read.hl` is a list of phrases, word
  for word from the summary, that Claude marks. Every new read needs `hl`.
- **The template is written down:** `src/engine/REVIEWS.md`, at his word
  ("you need to stick to a template every time we do this"). The same hour:
  Claude's three pieces of advice sit at the top of the card, drawn as the
  team will read them, with an Edit chip; grades so far are pills; the
  page's quiet lines are in the main ink; and the drafts were rewritten to
  be "encouraging and directive ... and clear". He will give his suggestions
  as the transcript of an audio clip; Claude files them through `op: "pre"`
  (no script for that yet).
- **Picking this up on another machine.** `git pull`. The reads are in the
  bucket (`exhibits/<class>/_read.json`), so the page works anywhere. The
  working copies (`~/Projects/final-pre-grading/<class>/claude-read.json`) and
  Claude's memory are on the first laptop only: on a new machine run the pull
  script, and start `claude-read.json` from the bucket's `reads` before
  pushing, or the push merges only what is on disk (it never drops a read
  already in the bucket). He said he wants to "fix it up" that afternoon; what
  he wants changed was not said yet. The older rows under Projects on the
  same page still use the site's small gray `pt-meta` line; not changed.
- **Not run against the live store** when written: the Approve press and its
  grade. Seen as pictures on the demo page (`v=review&cls=comm3&pre=1&sent=1`,
  `v=builder&pre=1&stage=outline`). A solo student whose builder is already
  open sees a changed card on the next load, not live.
- **The evening batch and the button (3 December, evening).** His ask:
  "rerun the review of all the comm 3 and comm 118 projects that have not been
  approved, but have been submitted. and while you're at it, can you add a
  button for that on the page?" Ten teams had submitted with no TA feedback
  (eight in COMM 3, two in COMM 118); Claude wrote those by hand by the
  afternoon's rules in REVIEWS.md (`private/final-pre-review/batch2.mjs`) and
  pushed them. The button is `op: "ta"` on `/api/exhibit` and
  `exhibit/taread.js`: one team a press, written by the model the server
  calls, tested, then saved into `_read.json` with `by` naming the model. Class
  summary runs it for every team waiting, one after another; a team's page
  runs it for that team. `_pre.json` is never touched, so his edit of the
  things to work on still leads over a new draft. Tried from a laptop on three
  teams (`private/final-pre-review/try-ta.mjs`, which writes nothing): about
  40 to 50 seconds a team. `fetch-state.mjs` and `show.mjs` in the same folder
  bring the bucket's feedback and his calls down and print where each team
  stands. The wording of the two presses and their status lines is Claude's.

## Submit, top right (10 December)

His ask: "add a submit button to final project for COMM 3 and COMM 118. top
right? make sure they can press it and then press, are you sure? you can
always unsubmit, btu whatever is on this page at the deadline will be your
sibmission." He said yes to three things: a team keeps editing while
submitted, a submit marks the Final challenge turned in and Unsubmit puts it
back, and a team that never presses has still turned in what is there at the
lock.

- **Builder.** Submit sits in the top row beside Guide and Notes once the full
  builder is open (`full`) and the project is not locked. The confirm box
  holds his sentence with Submit and Keep working. After a submit: a green
  pill with the time, and Unsubmit, which asks nothing.
- **File.** `final` (the server's time, 0 after Unsubmit) and `finalFirst` on
  the project file, set in `op: "save"` when `at.final` is newer, the way
  `handed` is. Both stay off the public page (`publicDoc`).
- **Challenge.** `fileFinal` in api/exhibit.js writes one `worksheet_sheets`
  row a maker under `final-submit`; Unsubmit sets `submitted_at` to null.
  `handKey` reads that key for the assignment `final`.
- **Review.** The project row says Final submitted with the time, or Final
  not submitted.
- **After the lock.** `node scripts/final-handins.mjs <class> --write` files
  the row, timed at the lock, for every maker whose team never pressed and
  has something on the page. It refuses to write before the lock. Owed after
  Friday, December 11, 11:59 PM, for comm3 and comm118.
- **Tested** against live COMM 999 through the route (submit, a save after,
  unsubmit, submit again, the row each time), then put back. Seen as
  pictures on the demo page. Not pressed by a signed-in student.
- The words Keep working, Submitted, Unsubmit and the two toasts are
  Claude's.

## Submit without the question, and YouTube start times (11 December)

- **Submit.** His words: "no need for the are you sure. message. just keep
  submit and unsubmit in the same place." One button at the top right. It
  reads Submit, a press submits at once, and the same button then reads
  Unsubmit. The green Submitted bar and the confirm box are gone; the time
  is the button's hover title. This replaces the Builder bullet above.
- **YouTube start times.** Jaycee Sullivan asked why a link with a timestamp
  played from the start. `videoOf` in model.js now carries `t=` or `start=`
  (90, 90s, 1m30s) and `end=` into the player address. Tested on six link
  shapes with node; not seen playing in a browser.
- **Removing a page** is on the first step (outline), under Your pages, as
  Remove the page, shown when there are two or more pages. Parker Fryberger
  asked where it was on Dec 10; nothing on the Build step removes a page.
