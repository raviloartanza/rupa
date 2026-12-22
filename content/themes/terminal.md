## Overview

A well-made terminal session, not a film prop: a grid of character cells, one monospaced face at almost one size, panes drawn as thin lines that share their sides, colour that always means something, and reverse video for "this one". The page can be driven by typing. Not a green-glow hacker screen: no scan lines, no glow, no fake boot log, no cards or shadows.

## Colors

- `ground` everywhere, `surface` for the status and command lines and table heads, `sunken` for what is typed into.
- `ink` for text, `ink-soft` for comments, leaders, and hints. `edge` draws boxes; `line` draws the dashed rules inside them.
- `accent-text`: the `$` of a prompt, brackets, links, the cursor, bars. `accent` with `on-accent`: the one main action, as a filled block.
- Status colour is by role: `positive` fine, `caution` late, `danger` failed, `info` new. Always beside its word.
- Reverse video (`ink` ground, `ground` text) is hover, press, the current window, the open row, the chosen plan or tab. There is no other highlight.
- Chart series: `accent-text`, `series-2`.

## Typography

One monospaced face for everything (the display face may differ for headlines only). Body, small, and lead sizes sit close; weight, colour, and reverse video make the ranks. Every line of text is `leading-body` of its size, so rows line up. Widths are counted in `ch`. No ligatures, no italics, no tracking but the display's. Set commands, file names, and figures as they would be typed.

## Layout

The page is a tiled terminal: panes that share their one-pixel borders with no gap between them, names that sit on a pane's top line, spaces that are quarters of a row. `layout-width` caps the landing only; the application screen fills the window.

### The landing page

A session with five windows, each a screen of its own, divided by a dashed rule.

1. A status line stays on top: the brand in brackets as `[name]`, then the windows numbered from `0:`, the one in view in reverse with a `*`, and a clock at the right. On a phone the brand and clock go and the windows fill the line.
2. First screen, two panes sharing a line (7 to 5): left, a typed `$` command, a large headline ending in a block cursor, a lead, two actions, and four lines of last night's results in columns (time, name, state, duration); right, the object, its pane titled with what a press does. Below 1024 the panes stack, words first; on a phone the object moves above the words, small.
3. A log screen: heading under its command; tabs `all`, `late`, `failed` with counts; a boxed list of rows with `+` in front (time, name, the last fourteen runs as dots with `F` for a failure, state, duration), each a button that opens its output beneath it (`-`, reverse video, `aria-expanded`).
4. A wizard screen, two panes: a form (name, radios, a select) and on `sunken` the exact line to paste, rewritten as the form changes, with a three-line tree below it that says what will happen.
5. A manual screen: one column of at most 80ch, a header line repeated at both ends, then parts NAME, SYNOPSIS, DESCRIPTION, EXIT STATUS, each heading flush left and its text indented 7ch.
6. A plans screen: one boxed radio list, a row per plan with its price large at the right; the chosen row in reverse. Under it the command that would choose it, and the accent action.
7. A footer as `$ exit`.
8. A command line fixed to the foot: `name$` and a field. Above it, output in plain text. On touch a row of command words in brackets sits over it.

### The application screen

The same session. Laptop (1024 up): a status line with `[name]`, the menu as numbered windows, the current one in reverse with `*`, then clock and user. A header line reads as a command (`$ ` before the title, `# ` before the date), with a search field labelled `grep` and the main action at the right. Then panes: figures beside the chart (1 to 1.2) sharing one line, the table pane across both, a `#` comment as footer.

Tablet: the panes stack, each with its own border.

Phone (below 768): the windows become a row of five fixed to the foot, number over word; each table row becomes a boxed record, one `name: value` to a line.

## Elevation & Depth

There is none. `shadow-control` and `shadow-raised` are a line round a box, `shadow-sunken` a fainter one, `shadow-pressed` one in `ink`. Only the dialog and the toast cast `shadow-floating`: one hard block down and right, like a text-mode window. No blur and no gradient fills.

## Shapes

Square: `radius-control`, `radius-card`, `radius-large`, and `radius-pill` stay at nothing. Only radio buttons are round. Boxes are CSS borders, never box-drawing characters, so a missing glyph cannot break them. The dialog has a double border.

## Motion

A terminal prints; nothing glides, fades, or bounces.

- **Typing:** a command over a screen types itself as the screen comes into view, one character each `--terminal-char`.
- **Printing:** lists, figures, chart columns, table rows, and dialog fields appear one line each `--terminal-line`, top first, and print again when sorted, searched, or narrowed.
- **Windows and command words:** pressing one types its name into the command line, waits `duration-quick`, then jumps there at once.
- **Commands:** `help` lists them, each section's name jumps to it, `clear`, Escape, or a press anywhere else empties the output, an unknown one says `command not found`. `/` reaches the line (`keys` turns that off), Tab completes, the up and down arrows walk back through what was typed.
- **Cursor:** blinks a few times at twice `duration-hold`, then stays.
- **Hover and press:** reverse video, at once.
- **Reduced motion:** all is printed already, nothing blinks or types, the object holds one picture.

## Voice

Short and exact, like good command help: what it does, then stop. Commands are lower case and real. Errors name the thing and the next step. No exclamation marks, no jokes about hackers, no "awesome".

## Components

### navigation
A status line of numbered windows. The number comes from a CSS counter; the current one is in reverse with a `*`.

### button
A word in brackets, bold. The main action is an `accent` block with `on-accent` text. Hover and press reverse it. Disabled is `ink-soft`.

### link
Underlined `accent-text`; reverses on hover.

### input
A square `sunken` field with an `edge` border. Its label ends with a colon. In error, a `danger` border and a line that starts `error:`.

### select
The same field with a small triangle.

### checkbox
A square cell; ticked, it fills `ink` with an `x`, a dash when partly ticked. A radio is round with a dot.

### switch
A cell 7ch wide that says `off` at its right, or `on` at its left in reverse.

### tabs
Words in a row; the chosen one in reverse.

### figure
Two lines of a report: name, a dotted leader, the value; under them a bar of cells filled to its share; then a `#` comment.

### card
A boxed block with a one-pixel `edge` border and no shadow, its name on the top line.

### chart
Two stacks of half-row cells a week, over a single left rule with its figures.

### table
Column heads on `surface` between two rules; the sorted one in reverse with a triangle. Dashed rules between rows; a chosen row in reverse. `data-label` on a cell holds its column's name, which a phone prints before the value.

### status
A soft tag with a block of the full colour and the word. `data-status` names the stage: `new`, `active`, `ready`, `done`.

### dialog
A box with a double border and a hard shadow over `scrim`, opening with the command that called it.

### toast
A boxed line at the lower left that starts `ok:`.

### empty state
The shell's own answer in a dashed box (`total 0`), a heading, a line, a button.

### footer
A dashed rule, then small `#` comment and links.

## The object

A torus drawn in characters: `three` turns it out of sight, and a second pass sets a character in each cell, denser where the light falls, shaded from `ink-soft` to `accent-text`. It redraws about fifteen times a second, tips toward the mouse, and holds still at a press.

To swap the shape, tell your agent: "Replace the body of shape() with (your shape): one BufferGeometry with normals, centred and about three units across. Keep finish() and mount()."

## Do's and Don'ts

- Do let panes share their borders, and put a pane's name on its line.
- Do make every command in the text one that works.
- Do use colour for a role, never for decoration.
- Don't add glow, scan lines, gradients, rounded corners, or soft shadows.
- Don't draw boxes with characters.
- Don't animate by easing; print or switch.

## Checks

- [ ] Is every face monospaced, and do rows of text line up?
- [ ] Do panes side by side share one line, with no gap?
- [ ] Is every corner square?
- [ ] Is the only highlight reverse video?
- [ ] Does typing `help` list the commands, and does each one reach its screen?
- [ ] Does a pressed window type its name before it jumps?
- [ ] Do lists print a line at a time, and again after a sort?
- [ ] Is the object made of characters, and does a press hold it?
- [ ] Are there no boxes drawn with characters, no glow, and no scan lines?
- [ ] On a phone, is each table row a record of `name: value` lines?
