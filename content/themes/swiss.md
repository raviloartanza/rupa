## Overview

The International Typographic Style: one grid that everything obeys, a sans-serif in big jumps of size, flush left and ragged right, flat ink, square fields, one colour that has a job, and the circle, square, and triangle. The page reads like a poster and works like a timetable. Not a minimal template with a red button: no cards, shadows, gradients, icons in circles, or centred stacks.

## Colors

- `ground` and `ink` carry nearly everything. `ink-soft` for notes and what did not match.
- `accent` is one red field with `on-accent`: the dates, the main action, a chosen seat. `accent-text` is the accent where it must read: a chosen mark, a bar, an added evening, the brand square.
- One section may invert to an `ink` field with `ground` on it.
- Rules are `ink` for a section and `line` for what is inside it. `surface` backs a field to type in.
- Status is a shape and its word: `info` circle, `caution` triangle, `accent-text` square, `positive` half circle.
- Chart series: `accent-text`, `series-2`.

## Typography

One sans-serif pair. The headline is many times the body size, set tight, with each phrase on its own line; the step from there to small text is a jump, not a slope. Weights are two: regular and heavy. Tabular figures wherever numbers line up. No capitals for effect, no italics, no centred text but a label on a seat plan.

## Layout

A grid of sixteen columns on a laptop, eight on a tablet, and four on a phone, with `space-md` between them, `space-lg` at the sides, and `layout-width` as its limit. Every edge of every block sits on a column line. Heights and spaces count in units of 8 px. A heading hangs in the first columns; what it heads fills the rest. Asymmetry is the balance: big against small, full against empty.

### The landing page

1. A masthead stays on top, its facts set on four equal spans: brand, what it is, when, and three links, with a heavy rule below. A tablet keeps brand and links.
2. First screen, a poster: the headline high left over eleven columns; the object high right over five, its square divided by thin rules into nine fields, and under it three keys, one to a family of the content, each a shape and its name; along the foot four equal blocks: the dates as a red field with a big numeral, the place, the price, and one large action. On a phone the headline and the object stack, and the dates, then on an `ink` field, share the first screen with the action; place and price follow.
3. Programme: the title and a column of filters hang at the left and stay while the modules pass, with the chosen family's shape large under them, or all three; nine equal modules in three columns, each headed by a heavy rule, a big day numeral, the month, title, players, the family's shape and name, and an `Add` button. Choosing a filter or a key brings what matches to the first fields, greys the rest behind it, and sends that family's shape to the middle field of the object.
4. The hall: the whole section inverts. Price bands as a ruled list at the left; a bar marked for the players, then eight lettered rows of six square seats. The size of the square in a seat says its price; a chosen seat fills red.
5. The visitor's own poster: a sheet of `accent`, three wide to four high, over seven columns, that lays out what has been added as rows of equal height in date order, each a family's shape, a date numeral, and a title; one row is huge and nine are still clear. Beside its foot the total, a line that says how it came about, the action, and its answer. Empty, the sheet shows the three shapes and says what to do.
6. A closing screen: a numeral as tall as the view in the accent, the last sentence and three links beside its foot.

### The application screen

Laptop (1024 up): the menu is a column three wide, text with rules between, the current one heavy with a red square at its end; the brand at its head, three shapes and the user at its foot. The body takes thirteen columns: a huge page title, search and the main action on the grid beneath it. Each panel opens with a heavy rule; its title, legend, or tabs hang in the first three columns and its content fills ten. Four figures stand as four numerals with a flat share bar each. The table is dense and ruled.

Tablet: the menu is a row of five above the page, panel titles sit above their content.

Phone (below 768): the menu is five equal fields fixed to the foot; figures go two by two; each table row is a module under a heavy rule, two fields to a line, each name set over its value.

## Elevation & Depth

None. `shadow-control` is nothing; `shadow-raised` and `shadow-floating` are a line round a box, `shadow-sunken` a heavy rule under a field, `shadow-pressed` a heavy line inside a chosen row. Depth is order on the grid, never a shadow.

## Shapes

Square: every `radius-` token stays at nothing. The exceptions are real geometry: the circle, the triangle, the half circle, and the round avatar.

## Motion

Short, linear, and along the grid's two axes. Nothing fades, scales, turns, or springs.

- **The grid shows itself:** while the visitor moves the pointer, presses, types, or scrolls, its column lines and every eighth-unit row appear, then vanish after `duration-hold` of stillness. A modifier key held alone is not acting.
- **From field to field:** re-ordered modules, figures, rows, and the rows of the poster travel over `duration-move`, across first and then down.
- **One shape at a time:** choosing a family moves its shape to the middle field of the object, after whatever stood there has gone home.
- **Arrival:** the headline, the blocks, and the closing numeral slide in along x over `duration-scene`, once; a new row of the poster and the large shape of a newly chosen family slide in the same way when they appear.
- **Links:** the page scrolls to a section at one even speed over `duration-scene`.
- **Hover:** ink is drawn across a control from the left over `duration-quick`.
- **Dialog and message:** the dialog slides in from the right edge, the message from the left.
- **Reduced motion:** everything is where it belongs at once; the grid still answers.

## Voice

Facts in short sentences: what, where, when, how much. Numbers as numerals. Titles of a few words. No praise of one's own product, no exclamation marks, no "discover" or "experience".

## Components

### navigation
Text links. On the landing page a row on the grid; in the application a ruled column with a red square at the current one.

### button
A flat block, heavy type, a two-pixel border. The main action is an `accent` field with `on-accent`. Hover draws `ink` across it. A quiet button has no border until hovered.

### link
`ink` text over a two-pixel `accent-text` underline.

### input
A `surface` field with a heavy rule under it, label above. In error the rule turns `danger` and a line says what to do.

### select
The same field with a small triangle pointing down at its right.

### checkbox
A square; ticked it fills `accent-text` with a tick in `ground`, a dash when partly ticked.

### switch
A square track with a square block that slides along it; switched on, the block stands at the right in `accent-text`, and the track keeps its ground.

### tabs
Words in a column or row; the chosen one is an `ink` field with `ground` text.

### figure
A label, one very large numeral, a note, and a flat bar filled to its share.

### card
No box: a block is what stands under a rule in its columns.

### chart
Flat bars with no gap within a week, a gutter between weeks, a heavy baseline.

### table
Small tabular figures, a heavy rule under the heads, thin rules between rows. The sorted head is an `ink` field with a triangle. A chosen row is backed and boxed. `data-label` names a column on a phone.

### status
A plain shape and the word, no tag behind it. `data-status` names the stage: `new`, `active`, `ready`, `done`.

### dialog
A column at the right edge, full height, a heavy rule on its open side, over `scrim`.

### toast
An `ink` bar at the lower left.

### empty state
The three shapes large, a heading, a line, a button, all flush left.

### footer
A heavy rule, a sentence, and links in a row.

## The object

A sphere, a cube, and a cone on nine fields, seen straight on and printed flat: one tone where lit, a thinner one where not, in `accent`, `ink`, and `ink-soft`. A press on a field brings a shape there, across and then down; pressing a shape's own field moves it to the next free one. Enter moves all three on by one. Set `data-lead` on the container to `0`, `1`, or `2` and that shape takes the middle field and the `accent`, one move at a time. Nothing turns, and nothing moves until asked.

To swap the shape, tell your agent: "Replace the body of shape() with (your shape): three BufferGeometry objects with normals, each at most one unit across. Keep finish() and mount()."

## Do's and Don'ts

- Do put every edge on a column line, and leave columns empty on purpose.
- Do set one thing very large on each screen.
- Do let colour mark one thing at a time.
- Don't centre a stack, box a paragraph, or add a shadow, gradient, or rounded card.
- Don't ease, fade, or bounce; move along one axis at a time.
- Don't decorate with anything but the three shapes and the rules.

## Checks

- [ ] Do the grid's lines appear while you move, and vanish when you stop?
- [ ] Does every block start and end on a column line?
- [ ] Is the text flush left, with one thing very large on each screen?
- [ ] Is every corner square, with no shadow and no gradient?
- [ ] Do filtered modules and sorted rows travel across and then down?
- [ ] Does choosing a family bring its shape to the middle of the object, one move at a time?
- [ ] Does what the visitor adds set itself as a poster, its rows as large as their number allows?
- [ ] Does the hall invert, and does the square in a seat tell its price?
- [ ] Are the object's shapes flat, and do they move only when asked?
- [ ] Is each status a different shape as well as a word?
- [ ] On a phone, is each table row a module with names over values?
- [ ] Under reduced motion, is everything in place at once?
