## Overview

A kitchen table with paper on it: torn pages, postcards, stamps, tickets, stickers, and tape, each a few degrees askew on a soft shadow, each there to be picked up, turned over, peeled off, and stuck down again. Warm and a little messy. It is not a page of tilted boxes: no hard black shadow, no heavy frame, every edge says how the piece was made, and a thing that looks loose is loose.

## Colors

- `ground` is the table: kraft paper, a cutting mat, a black album page, or denim.
- `--scrapbook-paper` with `--scrapbook-pen` and `--scrapbook-pen-soft` is the paper of the loose things. It stays paper in every base tone, so write on it with the pen, never with `ink`.
- `--scrapbook-peach`, `--scrapbook-aqua`, and `--scrapbook-butter` are sticker and note papers; `--scrapbook-label` is masking tape written on; `--scrapbook-tape` is clear tape, seen through.
- `--scrapbook-rule` and `--scrapbook-margin` rule a notebook page; `--scrapbook-grain` and `--scrapbook-grid` give the table its fibre and, on the mat, its squares.
- `surface`, `ink`, and `edge` are the pages of the application, light or dark with the tone.
- `accent` is the one ink that ties the pieces: main key, pins, underlines, air mail bars, crayon.

## Typography

A display face for headlines and figures; handwriting (`--scrapbook-font-hand`) for short notes only; a typewriter face (`--scrapbook-font-label`) for labels, keys, and stamps; the plain body face for everything read at length or typed into.

## Layout

### The landing page

One table, then three things to do at it, in one column of `layout-width`:

1. **The top.** The name on a luggage tag with its hole; the places as strips of masking tape, none quite level.
2. **The table**, the first screen, a grid of twelve columns whose things overlap: a torn ruled page with the headline and two keys at the left; the object over a taped pad of squared paper at the right, with a handwritten dare; below and across the seam a ticket, a postcard that turns over, and a postage stamp, and a line that says how to move them.
3. **The pile.** Last month's cards heaped one on another, the top one turned over to read and tucked under the rest for the next; beside it three sticky notes that number the steps.
4. **The envelope.** A sheet of stickers to peel and an air mail envelope they are stuck on, at fixed angles; a sentence below reads back what is on it.
5. **The reply card**, taped to the table: what it is for on the left, lines to write on at the right, and a postmark that is slammed on when it is posted.
6. **The foot**, a torn strip of masking tape.

Below 1024 the page of the headline takes the whole width and the pad and postcard share a row. On a phone everything is one column, still askew.

### The application screen

A ring binder. Laptop (1024 up): the punched cover down the left with the name in the display face, the places as index cards with a coloured tab each, the chosen one pulled out, and the user. To the right the title underlined by hand, the date, a search field, and the main key; each part under its name on a strip of tape: four figures as index cards held by tape, their share scribbled in crayon; a chart coloured in on squared paper; a table that is a page of a lined pad with its margin ruled in red, under folder tabs. A footer on masking tape.

Below 1024 the cover lies across the top; below 1200 the figures stand two by two. On a phone each table row becomes a card with column names over the values.

## Elevation & Depth

A thin dark line under the edge and a wider soft fall: `shadow-control` for keys, `shadow-raised` for cards and pages, `shadow-floating` for what is held and for the dialog. A torn or toothed shape casts its own outline with a drop shadow.

## Shapes

Torn, toothed like a stamp, notched like a ticket, forked like tape. The corner tokens cut the cards: scissors, corner punch, or die.

## Motion

Hands on paper. Only `translate`, `rotate`, `scale`, and `opacity` move.

- **Dealt.** At the first paint the things drop onto the table one after another.
- **Picked up.** A held piece grows and swings with the hand's speed; put down, tape slaps across it at a new angle. A mouse takes it anywhere, a finger by the pin so the page still scrolls, a keyboard with Enter on the pin and the arrow keys.
- **Turned over.** A card flips on its upright axis; the hidden side is inert.
- **Tucked.** The top card of the pile slides out to the side and goes under; a sideways swipe does the same.
- **Peeled and stuck.** A sticker leaves a dashed outline on its sheet and slaps onto the envelope.
- **Stamped.** The postmark comes down large and settles, and the dart flies a loop.
- **Slid under tape.** A section further down slides up into place as it is reached.
- **On the application screen** the chart is coloured in from the baseline, and the dialog and the toast slide in like letters pushed across the table.
- **Reduced motion:** things move only when a hand moves them; no card flips through the air, nothing drops, slides, or loops.

## Voice

A note to a friend: short, warm, particular. Name real small things (the kettle, the back room, the heron on the shed). Say what to do in plain verbs: "Flick it", "Turn over", "Stamp and post". No slogans, no exclamation marks.

## Components

### navigation
Index cards with a coloured tab; the current one pulled out, framed in ink, and bold.
### button
A label stuck on: it lifts a corner under the pointer and is pressed flat. The main action is in the accent.
### link
A hand-drawn wavy underline that straightens and thickens under the pointer.
### input
A plain box with its label in the typewriter face; on the reply card a single ruled line in pen. A fault tints it and writes the message by hand.
### select
As an input.
### checkbox
A slightly crooked box; ticked, it fills and a pen tick is drawn in.
### switch
A paper slide with a round butter-coloured knob; on, the track is inked and the knob stands to the right.
### tabs
Folder tabs along the top of the page; the chosen one is inked over, its lettering in the page's colour.
### figure
An index card with a red rule, held by tape: label, number, note, and a crayon stroke as long as its share.
### card
A sheet with a soft double shadow, at the corner tokens.
### chart
Crayon columns on squared paper: one series scribbled in the accent, the other hatched the other way and outlined.
### table
A page of a lined pad: faint rules, a red margin after the tick boxes, rows that stay straight.
### status
A rubber stamp: typewriter capitals ruled twice in the status colour, a few degrees off true; what is done takes a tick for its dot.
### dialog
An air letter with a border of red and ink bars, slid in from the side.
### toast
A note under a strip of tape, pushed in at the lower right.
### empty state
A pen sketch of an empty envelope, a heading, a line, and a key, inside a dashed outline.
### footer
A torn strip of masking tape, written on.

## The object

A paper dart folded from an air letter: ruled inside, red and ink bars round its edge, every fold drawn with the pen, its shadow on the pad below and a dotted line behind it. It hangs in the air, turns after the pointer, and flies a loop when it is flicked. It is a button, so a keyboard can flick it too.

To swap the shape, tell your agent: "Replace the body of shape() with (your shape): a list of flat or solid parts, each with a geometry that has uv coordinates and the face it takes (top, turned, or under), within about four units across. Keep finish() and mount()."

## Do's and Don'ts

- Do let every loose thing be picked up, and give the same move to the keyboard.
- Do give each piece an edge that says how it was made: torn, toothed, notched, or forked.
- Do write on paper with the pen colour, whatever the base tone.
- Don't turn a field, a row, or a table; only loose things and decoration lie askew.
- Don't set more than a few lines in a handwriting face.
- Don't use hard black shadows, heavy frames, or a grid of tilted boxes.

## Checks

- [ ] Can each loose thing be dragged, and does tape hold it where it is put down?
- [ ] Can it be lifted, moved, and stuck down with the keyboard alone?
- [ ] On a touch screen, does the page still scroll when a finger starts on a piece away from its pin?
- [ ] Does the postcard turn over, with the hidden side not focusable?
- [ ] Does a sticker leave its outline on the sheet and appear on the envelope, and come off again?
- [ ] Is paper written on in pen colour, and readable on every base tone?
- [ ] Is there no sideways scroll, even after a piece is dragged to the edge?
- [ ] Under reduced motion, does nothing move but what a hand moves?
