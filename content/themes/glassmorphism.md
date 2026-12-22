## Overview

Thick glass floating in deep water, among animals that make their own light. Calm, deep, and alive: a night aquarium, not pale cards. Glass is worth having only over something worth seeing, and never lies on glass.

## Colors

- The page is water, `--glassmorphism-water-top` at the surface closing to `--glassmorphism-water-deep` going down.
- Four lights belong to the animals, `--glassmorphism-glow-a` to `-d`, the only other colours of the scene. A pane borrows the one passing under it.
- The glass is `--glassmorphism-fill`; `--glassmorphism-dim` darkens or lifts what it frosts, so words keep their contrast over the brightest animal.
- `--glassmorphism-light` is the bright edge a thick pane catches.
- `accent` is the one solid colour: the main key and the gauge's bead. Chosen keys invert to ink with ground-coloured words.
- `surface` is glass gone opaque, for long columns of figures and for less transparency.

## Typography

One geometric face at medium weight; headings large and tight. Words on open water lie in a soft pool of the ground colour, so a passing lamp cannot drown them; words on glass need none.

## Layout

### The landing page

A dive: one `--layout-width` column over fixed water, animals rising past. A capsule of glass rides at the head. A glass tube down the right edge is a depth gauge: four marks to jump to, a bead that sinks with the page, and metres; below 1200, a thin line with its bead.

1. **The surface.** Left, the headline on open water, a sentence, and two keys. Right, the ring, with a small pane of tonight's hours across its foot.
2. **The lens.** A wide tank in a glass frame, a disc of thick glass dragged through it, keys that call the lens to each animal, and a line saying what it is over.
3. **Three halls.** Three large panes stepped across the water, left, right, left, each with its depth, name, and a sentence.
4. **Tonight.** One wide pane: heading left, timed list right, each time with a key that remembers it.
5. **The tickets.** One narrow pane: which night, how many, the total, and the key.
6. **The floor.** Two lines on open water and a way back up.

Below 900 the hero stacks and the halls take the whole width. On a phone panes frost less, keys take a line each, and fewer animals swim.

### The application screen

The same water, still, five animals in it. A glass rail at the left, set in from the edges, holds a small jellyfish beside the name, the places, bubbles, and the user. A glass bar holds title, date, search, and main key. Under it, four figures as small panes, the chart on one pane, and the table on a solid sheet: long rows are never read through glass.

Below 1100 figures stand two by two; below 1024 the rail lies across the top. On a phone each row is a block with its column names, and figure panes turn solid.

## Elevation & Depth

Depth is thickness, not a soft grey shadow. A pane has a lit upper edge, a rim `--glassmorphism-thick` wide, bright at one corner and tinted at the other, its tint glowing along its foot, and one deep shadow far below. It frosts by `--glassmorphism-blur`.

## Shapes

Capsules, discs, and round slabs. Animals are line bells, ovals, and fish, faintly filled and haloed. Corners follow the tokens.

## Motion

Glass flexes and materialises; it never fades.

- **Drift.** The landing page's animals bob and pulse at their own paces.
- **The dive.** Scrolling darkens the water, sinks the bead, counts the metres, and carries the animals up past the panes.
- **Tint.** Each pane slowly takes the colour of the animal passing beneath.
- **Materialise.** A pane below the window is clear and a little small; reached, it frosts over and settles with a small overshoot.
- **Touch.** A pane is lit where pointed at. Keys squash sideways when pressed and spring back.
- **Sea sparkle.** Open water flashes small lights where stirred.
- **The lens** glides to the animal called, and follows a drag at once.
- **The application** grows its bars once.
- **A slow device** (under 45 frames a second for two seconds, scrolling or swimming) gets lighter water for the visit, never going back: animals rest, panes fill in instead of frosting, shadows shrink, the water stops darkening, and the ring holds still until pressed or dragged.
- **Reduced motion:** every pane there from the start, animals still, no flashes.

## Voice

Quiet and exact, like a keeper after closing: short sentences, real depths and times. Wonder comes from the thing, not adjectives.

## Components

### navigation
On the page, a glass capsule with name and places. In the application, the glass rail: the current place in solid ink with a filled mark.
### button
A lens of glass with a drawn edge. The main action is solid accent, lit inside its top and glowing below. Pointed at, the glass turns solid; pressed, it squashes and springs back.
### link
Underlined in the accent, set a little below the words.
### input
A sunken, solid field with a drawn edge, its label bold above it.
### select
As an input.
### checkbox
A rounded square; ticked, filled with the accent ink inside a margin of surface.
### switch
A sunken track with a glass bead; on, it fills with the accent ink and the bead slides over, stretching when pressed.
### tabs
Words in a solid capsule; the chosen one is solid ink.
### figure
A small pane lit in one corner by its creature colour: label, large numeral, note, and a level in a tube for its share.
### card
As a figure: a pane with the rim of its thickness.
### chart
A pane of glass; the two series are round-topped tubes of light side by side, each with a bright stripe down it.
### table
Solid, never glass: ruled head, hairline rows, numbers ranged right, sorted head in solid ink.
### status
A capsule with its word and a mark: dot, half dot, leaf, or tick.
### dialog
A sheet of glass nearly solid, so a form reads well, surfacing from small to full size over a dimmed desk.
### toast
A nearly solid capsule surfacing at the window's foot.
### empty state
A lone comb jelly adrift on a pane, a heading, a sentence, and a key.
### footer
A solid strip: a line of text and the links.

## The object

A thick glass ring with four animals swimming behind it: bells with trailing arms and halos in the four lights. The ring bends them as they pass, splits their colours at its rim, and catches two lamps. It leans toward the mouse, a drag spins it, a press flexes it like gel. It is a button, for a keyboard.

To swap the shape, tell your agent: "Replace the body of shape() with (your shape): body, the glass solid, within about one and a half units of the middle, and bell, arms, and halo for the animals behind it; finish() bends the animals through body from its normals. Keep finish() and mount()."

## Do's and Don'ts

- Do use glass for what floats.
- Don't lay glass on glass, and don't put a table or long text on it.
- Don't use pale cards on violet.
- Don't leave anyone who asks for less transparency or less motion with less to read.

## Checks

- [ ] Is something vivid moving behind the glass?
- [ ] Does each pane frost what is behind it and show a bright upper edge and a thick rim?
- [ ] Does a pane take its tint from whatever passes beneath it?
- [ ] Do words keep contrast over the brightest animal?
- [ ] Is no pane laid on another, and is the table solid?
- [ ] Do the depth gauge and the darkening of the water follow the scroll?
- [ ] Below 45 frames a second, does lighter water come once and stay?
- [ ] With less transparency asked, is every pane solid?
- [ ] Under reduced motion, is everything there at once and still?
