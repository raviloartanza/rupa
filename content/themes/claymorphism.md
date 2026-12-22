## Overview

Inflated clay: thick soft pieces lit from the top left on wide shadows, a pastel ground, one strong accent, dark ink. Whatever can be pressed gives. Not neumorphism, glass, or flat design over a blur.

## Colors

- `ground` under the page, `surface` for pieces, `sunken` for hollows. `ink` for text, `ink-soft` for support.
- `accent` with `on-accent`: the one main action, the current link, levels that fill. `accent-text`: accent as text or filled control, and the rim of whatever else says "chosen" or "this much". `accent-soft`: tinted slab.
- Status colours have `-soft` fills and always sit beside a word.
- Big blocks take one soft fill each, like a set of toys.
- Chart series: `accent-text`, `series-2`. `highlight`, `shade`, `shadow` only build the clay.

## Typography

Headings, names, and key numbers in the display face, all else in the body face. Headlines large, tight, ragged right. Tabular figures, no all-capitals.

## Layout

Loose and chunky: wide air (`space-section`), pieces staggered or tipped, never a grid of identical boxes. The landing's navigation, sections, and footer are at most `layout-width` wide and centred; the application screen has no such cap and fills the window.

### The landing page

1. A floating navigation pill that stays on top (on a phone it scrolls away). Its button is plain, as is the one on the slab of beads, so no screen ever shows two accent actions.
2. Split hero (1.05 to 1) a screen tall: headline, lead, two buttons; the object's stage on an `info-soft` blob with two speech bubbles. Below 1024 one column, stage under, at most 32rem.
3. Three cards with a hollow jar each, the middle dropped, the outer tipped 2.5 degrees. Phone: stacked, level, jar left.
4. A running total with a meter beside pressable chips in two staggered columns. A chip is a toggle (`aria-pressed`): pressed, its value joins the total and the meter widens.
5. A huge `caution-soft` slab: twenty beads filling toward a goal, and a button that adds to it, filling more beads until it is reached and the button is disabled. Phone: two rows of ten.
6. An `accent-soft` slab, two great clay balls over its corners (smaller on a phone, clear of the words), a display headline, one button. A quiet footer.

Keep the split hero; give every further section its own shape.

### The application screen

Laptop (1024 up): a `layout-side` rail; header with search and primary button; four figures two by two beside the chart (1 to 1.1), the table across both. Two great mounds of `sunken` behind.

Tablet: the rail becomes a top bar, one column.

Phone (below 768): the links become a bottom dock, column names a swipeable row of sort pills, each table row a card.

## Elevation & Depth

Two inner shadows (`highlight`, `shade`) and a tinted outer one: `shadow-control` for what a finger holds, `shadow-raised` for panels, `shadow-floating` for overlays, `shadow-sunken` for hollows, `shadow-pressed` when held.

## Shapes

No sharp corner: `radius-control` for fields, `radius-card` for cards, `radius-large` for slabs, `radius-pill` for buttons and tabs. A `border-width` edge only on fields, checkboxes, switches, and between rows.

## Motion

Movement answers the person or happens once.

- **Press** (buttons, menu links, tabs, chips, sorts): wider by `claymorphism-squash`, lower by 1.6 times it (`duration-press`), `shadow-pressed`, a dent under the finger.
- **Kept dent**, the signature: on release it springs back (`duration-quick`, `ease-spring`) while the dent heals over `duration-hold`.
- **Hover** (mouse): buttons and chips rise `claymorphism-lift` and grow 1.02 (`duration-quick`, `ease-spring`); underlines thicken.
- **Landing**: pieces drop 2.5rem stretched and settle once (`duration-scene`, `ease-spring`), the hero on load, others a fifth into view, neighbours `duration-press` apart.
- **Levels**: jar fills pour up (`duration-scene`), the meter widens (`duration-move`, `ease-spring`), beads pop in turn, a sixth of `duration-press` apart, once their row is in view.
- **Controls**: changed totals squash their box, ticks pop, knobs slide (`duration-quick`), bars grow (`duration-scene`), dialog and toast drop in (`duration-move`), bubbles bob twice.
- **Reduced motion**: nothing travels or scales over time; states change at once, the dent still shows, the object is still.

## Voice

Warm, plain, short: press, fill, pour, keep. Buttons say what happens. No exclamation marks, baby talk, or jargon.

## Components

### navigation
Clay rail; the current link a filled `accent` piece with an `accent-text` rim.

### button
Pill: plain, `accent`, or quiet; rises, dents, ringed on focus, hollow when disabled.

### link
`accent-text` with a low underline that thickens.

### input
Hollow with an `edge` border; `danger` and a sentence in error.

### select
The input's hollow with a chevron.

### checkbox
Squircle hollow; checked, filled with a popping tick; partly checked, a bar.

### switch
Trough and clay knob; on, it fills.

### tabs
Trough with the chosen tab raised in it and rimmed in `accent-text`; arrow keys move.

### figure
A tinted clay block each: label, large number, note.

### card
Raised `surface` slab, `space-lg` inside.

### chart
Two clay capsules a week, quiet axis, beaded legend.

### table
Flat rows in one hollow tray, numbers right, chosen rows `accent-soft`. `data-label` on a cell holds its column's name, which a phone prints over the value.

### status
Small raised pill in a soft fill, a bead of the full colour, and the word. `data-status` names the stage: `new`, `active`, `ready`, `done`.

### dialog
Great floating slab over `scrim`, dropping in.

### toast
Floating pill, bottom right, announced politely.

### empty state
Hollow with three pebbles, a heading, a line, a button.

### footer
Small `ink-soft` text and links on the ground.

## The object

A matte clay cloud in the accent lifted toward white. It drops and settles, turns a little toward the pointer, and dents where pressed, swelling back after `duration-hold`.

To swap the shape, tell your agent: "Replace the body of shape() with (your shape): one indexed BufferGeometry with shared corners, about three units wide, with normals. Keep finish() and mount()."

## Do's and Don'ts

- Do give every raised piece both inner shadows, and every shadow room.
- Do keep one accent action in sight.
- Don't use sharp corners, grey shadows, or clay pills for table rows and long text.
- Don't use photographs: the object and CSS shapes are the imagery.

## Checks

- [ ] Do raised pieces show a light edge top left, a dark one bottom right, and a tinted shadow?
- [ ] Are all corners round?
- [ ] Does a pressed button squash, dent where pressed, and keep the dent a moment?
- [ ] Does the object dent where pressed and swell back?
- [ ] Are table rows flat in one hollow tray?
- [ ] On a phone, is the menu a bottom dock and each table row a card?
- [ ] Do chart bars have round ends and grow from the base?
- [ ] Is each landing section composed unlike the last?
- [ ] Do the chosen tab, the current link, and every filled level show an `accent-text` or full-colour rim?
- [ ] Does the application screen fill the window while the landing keeps to `layout-width`?
