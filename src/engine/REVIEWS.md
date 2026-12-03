# How a review page is built

Andrew, 2026-12-03, after the final pre-production review came out looking
unlike the audio one: "you need to stick to a template every time we do this.
i shouldn't have to reinvent how we do these reviews every time." This is the
template. Every review of student work Claude reads follows it, and nothing on
the page is designed fresh.

The pages to copy are `audiostory/prepages.jsx` (the audio pre-production
review, the first) and `exhibit/prefeedback.jsx` with `exhibit/pages.jsx`
(the final pre-production review). Use their classes (`apr-*`, `aic-*`,
`afb-*`, `stp`) and their components (`Shell`, `StudentPicker`, `Bars`,
`Rate`, `NoteBody`). Add a class only for something neither page has.

## His page, `?review`, top to bottom

1. **The class summary.** One white card, "Claude's read, n teams". Counts as
   a table with bars, never numbers in boxes.
2. **The menu.** One student or team at a time, Previous and Next, the pick
   kept in the address as `st=`. Opens on the first one waiting on him.
3. **One card for the student or team**, in this order:
   - Faces, names, and where the work stands.
   - **Their idea in their words**: the title and the summary as written,
     with the phrases Claude finds interesting marked. Marks are word for
     word from their text.
   - **Claude's three pieces of advice**, drawn the way the student will read
     them (the purple box, numbered, each with a short title), with an Edit
     chip. This sits up top.
   - **Grades so far as pills**, one pill an assignment: green for A and
     Complete, amber for B, C and late, red for the rest.
   - His notes box. He often speaks his notes; Claude files them from the
     transcript of his audio clip.
   - **Claude's read** as ruled rows: the check and its mark on the left,
     the student's own words quoted on the right, one line of reason, then
     Works and Doesn't work and a box for one sentence of his.
   - The presses (see their card, send, grade, approve).
   - The student's work as written.

## The student's card

The audio feedback card (`afb-card`): the purple bar, From Dr. Ishak with
Things to work on, his line to everyone, then green and amber tiles holding a
mark and the student's own words. No sentence of Claude's read is on it.

## Rules that hold on every review

- **No small gray text.** Main ink, 16px or more. He banned it on 2026-12-03.
- **Their words.** Quote the student; do not paraphrase them to him.
- **Advice is encouraging, directive and clear** (his words, same day): say
  what is working, then one thing to do, written as an instruction.
- Student names and reads stay out of this repo: the private instructor
  bucket, `private/`, or a folder outside the repo.
- Nothing reaches a student until he presses the button.
