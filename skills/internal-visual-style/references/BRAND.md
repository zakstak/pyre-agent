# The internal visual style

One dark column, comfortable to read for a long time, with almost no color. Use
it for plans, reviews, findings, reports, and notes that someone reads later. It
has one look: no palettes, no light mode, no theme switch.

[reference.html](../assets/reference.html) shows every piece below with markup
to copy. Open it before you build a page.

This guide gives way to the task's own visual instructions, then to the design
system of the product being worked on. Where a product covers only part of the
design, fill the gaps with what fits, and don't rebrand the product.

## Write for the person who reads it later

The page is read cold, often days later, by someone who wasn't there. The words
matter more than the layout.

- **A heading says what its section says.** Someone who reads only the headings
  should learn what happened. If a heading would fit on any other page, rewrite
  it.

  | A label       | What it should say                         |
  | ------------- | ------------------------------------------ |
  | Findings      | Uploads fail when the phone sleeps         |
  | Risks         | A renamed file would break session reports |
  | Test coverage | Only the merge rule has a test             |
  | Next steps    | Two things are yours to decide             |

- **The title is the answer**, not the kind of document. Write "Unattended
  merging now needs you to ask for it by name", not "Review of pull request
  112".
- **The lead is one or two sentences** that finish the title's thought. It isn't
  a summary of the sections.
- **Use plain, direct sentences.** No sales tone, no slogans, no eyebrow labels
  over headings, no "Overview", "Key takeaways", or "At a glance". Don't tell
  the reader a thing is important or exciting.
- **Say what a thing does** before giving its name. A reader who doesn't know
  the project's vocabulary should still follow.
- **Put provenance last.** Commit hashes, tool versions, and how you checked go
  at the end or in `details`, unless they are the point.

## Use less than you think

Nearly all of the page is grey text on near-black. Hierarchy comes from size and
space.

- No cards, panels, bands, tinted callouts, badges, or icons for decoration.
  Separate sections with space.
- No row of big numbers at the top, unless the page is a measurement and the
  numbers are the answer.
- No second column of content. The section list is the only thing beside the
  text.
- One primary button per page. Every other button is plain text.
- If a page looks busy, cut words or sections before you restyle it.

## Color means something or it isn't there

| Role               | Use                                                       |
| ------------------ | --------------------------------------------------------- |
| `--text-heading`   | Headings and bold text                                    |
| `--text-primary`   | Sentences                                                 |
| `--text-secondary` | Lead, notes, captions, quiet buttons                      |
| `--text-faint`     | Line numbers, code comments, bullets                      |
| `--accent`         | Links, current section, chosen option, the primary button |
| `--status-success` | Blue: it works, or it was added                           |
| `--status-danger`  | Pink-red: it failed, or it was removed                    |
| `--status-warning` | Amber: it works, but something needs care                 |

- Color the mark or the number. Leave the sentence grey.
- Blue takes the place green usually has, so good and bad stay apart for people
  who can't tell red from green. Don't add green.
- Violet has no meaning of its own. Don't use it for a status.
- Two or three colored things on a page is normal. Ten means nothing stands out.
- Every mark has a word with it: in the sentence, or in its `aria-label`.
- Charts are the exception. Give each series a hue that is easy to tell from its
  neighbors, without green, and keep grey for context.

[tokens.css](../assets/tokens.css) owns the values. Don't copy hex codes into a
page. If you change a text color, keep at least 4.5:1 against both `--bg-page`
and `--bg-code`.

## Type and spacing

- Atkinson Hyperlegible Next for reading and Atkinson Hyperlegible Mono for
  code, paths, and commands. Figures in a table use the reading font with
  `tabular-nums`.
- Body text is 17px with a 1.65 line height, in lines of about 75 characters.
  Code is 13.5px. Nothing is smaller than the 12.5px line numbers.
- One `h1`, then `h2` for sections and `h3` inside them. Use weight 600 for
  headings and bold, and 400 for the rest. No capitals for style, no italics for
  long text.
- The column is 700px. A page of charts or wide tables can set a larger
  `--column`. Keep paragraphs at `--measure-reading`.
- Sections sit 80px apart, or 64px on a phone. Inside a section, use the
  `--space-*` steps.

## Pieces

- **Page.** `.page` holds `header`, an optional `nav.toc`, and `main`. Each
  section is a `section` with an `id` and an `h2`.
- **Section list.** Add `nav.toc` when there are three sections or more. It
  repeats the headings word for word. If a section reports a problem, put a
  `.mark` after the heading in the list. Wrap the last word and the mark in a
  `nowrap` span so they stay together. [page.js](../assets/page.js) marks the
  current section, and folds the list when it moves above the text.
- **Marks.** `.mark` is a small dash, and `.success`, `.warning`, and `.danger`
  turn it into a check, an exclamation mark, or a cross. Give it `role="img"`
  and an `aria-label`.
- **Checks.** `ul.checks` puts a mark in front of each thing that was tried.
- **Code.** `.code` around `pre` and `code`. Color keywords, functions, types,
  strings, and comments with the spans in the specimen, or leave it plain.
- **Diffs.** `figure.diff` has the path and line counts in its caption, then
  rows with one line number, a sign, and the code. Removed rows use the old
  number. Add `.prose` for Markdown and other text, which wraps instead of
  scrolling. Show the lines that matter, not the whole file.
- **Tables.** Put a `table` in a `.table-region`. Use one when people compare
  rows, not to lay out text. `.stacked` turns rows into short blocks on a phone.
- **Decisions.** An `h3` asks the question. `ul.options` lists the choices, each
  with a bold name and a sentence on what it costs. Add `.chosen` to the picked
  one and say "(chosen)" in a `.sr-only` span.
- **Steps.** `ol.steps` only when the order matters.
- **Notes.** `.note` is an aside the reader can skip. One or two per page.
- **Forms.** `.fields` and `.field` with a visible label, `.choice` for a
  checkbox, and `.actions` for the buttons. Toggle buttons use `aria-pressed`.
- **Details.** `details` for material most readers skip, such as the full list
  of files. Don't hide the main point in one.

Wide code and tables scroll inside their own block, never the page. Give that
block `tabindex="0"`, `role="region"`, and an `aria-label`.

## What goes on each kind of page

- **Plan.** What changes and why, the decisions that are open, the steps, and
  how you will know it's done. Put the decisions before the steps.
- **Code review.** What the change does now, file by file in the order that
  explains it best, with the few diffs that matter. Problems come first.
- **Findings.** What happens, why, the evidence, and what fixes it.
- **Short note.** A title, a few paragraphs, and no section list.

## Use it in a page

For plain HTML, link [style.css](../assets/style.css), which imports tokens.css,
fonts.css, and components.css. Add page.js with `defer` if the page has a
section list. Keep the relative paths when you copy the files.

For one file that works offline, put the contents of tokens.css, components.css,
and both fonts as `data:` URLs in a `style` element, and page.js in a `script`.

For Tailwind v4, use [tailwind.css](../assets/tailwind.css) as an entry in the
project's own build. Components load as a layer, so utilities override them. The
colors are named `text-ink`, `text-muted`, `bg-page`, `text-accent`, and so on.
The page is always dark, so leave out `dark:` variants. Don't use the browser
CDN build.

## Check the page

1. Look at screenshots of the whole page on a wide screen, at about 1280px, and
   at 412px. A passing check doesn't mean that it looks right.
2. Read only the headings. They should tell the story.
3. Scroll sideways at 360px. Only code and tables should move.
4. Use the keyboard to reach every link and control, and check that focus is
   visible.
5. Confirm that both Atkinson fonts loaded and that nothing came from the
   network.
6. Say what you checked and what you didn't.

## Fonts

Both bundled upright variable fonts cover weights 200 through 800. System fonts
are the fallback if one cannot load.

The reading font comes from
[Google Fonts](https://github.com/google/fonts/tree/51303ca9e8ac9dcea7b12d307ba568fd0e6fcfca/ofl/atkinsonhyperlegiblenext).
Its SHA-256 is
`5a455d1cfa099b601ab70751bb9673e8fe1854dc4500c80e1a220d0d75e31745`. The
technical font comes from
[Google Fonts](https://github.com/google/fonts/tree/51303ca9e8ac9dcea7b12d307ba568fd0e6fcfca/ofl/atkinsonhyperlegiblemono).
Its SHA-256 is
`5ce8b1698d1ded7dff2178c1a3ad159470085a58ea239e8b2cb88f4fb4a6f646`. Keep
[../assets/fonts/OFL.txt](../assets/fonts/OFL.txt) with the reading font and
[../assets/fonts/atkinson-hyperlegible-mono-OFL.txt](../assets/fonts/atkinson-hyperlegible-mono-OFL.txt)
with the technical font. Ship both notices with any artifact that embeds the
fonts. See
[Braille Institute's font information](https://www.brailleinstitute.org/freefont/)
for provenance.
