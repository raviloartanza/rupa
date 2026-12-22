## Overview

The grown line. One whiplash curve runs from the top of the page to the bottom, drawn as the visitor comes to it, putting out leaves and opening a flower at each place that matters, widest where the visitor is now. The line is the structure, not a sticker: it edges the navigation, frames the pictures, and draws the chart. Muted, warm, and unhurried, the manner of a house that does one thing by hand. Keep one ornament to a view, keep forms and tables straight, and keep away from the geometric Vienna and Glasgow branch, which turns into another style.

## Colors

- `ground` is the paper, `surface` the inside of a window, a flask, or a field.
- `--art-nouveau-stem` draws the line, the leaves, and the drawn ornaments. `--art-nouveau-petal` and `--art-nouveau-heart` paint the flowers; `--art-nouveau-cream` is the white one, the same by day and by night, and `series-2` paints a second kind.
- `ink` outlines the petals and fills what is chosen. `edge` draws the frames of panels and controls, `line` the hairlines.
- `accent` is kept for the one main action of a screen.
- Muted colours throughout: olive, ochre, plum, peacock. Nothing bright beside a flower.

## Typography

A drawn face with one weight for the name, headings, and figures, and a plain text face for everything that is read. Headings are large and set a little loose. Italic, in the text face, is for dates, notes, and what happens when. No capitals set wide, and no bold headings: size alone makes the hierarchy.

## Layout

### The landing page

Asymmetric, and routed for the line: every section leaves a free path for it. In one column of `layout-width`:

1. **The masthead.** The name in the display face, and links whose underline grows.
2. **The first view.** Left, the headline, a paragraph, and two keys. Right, the object in a tall arched window with a second line around it. The line starts between them and leaves past the window.
3. **Four arches,** side by side, each set a step higher than the one before, so that they climb to the right. A flower opens inside the top of each.
4. **The blend.** Left, four measures with a slider each; right, a bottle, stoppered and necked, that fills in bands as deep as the drops. The line passes down the left margin.
5. **The year,** its four times on alternate sides of the line, which runs down the middle and flowers beside each.
6. **The sample.** A letter in a leaf-cornered panel, and the largest flower beside it, where the line ends.
7. **The foot:** the name, a line, and a link, centred.

The line is drawn in an SVG laid over the page. The stylesheet places empty marks, and the script draws through them in the order they stand, so each width of screen has its own route. Below 1024 the arches stand one above another, alternately left and right, with the line passing through the room beside them. On a phone the line keeps to a margin at the left and everything else stands beside it.

### The application screen

Laptop (1024 up): a column at the left whose right edge is a living line with leaves, holding a flower and the name, the places with leaf corners, a tall sprig, and the user. To its right the title with a tendril under it, the date, a search field, and the main key; then each part with a leaf before its name: four figures under arches, a chart of two flowing lines, and the ledger, straight, under a heavy line of the stem colour.

Below 1024 the column lies across the top; below 1100 the figures stand two by two. On a phone each table row becomes a block with its column names over the values.

## Elevation & Depth

Shallow. Frames are single fine lines; a window and a letter cast one long soft shadow (`shadow-raised`), and what lies over the page a longer one (`shadow-floating`). The flask is shaded inside (`shadow-sunken`). A second line set a little outside a frame (`outline-offset`) stands in for depth.

## Shapes

Leaf corners: two diagonal corners round, the other two nearly sharp, so that a key, a tab, or a panel reads as a leaf. Windows and figures are arched. Petals, buds, and tendrils are the only other shapes; straight lines are for text, forms, and tables.

## Motion

Growth, and nothing sudden.

- **The line grows** down the page as far as the visitor has come, over `duration-scene`, and never draws back. Leaves and flowers open as it reaches them, unfurling with a turn, and above two headings it throws a curl into the empty room.
- **The flower nearest the middle** of the screen opens widest and turns a little.
- **Keys and places turn their leaf over** under the pointer: the round corners change sides.
- **Words and windows unfurl** from one corner at the first paint, and so does the dialog.
- **A link's line grows** from its first letter.
- **The chart's two lines** are grown from left to right, their corners bent into curves.
- **Reduced motion:** the whole line, every leaf, and every flower are there from the start; nothing unfurls.

## Voice

Quiet, concrete, and seasonal, the way a grower speaks: what is cut, when, and what becomes of it. Months and hours in words. Short sentences; no superlatives, no "luxury", no exclamation marks. A button says the act: "Add a drop", "Send a vial".

## Components

### navigation
Places with leaf corners; the current one is filled with ink, its small leaf mark filled with the heart colour. A wavy line with leaves runs down the edge of the column. On a narrow screen the places lie across the top, over a line of the stem colour.
### button
A leaf: two round corners and two sharp. Under the pointer the corners change sides. The main action is filled with the accent.
### link
A hairline under the words, over which a heavier line of the stem colour grows from the left.
### input
Plain and straight, a fine frame on the surface tone, its label in bold above.
### select
As an input.
### checkbox
A small leaf. Ticked, it turns a quarter and flowers: the heart colour in a field of ink.
### switch
A leaf-cornered slot with a round knob; on, the slot fills with ink, its corners change sides, and the knob takes the heart colour.
### tabs
Leaf-cornered keys with a hairline; the chosen one is filled with ink and its corners change sides.
### figure
A panel under an arch, centred: label, number, note, and a stem grown as far as its share with a bud at the tip.
### card
A fine frame on the surface tone, leaf-cornered or arched.
### chart
Two flowing lines, one solid in ink and one dashed in the second colour, over hairlines at each week, in a panel with one deeply rounded corner.
### table
Straight and plain: a heavy line of the stem colour above, hairlines between rows, no rules between cells. The sorted column is filled with ink; a selected row takes a bar of ink at its left.
### status
A leaf-shaped tag in the status colour and its tint, with its own shape: a ring, a half leaf, a whole leaf, a full round seed.
### dialog
A panel with two deeply rounded corners, unfurling from one corner over the scrim.
### toast
A leaf that unfurls at the lower right.
### empty state
A closed bud on its stalk, a heading, a line, and a key, in a leaf-cornered frame.
### footer
A hairline, and small lettering under it.

## The object

A flower bud on a curved stalk, with two curling leaves, a tendril, and ten petals shaded from the heart to the tip, each drawn round with a fine line, over seven stamens. A press opens the bud and the next closes it; the plant leans after the pointer. It is a button, so a keyboard can work it too.

To swap the shape, tell your agent: "Replace the body of shape() with (your shape): a list of parts, each with its geometry and the name of its material (petal, stem, leaf, line, or heart), within about four and a half units of height. A part that opens is named petal and has an edge geometry, a place, a turn, and a lean shut and open. Keep finish() and mount()."

## Do's and Don'ts

- Do let one line run through the whole page, and route the layout so that it never crosses text.
- Do flower only where something is: a part of the page, a choice, a season.
- Do keep tables, forms, and long text straight and plain.
- Don't stick ornaments in the corners, or repeat one drawing as wallpaper.
- Don't use sharp geometric decoration, sun rays, or stepped forms.
- Don't use bright or pure colours.

## Checks

- [ ] Is there one unbroken line from the first view to the last, and no second ornament competing with it?
- [ ] Does the line keep clear of all text, at the width of a laptop, a tablet, and a phone?
- [ ] Is the line drawn only as far as the visitor has come, and does it stay drawn?
- [ ] Does the flower nearest the middle of the screen open wider than the others?
- [ ] Do keys, places, and panels have leaf corners, and do forms and tables stay straight?
- [ ] Are the colours muted, with the accent on one action only?
- [ ] Does the overlay take no pointer events and add no scroll?
- [ ] Under reduced motion, is the whole line drawn and every flower open from the start?
