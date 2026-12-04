# How a review page is built

Andrew, 2026-12-03: "any time we're going to review student work, it should be
the same process for me reviewing it, the same look every time." Grading, TA
work on pre-production, any read of student work: one frame, and nothing on
the page is designed fresh. Next quarter, "you just do it the same way as
before."

The frame is `ReviewFrame.jsx`. A review page hands it the students and the
parts and draws only what goes inside a part. The first page in it is the
final pre-production review (`exhibit/pages.jsx` ExhibitReview, with
`exhibit/prefeedback.jsx` PreRead as one team's page). Copy those two.

## The header, from the frame

- One line. No rows of buttons: the challenge's pages (Control, Grade,
  Review and the rest) are one menu, the class is one menu, then the title.
  A review in the frame sets `framed: true` in localWorksheets.js so the old
  strip of page chips is not drawn above it.
- A small arrow, the student menu, a small arrow. Left and right arrow keys
  do the same.
- One Sort button beside the menu, never a row of chips: Submitted (the
  order they came in, the default), Status, Last name, First name, and
  Ungraded only. The choice is remembered.
- Class summary is the first entry of the menu, apart from the names.
- A team with no name is first name and last initial: "Emma A. and Cate S."

## The symbol beside every name

| State | Symbol |
| --- | --- |
| Nothing submitted | name grayed out, an empty dashed circle |
| Submitted, waiting on him | a yellow dot |
| Feedback sent, not approved | an amber arrow |
| Graded | a green check |
| Graded F, Incomplete or Not quite | a red X |
| Late, on top of any of these | a clock: orange up to a day late, red past a day |

## The drawer, top to bottom

1. **Overview.** Faces big, the name big, then labeled facts with the value
   in a chip: "Submitted:" the time and the late clock; "Status:" where the
   work stands; "Health check:" (his name; never "past performance") a row
   of the facts like the others, two students in the one row, in his five
   words from the Summary tab (All
   great, All good, Fine, Worried, Should drop, which reads Danger zone
   from week 7 on), never a letter and no list
   of past grades (he took "Grades so far" out). The right side holds the grade: "Proposed:"
   in a menu he can change, one line of why, then the presses.
2. **Student summary.** Their title and summary as written, the interesting
   phrases marked, word for word from their text.
3. **TA feedback.** The three things to work on, drawn as the student will
   read them, with an edit chip; then the checks as one table. Each check is
   its own drawer line.
4. **Your notes.** He often speaks his notes; they are filed from the
   transcript.
5. **Their work,** as written.

A press on a drawer line scrolls there smoothly.

## Rules that hold on every review

- **It is TA feedback.** Never "Claude's read" on a page. He banned the
  phrase on 2026-12-03: "This is not Claude's read. It is the TA work."
- **No small gray text.** Main ink, 16px or more. The one gray thing is the
  name of a student who has not submitted, which he asked for.
- **Their words.** Quote the student; do not paraphrase them to him.
- **Every line opens its source.** Each thing to work on, each cell of the
  table and the summary line is a press that pops up what the student wrote:
  the question and their answer, the quoted phrase marked. "Everything you
  say in TA feedback or in the table should be sourced from their work."
- **The health check chip opens a grade report:** the status, the reason
  for it, and every assignment with its grade.
- **The three things come from what that team did.** Start with the checks
  the team did not meet, worded as his own worksheet question or stock line
  (the problem, who to root for or against, the interview, their part, what
  should happen next, social justice). Fill to three with sources and
  complexity only when fewer than three checks are open. Who to root for or
  against is never first: other gaps go ahead of it. A student who is
  consistently late (two or more late first submissions, from
  `node scripts/late-history.mjs <class>`, never from the grade letters) gets his line as one of the
  three: "I'll encourage you to plan ahead and make sure you leave yourself
  plenty of time to do good work and get this in by the deadline." Never the same
  three for everyone: "why are you listing the same stuff for everyone?
  base it on what they do."
- **One line of what is working, then exactly three things to work on.**
  "Overall" is not a thing to work on: it is `top` in the read and leads the
  card with no number. Complexity is about perspectives and what is right
  and wrong, not about people: "Stories are interesting when they are
  complex, with more than one perspective and real questions about what's
  right and what's wrong. Something to think about." The sentence after it
  names the sides already in their work and stops.
- **Things to work on are holistic, encouraging and general** (his words,
  2026-12-03, replacing the narrower advice of that morning). They read like
  his own: "Projects that have numerous and varied sources seem more credible."
  "Additional interviews will add dynamism." Each item is his line, then one
  plain sentence of what the student already wrote ("So far you have the
  community college student."). Nothing else. The TA does not tell a student
  where to put something, whom to add, or what would be better: "how do you
  know that? ... you are not in charge."
- **Be encouraging. It is pre-production** (his words, 2026-12-04: "that
  seems negative and not at all encouraging! you have to be encouraging").
  The sentence after a stock line says what the team has and never what is
  missing: no "without a source", no "none are named yet", no "with no
  person or date named". When nothing is there, the stock line stands alone.
  - **Sources they have:** name them, then "These are good, and let's add
    many more."
  - **Interviews not settled:** say what they plan, then "This can be a good
    idea. Make sure to secure your interviews early and spend some time
    thinking about how you'll do them, especially if they will be on camera."
- **Never the word "real"** ("real insight", "a real idea", "a real person"):
  his word of 2026-12-04, "don't ever use 'real' again". His own Complexity
  line keeps its words. **No clause closes on a vague "it"** (his rule in
  `~/.claude/VOICE.md`): name the thing. Both hold for what students read and
  for what is written to him.
- **His stock AI note** (2026-12-04), for a card whose writing reads as
  machine-made. It goes in his note at the top of the card, and only when he
  says to put it there: "Your wording has the sound of LLM-created text.
  Sure, you can use it to help you, but you lose your voice in the process,
  so it's not as effective for communication as you might think it is."
- **His wording for the stock lines.** "Additional voices", never "one more
  voice would round it out". For sources, never "academic ones": "more high
  quality sources will make it that much stronger."
- **Listen to what they submitted.** A film's pre-production can be an audio
  file. Transcribe it before writing feedback (transcribe.py in
  ~/Projects/final-pre-grading, on this Mac), put the transcript in the read
  as `heard.text`, and quote it like any answer. The Overview says what they
  are making: Exhibit, Film or Their own HTML.
- **Root for or against.** The moral judgment is never "good" and "bad". It
  is "who we might want to root for or against, at least in a subtle way."
  Say it only when it truly fits (his words, 2026-12-03, night: "you're
  saying the good or bad line too much"). The check is met when a reader can
  tell who to root for or who to root against, either one, even subtly. It
  is not met only when the plan gives a reader neither. A plan that shows
  both sides of a question with someone to root for has met it.
- **"Your part in this" quotes how they said they would make it their own,**
  not a fact about them.
  Their part means they have insight, not that the story is about them. Do
  not praise a project for being personal.
- **The reason for a Not quite is the first thing to work on,** said
  plainly in his shape: "This is good work, but we need to think about how
  this is a social justice issue. Which group is being marginalized or
  being treated unjustly by society, and/or what efforts could be made to
  remedy that issue?" The proposed grade gives the same reason.
- **Checks sit in one compact table,** a row a check: the check and its
  mark, their words, why, his call. No ruled rows with white space.
- **The proposed grade comes with one line of reason,** and he can change it.
  On final pre-production he is generous with Complete: submitted work is
  Complete even with a part still empty, and the gap goes in the things to
  work on.
- Student names and TA feedback stay out of this repo: the private
  instructor bucket, `private/`, or a folder outside the repo.
- **Not quite keeps them where they are.** With Not quite chosen the main
  press is "Send Not quite": the grade and the feedback go out and the team
  stays on the step. Approve always opens the next step.
- **Run the checks before he sees it:** every submitted file opened, every
  line read against these rules, his saved edits looked at, each box typed
  in and each press pressed.
- Nothing reaches a student until he presses the button.

## The button that writes TA feedback

Andrew, 2026-12-03, evening: "rerun the review of all the comm 3 and comm 118
projects that have not been approved, but have been submitted. and while
you're at it, can you add a button for that on the page?" On the final
pre-production review, Class summary has "Write TA feedback for the teams
waiting" and each team's page has "Write the TA feedback again". The press
goes to `/api/exhibit` (`op: "ta"`), which runs `exhibit/taread.js`: the rules
above as a prompt, his stock lines word for word, the late history worked out
from submission times, and the push script's tests (every quote in the team's
words, exactly three things to work on, each starting with a stock line)
before anything is saved. A failed test is sent back to the model twice, then
the press says what was wrong and saves nothing.

When a rule on this page changes, change it in `taread.js` too (`STOCK`,
`CHECK_SAY` and the system prompt in `promptFor`), or the button keeps writing
by the old rule. A press cannot listen to an audio file or open a link; a
film's audio is still transcribed by hand in a terminal session.

## Still on the old layout

Grade Flow in Grades is next, by his order. Then the audio pre-production
review and the older reviews (visual story, 3x5, team topics, Locker Room,
Sit-Down 2). A demo with invented names is at
`private/review-frame/demo.html?review&st=t1` under `npm run dev`.
