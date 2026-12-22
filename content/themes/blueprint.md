## Overview

A working drawing: white lines on Prussian blue, or blue lines on white print and on tracing vellum. Every screen is a sheet with a ruled frame, views with their names under them, parts lists, and a title block, and it measures itself: dimension lines show the real size of what they are on. Precise, plain, and confident, the manner of someone who makes things to a tolerance. Not a dark theme with a grid behind it: the lines are the design, in three weights, and each one says something. Not a sci-fi screen either: no glow, no scanning, no targeting marks.

## Colors

- `ground` is the paper of the sheet, `surface` a view or a figure laid on it, `sunken` the inside of a field.
- `ink` is the line of the pen: frames, outlines, and text. `line` rules tables; `edge` draws the thin lines of controls.
- `accent` is the chinagraph pencil: dimension lines, the one filled key on a screen, the stamp, what is selected. It never fills a large area.
- `--blueprint-grid` is the faint squared ruling of the paper. It lies behind the sheet and never behind a table.

## Typography

Capitals for every name on the drawing: headings, view names, column heads, field labels. Sentences for what is read. Every figure is set in the figure face, `--blueprint-font-figure`, monospaced with even digits. Three sizes carry a sheet: the title, the heading of a view, and the small lettering of dimensions and labels.

## Layout

### The landing page

One drawing sheet. A heavy frame stands fixed in the window with its zones numbered along the top, and the page passes under it. A thin strip at its head holds the name, the views of the sheet as links lettered A to D, and the revision stamp. The views are divided by thin lines:

1. **The first view.** Left, the headline in capitals, one paragraph, and two keys; under them a parts list, ruled like a schedule, its items numbered in balloons. Right, the object in a ruled frame with its view name. The balloons of the object are the numbers of the list.
2. **The work as a chain of dimensions.** Three legs side by side, each exactly as wide as the days it takes, each with its dimension line and arrowheads above its heading and text, and one dimension for the whole under them.
3. **Size it.** Three columns: a slider and two sets of choices; the drawing they change, with its centre lines, pitch circle, and two dimensions; and the three figures that follow from them, each under a medium line.
4. **The title block.** A medium frame split in two: the request on the left, the fields of a drawing on the right in a ruled table, and a closing line across the foot.

Below 900 the views stack and the title block's fields go under its form. On a phone the keys take a whole line each, the chain stands upright with a line down its left, and the parts list drops its last column.

### The application screen

Laptop (900 up): the whole screen inside a heavy frame. At the left the drawing's index: a centre mark and the name, the places lettered in circles, a small title block, and the user. To its right a header strip with the title, the date, a search field, a stamp, and the main key; then each part under a thin rule, its name after the word "View": four figures in ruled boxes, a hatched chart, and the table as a schedule; a footer strip.

Below 1024 the index lies across the top; below 1100 the figures stand two by two. On a phone each table row becomes a small ruled block with its column names lettered in it.

## Elevation & Depth

None. A drawing is flat. What matters more has a heavier line: the frame of the sheet is heaviest, the outline of a thing medium, everything that measures or divides thin, in the proportion four to two to one. Only the dialog and the toast cast a shadow, being a sheet laid on the sheet.

## Shapes

Rectangles, circles for balloons, marks, and arrowheads. Corners follow the corner tokens: sharp, broken at the edge, or filleted as a machined part is. Hatching at forty-five degrees means a cut face: a key held down, a series in a chart, a finished state.

## Motion

The pen draws; nothing fades in for its own sake.

- **A view is drawn** once, as it is first reached: the pen runs round it and along its outlines over `duration-scene`, and only then its dimensions appear.
- **Dimensions are live.** An element marked `data-measure` carries its real width and height, redrawn whenever it changes. Whatever the pointer or the keyboard is on (a key, a field, a figure, a list) is measured the same way.
- **A sheet unrolls:** the dialog and toast open from the top edge downwards over `duration-move`.
- **A key goes down** by a hair and is ringed.
- **Reduced motion:** the dimensions are there from the start, and nothing draws or unrolls.

## Voice

Exact and short, as notes on a drawing. Figures with their units, parts by their names. A sentence says what is done and by when. No praise of itself, no exclamation marks, no jargon a customer would not use when holding the broken part.

## Components

### navigation
A ruled index. Each place has a letter in a circle; the current one is filled with the accent and stands on a surface. Under the list, a small title block. On a narrow screen it lies across the top.
### button
A medium outline, capitals. The main action is filled with the accent. Held down, a key moves by a hair and takes an inner line; under the pointer it is lightly hatched.
### link
Underlined with a medium line of the accent.
### input
A thin ruled box on the sunken tone, its label in capitals above. A fault gets a medium line in the danger colour and a note under it.
### select
As an input.
### checkbox
A square box. Ticked, it is crossed from corner to corner, as a box on a drawing is.
### switch
A ruled slot with a square slide; on, the slide is filled with the accent and stands to the right.
### tabs
The sheets of a set: thin outlined tabs; the chosen one has a medium outline and a heavy accent line at its foot.
### figure
A ruled box: the label in capitals, the figure large, its note, and under them a dimension line with end ticks, as long as the share the figure stands for.
### card
A medium outline on the surface tone.
### chart
Hatched bars, the two series hatched in opposite directions and in two colours, on a thin frame with a medium base line.
### table
A schedule: a medium frame, thin rules between every cell, column names in capitals over a medium line. Numbers in the figure face, ranged right. A selected row is ringed by a dashed accent line, the way a revision is marked.
### status
A drawing symbol and its word in capitals in a thin frame: a circle, a triangle, a square, and a hatched circle, each in its own colour.
### dialog
A sheet with a heavy frame, its title over a medium line, and a small title block naming the form.
### toast
A revision note at the lower right, ringed by a dashed accent line.
### empty state
A view with nothing drawn in it yet: a dashed frame with centre lines and a circle, a heading, a line, and a key.
### footer
A strip under a medium line.

## The object

A gear stage drawn isometrically: a wheel of thirty-two teeth, a pinion of twelve, two shafts, a key, and two collars, every edge a fine line and the faces in the colour of the paper, so that hidden lines stay hidden. It stands taken apart, with numbered balloons and two dimensions. A press puts it together, and together it runs; another press takes it apart. The mouse tilts the view a little. It is a button, so a keyboard can work it too.

To swap the shape, tell your agent: "Replace the body of shape() with (your shape): a list of parts, each with its geometry, its assembled and exploded positions, its turning rate, and if numbered its balloon offset, within about four units across. Keep finish() and mount()."

## Do's and Don'ts

- Do let line weight say what is what: heavy frame, medium outline, thin measure.
- Do set every figure in the figure face, and every name in capitals.
- Do keep dimension lines true: they read the element they are on.
- Don't add glow, blur, gradients, or shadows to lines.
- Don't rule a grid behind text in a table.
- Don't use dimension lines as ornament with invented figures.

## Checks

- [ ] Do the lines come in three weights, four to two to one?
- [ ] Does every dimension show the real size of what it is on, and follow it when the window changes?
- [ ] Is the thing under the pointer or the focus measured, and nothing else added by hovering?
- [ ] Does each view draw itself once, and stay drawn?
- [ ] Is every drawing named under it, and every part in it numbered in the list?
- [ ] Does the page pass under the frame of the sheet, with the frame standing still?
- [ ] Is the accent kept to dimensions, one key, the stamp, and what is selected?
- [ ] Under reduced motion, is every dimension there at once and nothing moving?
