## Overview

Metal that behaves like a liquid. Chrome with a sky, hard dark horizons that never cross a word, and the accent reflected in it; drops that merge and part; a highlight that sweeps across; a blob of mirror that swells toward the hand. Around it, pale silver by day or a deep lacquered night, pools and pills instead of boxes, and clear plastic in lime and tangerine. The optimism of the year 2000, with nothing that looks like a panel, a knob, or a real product. It is not grey gradients on rounded buttons: if the metal neither moves nor mirrors, it is wrong.

## Colors

- `ground` is the room, `surface` a flat pool where words are read, `sunken` a well pressed into it.
- `--y2k-chrome-shine`, `--y2k-chrome-silver`, and `--y2k-chrome-shade` are the metal from its brightest to its darkest band. The metal stays silver in every tone, dark ones too, so its lettering, `--y2k-chrome-on`, is always dark. White on silver is unreadable: never set it.
- `accent` is what the metal reflects: the lower band of every mirror, the rim of the main key, the glow behind the object.
- `--y2k-chrome-lime` and `--y2k-chrome-tangerine` are the plastics of the period, for shells and glints.
- `ink` as a fill, with `ground` as its lettering, marks the open tab; `--y2k-chrome-on` as a fill marks the current place on the chrome rail.

## Typography

A wide, rounded-square display face for headlines, names, and figures, and a soft round face for everything read. Headlines are short, two lines, never set in capitals. The landing headline is solid ink over a shadow in the accent that slides away from the pointer.

## Layout

### The landing page

Round things afloat on one column of `layout-width`, over two soft pools of colour fixed behind everything. No rectangle with square corners anywhere.

1. **The dock.** A pill of chrome that stays at the top: a bead and the name, two links, the main key.
2. **The first view.** Left, the headline, a sentence, two keys. Right, the object floating in a round glow, with a line that says to come near.
3. **The pool.** One large irregular pool. In its middle a ball of metal holds the message; five drops float round it. A tapped or carried drop slides into the middle ball and a neck of metal joins them. Under it the main key, which sends the ball away and leaves the pool ready, and a line saying what was sent.
4. **The shells.** Three clear plastic bodies shaped like drops, the middle one set lower, each with a round dark screen and, showing through, solid works (board, coil, chip, cell, screws) tinted by the plastic. Under them four facts in pills.
5. **The order.** One pale pool holding a name, a shell, and the key.
6. **The foot.** A puddle of chrome with a domed top edge.

Below 900 the first view stands in one column, centred. On a phone the pool is taller, its drops smaller, and the shells stand in one row to thumb sideways, which snaps to each and always shows the edge of the next.

### The application screen

Laptop (1024 up): a rail of chrome with large round corners, floating free of the left edge, holding a bead and the name, the places as pills with the current one filled dark, and the user. Beside it, on the flat ground: the title and date, a search field and the main key in chrome; four figures with rims of chrome and a tube of liquid for each share; a chart of capsule bars; the table flat and pale; a plain footer.

Below 1024 the rail lies across the top; below 1100 the figures stand two by two. On a phone each table row becomes a block with its column names over the values.

Chrome is for the frame and the main key.

## Elevation & Depth

Soft and tall: a bright inner edge on top (`highlight`) and a long shadow that starts well below (`shadow-raised`, `shadow-floating`). A pressed thing loses its height (`shadow-pressed`). A rim of chrome, a gradient border, stands in for a drawn line on cards, the chart, and the dialog.

## Shapes

Drops, pools, and pills. Cards take the corner tokens, from full bubbles to nearly milled; every second figure swaps the large and the card radius. The drop, three round corners and one point, is the mark beside the name, the dot of a new status, and the sort arrow.

## Motion

Liquid: things flow, merge, and settle, and nothing slams.

- **Drops merge and part.** A poured drop slides to the middle on `ease-spring`; the neck between it and the middle ball is redrawn every frame as two curves leaving each ball along its tangent. A drop carried near the middle ball reaches for it, and a light turns slowly on every bead.
- **What is sent pinches off.** The middle ball, words and all, rises from the pool, a neck of metal stretching until it breaks, and flies off shrinking.
- **A highlight sweeps the metal** once when a key or shell comes into view and each time the pointer reaches it, over `duration-scene`.
- **The reflection follows the pointer.** A glint on every mirror, and the shadow under the headline, move with it.
- **The dialog and the toast well up** out of a drop. Chart bars rise once.
- **Reduced motion:** nothing bobs, sweeps, or travels; a poured drop is in place at once, its neck already drawn, and what was sent rests as a small ball above the pool until the next drop is poured.

## Voice

Light and short, to "you", in words of liquid: pour, drop, splash, wobble. Facts stay plain. No exclamations.

## Components

### navigation
On the chrome rail, pills with a small accent bead. The current one is filled with the dark lettering colour, its words bright. On a narrow screen the rail lies across the top, without the beads.
### button
A pill with a soft shadow that lifts a little under the pointer and settles when pressed. The main one is chrome with a rim of accent, and a highlight crosses it. A quiet one is underlined text.
### link
Underlined in the accent, three pixels thick, doubling under the pointer.
### input
A pale well pressed into the surface, its label above. A fault rims it in danger and tints it.
### select
As an input.
### checkbox
A rounded square well. Ticked, it fills with ink and shows a pale tick.
### switch
A sunken pill with a bead of chrome; on, the pill fills with ink and the bead slides across.
### tabs
One sunken pill holding all; the chosen one is a drop of ink.
### figure
A flat face in a rim of chrome: label, the number in the display face, a note, and a tube filled with liquid as far as its share.
### card
A flat face in a rim of chrome with a long soft shadow.
### chart
Capsule bars on a flat face: one series a filled accent with a gleam down it, the other ringed and striped.
### table
A flat pale pool with large corners, fine rules, a sunken head, and the sort mark a drop.
### status
A pill in the status colour and its tint, with a mark of its own: drop, ring, diamond, or circle.
### dialog
A large round pool in a chrome rim that wells up from the middle, a run of metal under its title.
### toast
A pill of chrome with an accent rim at the lower right.
### empty state
A flat pool with one large bead, a heading, a line, and a key.
### footer
Quiet small lettering, no rule.

## The object

A blob of liquid metal: a perfect mirror whose surface runs with slow waves, swells toward the pointer, lets a drop pinch off and takes it back, and splashes where it is pressed. It mirrors a room painted in code, so it needs no photograph: a pale sky, a hard horizon, a floor in the accent colour, and a few lamps, all turning with the pointer. It is a button, so a keyboard can splash it too.

To swap the shape, tell your agent: "Replace the body of shape() with (your shape): a part named for the body and a small one for the drop, in that order, each with its geometry and the material metal. The waves push every vertex out along the line from the centre, so keep the body roughly round and closed. Keep finish() and mount()."

## Do's and Don'ts

- Do give metal a hard horizon and the accent below it; a smooth grey ramp is not chrome.
- Don't run a horizon through words: under the label on a key, above the words on the footer.
- Do keep lettering on metal dark, and data on flat pale or deep surfaces.
- Do let things move as liquid does: join, stretch, part, settle.
- Don't draw a panel, a knob, a screw on the interface, or a square corner.
- Don't use a photograph for a reflection, or copy the shape of any real device.

## Checks

- [ ] Does every piece of metal show a sky, a hard horizon, and the accent?
- [ ] Is every label on metal clear of the horizon, also while the highlight sweeps?
- [ ] Is all lettering on metal dark, in light and dark tones alike?
- [ ] Does a poured drop join the middle ball by a neck that stretches and thins as they part?
- [ ] Does sending pinch the message off the pool and leave the pool ready for the next?
- [ ] Does a highlight cross the main key when the pointer reaches it?
- [ ] Is the object a mirror that swells toward the pointer and splashes on a press?
- [ ] Is the chosen place, tab, drop, and shell told apart without colour alone?
- [ ] Under reduced motion, is everything in place at once and nothing moving?
