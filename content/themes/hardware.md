## Overview

A panel of real equipment, not a picture of one: metal screwed into a rack, engraved names, dark windows that glow, lamps that say what is on, needles that say how much, and knobs that turn when they are dragged. Depth comes from one lamp overhead: every raised thing has a bright top edge and a dark bottom one, every sunken thing the reverse. Not a toy and not a film prop: no rivets for decoration, no rust, no wood, no dials that do nothing.

## Colors

- `ground` behind the rack, `surface` for the face of every panel and key, `sunken` for wells, gauges, table beds, and fields.
- `ink` for engraving and text, `ink-soft` for hints. `edge` for the unlit ticks and field rims, `line` for table rules.
- `accent` is the one signal colour: the main key, lit lamps, the curve on the glass, the pointer of the object. `accent-text` for needles, lit ticks, links.
- Glass is `--hardware-glass`, and what it shows is `--hardware-glow`. `--hardware-steel` is the metal of knobs, `--hardware-screw` of screws, `--hardware-grain` the brushing.
- Status colour is by role and always beside its word: `positive`, `caution`, `info`, `danger`.
- A chosen key, tab, row, or menu item turns `ink` with `ground` lettering and lights a lamp. The change is seen without colour.
- Chart series: `accent` and `--hardware-glow`, both on glass.

## Typography

Engraved capitals for names: menu, keys, panel titles, field labels, small, strong, widely spaced, with a light line under the cut. Large headlines in the display face. Every figure that changes is set in the readout face, `--hardware-font-readout`, monospaced with even digits, on glass. Body copy in sentence case; keep it short.

## Layout

A rack: panels of full width, one under another, a hair of gap between them, each with a screw in all four corners. `layout-width` caps the rack. Corners follow `radius-card`; spacing follows the `space` tokens.

### The landing page

A kiln controller, or your product, as one rack with a rail of round holes down each side.

1. A masthead panel that stays on top: the name large with its model in the readout face, a power lamp, and a key for each panel below. The key of the panel in view stays lit. On a phone the four keys fill a second line.
2. Hero panel, two columns: left, a large headline, a lead, two keys; right, a round well holding the one large knob (the object) inside its ring of ticks, its name, its readout, and a minus and a plus key. It fills most of the first screen. Below 1024 the well follows the words.
3. A program panel: beside each other, a glass window with a curve that redraws itself from the settings, and three smaller knobs; under them, preset keys (the matching one stays down) and a toggle.
4. A monitor panel: a needle gauge with its scale, a glass window with a large figure and the phase, four lamps, a run key and a stop key. Running takes a few seconds and shows the needle, figure, and lamps moving through the whole job.
5. A log panel: a table on glass, one past job a line, each with a recall key that sets every knob back.
6. A nameplate panel: a two-column plate of specifications, the price on glass with one key, a strip of cooling slots.
7. A slim footer panel: a serial line and a link back up.

### The application screen

The same rack. Laptop (1024 up): a tall narrow panel at the left holds the name with a lamp, the menu as keys with a lamp each (the current one down and lit), slots cut in the metal, and the user; to its right a header panel with the title, the date, a search field, and the main key; then a panel of four small gauges beside a panel with the chart, the table panel across both, and a footer panel.

Tablet: the menu panel lies across the top, the other panels stack.

Phone (below 768): the menu becomes a row of five keys fixed to the foot; each table row becomes a sunken card, one labelled value a line.

## Elevation & Depth

Four heights, all lit from above. Raised panels (`shadow-raised`) carry a bright inner top edge, a dark ring, and a short drop. Keys and knobs (`shadow-control`) stand a little higher and go down when pressed (`shadow-pressed`, with an `ink` ring). Glass, wells, and fields are sunk (`shadow-sunken`). Only the dialog and toast float (`shadow-floating`). No blur behind, no glass frosting, no flat cards.

## Shapes

Panels and keys take the corner tokens: nearly square when machined, rounder when milled, square when sheared. Knobs, lamps, screws, and gauges are round. Screws are socket heads drawn in CSS, one a corner. Cooling slots are a row of narrow pills.

## Motion

Mechanical: things have weight, overshoot a little, and settle. Nothing loops.

- **Keys** go down two pixels in `duration-press` and come back up.
- **Knobs** turn when dragged up or to the right (a finger drags sideways, so the page still scrolls), or with the keys; released, the cap and the object's pointer settle with `ease-spring`.
- **Needles** swing over `duration-move` and pass their mark slightly.
- **Power on:** each panel starts dark, then every lamp lights and every needle sweeps to the end, then they show the truth, over half of `duration-scene`, once, as the panel comes into view.
- **Dialog** drops into place from just above.
- **Reduced motion:** nothing powers on, needles jump to their values, the running job shows its end at once.

## Voice

Plain, confident, short, like a good manual. Say what a control does, then stop. Figures with units. Names of keys are one or two words. No exclamation marks, no "revolutionary", no jokes.

## Components

### navigation
A column of keys, each with a small lamp. The current key stays down, turns `ink`, and its lamp takes `accent`.

### button
A key of brushed metal with engraved lettering. The main action is `accent` with `on-accent`. Pressed, it goes down and takes an `ink` ring. Disabled is flat and sunk.

### link
Strong underlined `accent-text`.

### input
A sunken field with an `edge` rim and an engraved label. In error, a `danger` rim and a line of words.

### select
The same field with a small triangle.

### checkbox
A small sunken square; ticked it fills `ink` with a `ground` tick.

### switch
A toggle: a steel bead in a dark slot that is thrown to the right, and the slot lights `accent`.

### tabs
A sunken strip of keys; the chosen one stands up dark.

### figure
A small gauge: a scale of ticks, a needle at the figure's share, its engraved name, the value in the readout face, a note.

### card
A sunken plate with no border.

### chart
Glass with stacks of lit segments, two a period, and the figures of the scale in the readout face.

### table
A sunken bed of rows with thin rules; the sorted head dark with a triangle, a chosen row dark. `data-label` on a cell holds its column's name, which a phone prints before the value.

### status
A pill in the soft colour of its role with a small lit bead and the word. `data-status` names the stage: `new`, `active`, `ready`, `done`.

### dialog
A service panel with its four screws, dropped over `scrim`.

### toast
A strip of glass at the lower right with a lit lamp.

### empty state
A gauge at rest, a heading, a line, a key.

### footer
A slim panel of its own with a line of small text and links.

## The object

A large knob, seen from just in front: a knurled rim, a top spun on a lathe so two wedges of light lie across it, a soft shadow, and a pointer in `accent`. Set `data-turn` on its container from `0` to `1` and the pointer goes there, passing the mark a little. The light leans toward the mouse. It draws only when something changes.

To swap the shape, tell your agent: "Replace the body of shape() with (your shape): one BufferGeometry, centred, about two and a half units across and one unit high, its top facing up. Keep finish() and mount()."

## Do's and Don'ts

- Do light everything from one side, above.
- Do make every control do something real, and say its value in words and figures.
- Do keep one signal colour.
- Do set every changing figure in the readout face.
- Don't add screws, rivets, or grilles where a panel would not have them.
- Don't use gradients that are not metal or glass.
- Don't loop an animation.

## Checks

- [ ] Is every panel screwed at its four corners and lit from above?
- [ ] Does every knob turn by dragging, by arrow keys, and by its minus and plus keys?
- [ ] Does turning the large knob turn the object's pointer?
- [ ] Does a preset move every knob and redraw the curve, and does a knob turned by hand leave it?
- [ ] Does a panel light its lamps and sweep its needle once as it comes into view?
- [ ] Is a chosen key, tab, or row dark with light lettering, not only a colour?
- [ ] Are changing figures monospaced, on glass?
- [ ] Do the figures of the application screen read as needles at their share?
- [ ] Does a pressed key go down, and nothing animate on its own after it settles?
- [ ] Under reduced motion, is every value shown at once with nothing sweeping?
- [ ] On a phone, do the keys fill their rows and each table row read as a card?
