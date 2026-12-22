## Overview

A quiet house: wood, fired clay, paper, and stone, with the light of one window lying across it. Japanese restraint and Scandinavian warmth. The quiet is made, not left over: each area is a material with its own tone, things rest on it with a soft near shadow, and what moves does so slowly and then stops. Not a blank minimal page: there is grain, weight, and light. Not a spa brochure either: no leaves, no brush calligraphy as ornament, no beige gradient from edge to edge.

## Colors

- `ground` shows only in the narrow gaps between areas. `surface` is paper, the calm field of most areas. `sunken` is a deeper paper for the quiet parts.
- `--japandi-wood` for boards, the rail, the closing area; `--japandi-clay` for warmth and small things; `--japandi-stone` for stone; each is often mixed with `surface`, so that text stays easy to read on it.
- `--japandi-shadow` is the shadow of the window and of the things of the house, `--japandi-light` the light that falls on a board.
- `--japandi-flame` and `--japandi-ember` are a lit paper lantern: warmest at the flame, deeper where the paper turns away.
- `ink` for text and for every chosen state. A muted palette cannot tell a state by hue, so a chosen key, tab, row, or box is inked dark.
- `accent` is a muted earth red, used twice on a screen at most: the main action and the seal.
- Areas are told apart by tone and space. There is no rule, divider, or table line anywhere.

## Typography

One calm sans for everything, at light weight and large size, with open leading. A second face, `--japandi-font-accent`, a soft serif, is rare: the seal, the hours of the day, the names of the panels, the initials. Headlines are sentences with a full stop. No capitals set wide, no bold headlines.

## Layout

A floor laid with mats: rectangles of different size and material that meet with a gap of `space-xs`, each with `radius-large` and generous padding. Sections stand far apart, `space-section`. `layout-side` is the width of the application's rail.

### The landing page

A guesthouse of three rooms, or your house, shop, or product. No header bar: the page begins with the mats.

1. **First screen, four mats.** A tall paper mat with the seal and name at its head and, at its foot, the headline, a lead, and one key. A tall wooden mat with the object standing on a clay shelf. A narrow clay mat with one sentence in the accent face. Under it a small mat with three links to the parts below. Below 1200 the first two stand side by side and the others under them; on a phone they stack.
2. **A day, hour by hour.** Four mats laid as tatami are: a long one and a short one, then a short one and a long one. Each has an hour in the accent face, a heading, two sentences, and one thing of the house, drawn: a bowl of broth with its sticks, a paper window slid half open on a raked garden, a cedar tub, a lit paper lantern. Morning is paper, noon is wood, evening is clay, night is dark.
3. **Three rooms.** The chosen room takes the large mat at the left, the other two stand one above the other beside it. Each has its plan drawn from above (bed, pillow, low table, window), its name, a sentence, its size and price, and a key to choose it.
4. **The nights.** One wide paper mat: the question, a key to lift a stone and a key to set one, the count and the price; a pile of stones as tall as the count; a select for the day of arrival and the main key, with the answer under it.
5. **Closing.** A low wooden mat with the name's meaning in large light type and a link back up.

### The application screen

Laptop (900 up): a wooden rail at the left holds two stones and the name, the places as quiet keys each with a small pebble, and the user at its foot. To its right, on the ground: a header with the title, the date, a search field, and the main key; four figures, each a mat of its own tone; the chart on a paper screen; the table on paper; a footer. The window's light lies over all of it.

Below 900 the rail lies across the top. Below 600 each table row becomes a small card of its own.

## Elevation & Depth

Things rest; they do not float. Keys sit a hair above their mat (`shadow-control`), plans and stones a little more (`shadow-raised`), fields are cut in with a ledge under them. Only the dialog and toast are lifted (`shadow-floating`). The other depth is light: the shadow of a window frame and its bars over the whole page, faint, leaning one way in the morning and the other in the evening.

## Shapes

Softly rounded rectangles for places, pebbles (wide ellipses) for marks and dots. The things of the house and the stones of the nights are SVG, seen a little from above, each of a material (grain in wood, flecks in clay, ribs in paper), with a thickness at its rim and a soft shadow where it touches. One light falls on all of them, from the left in the morning and from the right at night. Corners follow the corner tokens: soft, pebble-round, or square as joinery. Nothing has an outline but a field to be ticked.

## Motion

Slow fades that settle, and nothing that loops.

- **The light drifts.** As the page is read, `--day` runs from 0 at the top to 1 at the end; the window's shadow crosses the page and the shadows of the drawn things turn with it.
- **Mats arrive** once as they come into view: a fade and a short rise over `duration-scene`, one after another.
- **A press leaves a ring**, one, spreading from the finger and fading, as on water.
- **Rooms change places** by sliding to them over `duration-move`.
- **A stone is set** from just above and finds its place.
- **The dialog** slides in from the side like a paper screen.
- **Reduced motion:** the light stands where it is, nothing arrives, ripples, or slides.

## Voice

Few words, concrete, unhurried. Say what happens and when: "Breakfast is set by the east window at seven." Sentences, not slogans. No exclamation marks, no "experience", no "curated", no "escape".

## Components

### navigation
A wooden rail of quiet keys, each with a pebble. The current one lies on a slip of paper and its pebble is larger and inked. The change is seen without colour.

### button
A flat piece of paper with rounded corners and a hair of shadow. The main one is `accent` with `on-accent`. A chosen one is inked. A press leaves a ring.

### link
`ink`, underlined thinly and well below the letters.

### input
Paper with rounded top corners and an `edge` ledge under it, its label small above. In error the ledge turns `danger` and a line says what to do.

### select
The same field.

### checkbox
A small rounded square with an `edge` rim; ticked it fills with `ink` and shows a `ground` tick.

### switch
A groove with a stone in it. Off, the stone is small and grey at the left; on, the groove is inked and the stone is pale at the right.

### tabs
A shallow trough of `sunken`; the chosen tab is inked.

### figure
A mat of its own tone with a ring brushed round as far as the figure's share, its name, its value large and light, and a note.

### card
A `surface` mat with `radius-large`, no border.

### chart
Two strokes of a brush on paper, a heavy one in `ink` and a lighter one in `series-2`, with the scale at the left. A legend shows both strokes.

### table
No rules. Every other row lies a shade deeper; a chosen row takes wood and an inked edge at its start; the sorted head is inked with a triangle. `data-label` on a cell holds its column's name.

### status
A pill in the soft colour of its role with a small pebble and the word. `data-status` names the stage: `new`, `active`, `ready`, `done`.

### dialog
A sheet of paper that slides in from the side over `scrim`.

### toast
An inked slip at the lower right.

### empty state
An empty clay bowl, a heading, a line, a key.

### footer
A low mat of deeper paper with a line of text and links.

## The object

Four river stones stacked, matte and speckled, each its own shade, the third of clay. The light comes from a window at one side; as the page is read it crosses over, and their shadow goes with it. A touch sets the top stone rocking until it rests. It is a button, so a keyboard can touch it too.

To swap the shape, tell your agent: "Replace the body of shape() with (your shape): four BufferGeometry, from the bottom up, each centred, the lowest about two and a third units across. Keep finish() and mount()."

## Do's and Don'ts

- Do tell places apart by tone and space.
- Do give every chosen state a dark mark.
- Do let one light fall on the whole page, and move it only with the reader.
- Do keep the accent for the main action and the seal.
- Don't draw a rule, a divider, or a table line.
- Don't loop anything: no drifting petals, no breathing shapes.
- Don't use photographs as a shortcut to warmth; use material, light, and shape.

## Checks

- [ ] Is every area told apart by its tone, with no rule or divider anywhere?
- [ ] Does the window's light cross the page as it is scrolled, and stand still when the page does?
- [ ] Does each mat arrive once, and nothing move again on its own?
- [ ] Does a pressed key leave one ring?
- [ ] Does the chosen room take the large place, the others sliding aside?
- [ ] Is there one stone for every night, and does the price follow the room?
- [ ] Do the stones rock when touched and come to rest?
- [ ] Is every chosen state (menu, tab, row, box, switch) inked dark, not only tinted?
- [ ] Are the two series of the chart strokes of different weight?
- [ ] Under reduced motion, is everything in its place at once?
- [ ] On a phone, do the mats stack and each table row read as a card?
