## Overview

Thick glass floating in deep water, among animals that make their own light. Calm, deep, and alive: a night aquarium, not a dashboard of pale cards. The glass is only worth having because there is something behind it worth seeing, and glass never lies on glass.

## Colors

- The page is water, `--glassmorphism-water-top` at the surface closing to `--glassmorphism-water-deep` as the page goes down.
- Four lights belong to the animals, `--glassmorphism-glow-a` to `-d`. They are the only other colours of the scene, and a pane borrows the one passing under it.
- The glass is `--glassmorphism-fill`; `--glassmorphism-dim` darkens or lifts what it frosts, so that words keep their contrast over the brightest animal.
- `--glassmorphism-light` is the bright edge a thick pane catches.
- `accent` is the one solid colour: the main key, and the bead of the gauge. Keys that are chosen invert to ink with ground-coloured words.
- `surface` is solid glass gone opaque, for long columns of figures and for people who ask for less transparency.

## Typography

One geometric face at a medium weight, so that it holds against a moving ground; headings are large and tight. Words on open water lie in a soft pool of the ground colour, so that a passing lamp cannot drown them; words on glass need none.

## Layout

### The landing page

A dive, one column `--layout-width` wide over fixed water, animals at different heights rising past. A capsule of glass rides at the head. A tube of glass down the right edge is a depth gauge: four marks to jump to, a bead that sinks with the page, and a readout in metres; below 1200, a thin line with its bead.

1. **The surface.** Left, the headline on open water, a sentence, and two keys. Right, the ring, with a small pane of tonight's hours across its foot.
2. **The lens.** A wide tank in a glass frame, a disc of thick glass dragged through it, keys that call the lens to each animal, and a line saying what it is over.
3. **Three halls.** Three large panes at three depths, stepped across the water, left, right, and left again, each with its depth, its name, and a sentence.
4. **Tonight.** One wide pane: a heading at its left, the times in a list at its right, each with a key that remembers it.
5. **The tickets.** One narrow pane: which night, how many, the total, and the key.
6. **The floor.** Two lines on open water and a way back to the surface.

Below 900 the hero stacks and the halls take the whole width. On a phone each pane frosts less, the two keys take a line each, and fewer animals swim.

### The application screen

The same water, still, with five animals in it. A rail of glass at the left, set in from the edges, holds a small jellyfish beside the name, the places, bubbles, and the user. A bar of glass holds the title, date, search, and main key. Under it, four figures as small panes, the chart on one pane, and the table on a solid sheet, because long rows are never read through glass.

Below 1100 the figures stand two by two; below 1024 the rail lies across the top. On a phone each row becomes a block with its column names, and the figure panes turn solid to spare the graphics.

## Elevation & Depth

Depth is real thickness, not a soft grey shadow. A pane has a lit upper edge, a rim `--glassmorphism-thick` wide, bright at one corner and tinted at the other, its tint glowing along its foot, and one deep shadow far below. It frosts by `--glassmorphism-blur`.

## Shapes

Capsules, discs, and round-cornered slabs, as glass is ground. The animals are bells, ovals, and fish in one line each, with a faint fill and a halo. Corners follow the corner tokens.

## Motion

Glass flexes and materialises; it never fades.

- **Drift.** The animals of the landing page bob and pulse at their own paces.
- **The dive.** Scrolling darkens the water, sinks the bead, counts the metres, and carries the animals up past the panes.
- **Tint.** Each pane takes the colour of the animal beneath it, slowly, as it passes.
- **Materialise.** A pane below the window is clear and a little small; reached, it frosts over and settles with a small overshoot.
- **Touch.** A pane is lit from where the pointer or finger is. Keys squash sideways when pressed and spring back.
- **Sea sparkle.** Open water flashes with a few small lights where it is stirred or tapped.
- **The lens** glides to the animal it is called to, and follows a drag at once.
- **The application** grows its bars up once, the second series a moment later.
- **Reduced motion:** every pane is there from the start, the animals hang still, and nothing flashes.

## Voice

Quiet and exact, like a keeper showing you round after closing: short sentences, real depths and times, plain facts about the animals. Wonder comes from the thing described, not from adjectives.

## Components

### navigation
On the page, a capsule of glass with the name and the places. In the application, the glass rail: the current place is solid ink with ground-coloured words and a filled mark.
### button
A lens of glass with a drawn edge. The main action is solid accent with a light inside its top and a glow under it. Pointed at, the glass turns solid; pressed, it squashes and springs back.
### link
Underlined in the accent, set a little below the words.
### input
A sunken, solid field with a drawn edge, its label bold above it.
### select
As an input.
### checkbox
A rounded square; ticked, filled with the accent ink inside a margin of surface.
### switch
A sunken track with a bead of glass; on, the track fills with the accent ink and the bead slides over, stretching as it is pressed.
### tabs
Words in a solid capsule; the chosen one is solid ink.
### figure
A small pane lit in one corner by its creature colour: label, a large numeral, a note, and a level in a tube for its share.
### card
As a figure: a pane of glass with the rim of its thickness.
### chart
A pane of glass; the two series are round-topped tubes of light side by side, each with a bright stripe down it.
### table
Solid, never glass: a ruled head, hairlines between rows, numbers ranged right. The sorted column's head is solid ink.
### status
A capsule with its word and a mark: a dot, a half dot, a leaf shape, a tick.
### dialog
A sheet of glass nearly solid, so that a form reads well, surfacing from small to full size over a dimmed desk.
### toast
A nearly solid capsule that surfaces at the foot of the window.
### empty state
A lone comb jelly adrift on a pane, a heading, a sentence, and a key.
### footer
A solid strip with one line of text and the links.

## The object

A ring of thick glass with four animals swimming behind it: bells with trailing arms and halos in the four lights. The ring bends them as they pass, splits their colours at its rim, and catches two lamps. It leans toward the mouse, a drag spins it, and a press flexes it like gel. It is a button, so a keyboard can work it.

To swap the shape, tell your agent: "Replace the body of shape() with (your shape): body, the glass solid, within about one and a half units of the middle, and bell, arms, and halo for the animals behind it; finish() bends the animals through body from its normals. Keep finish() and mount()."

## Do's and Don'ts

- Do put something worth seeing behind the glass, and let it move.
- Do give glass a thickness: a lit edge, a rim, a tint, and a shadow far below.
- Do use glass for what floats: navigation, keys, panes, dialogs.
- Don't lay glass on glass, and don't put a table or long text on it.
- Don't use pale cards on a violet gradient.
- Don't fade glass in: it clears and frosts, and it scales.
- Don't leave anyone who asks for less transparency or less motion with less to read.

## Checks

- [ ] Is there something vivid and moving behind the glass?
- [ ] Does each pane frost what is behind it and show a bright upper edge and a thick rim?
- [ ] Does a pane take its tint from whatever passes beneath it?
- [ ] Do words on glass and on water keep their contrast over the brightest animal?
- [ ] Is no pane laid on another, and is the table solid?
- [ ] Do panes materialise by frosting and scaling, not by fading?
- [ ] Do keys squash and spring back when pressed?
- [ ] Do the depth gauge and the darkening of the water follow the scroll?
- [ ] With less transparency asked for, is every pane solid and readable?
- [ ] Under reduced motion, is everything there at once and still?
