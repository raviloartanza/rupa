## Overview

A small planet you turn with a finger, a place on it for each thing you can do. Thick moulded toys, each with an ink line, under one sky from day to night.

## Colors

`toy-world-*` paint the world: a palette is another world and weather. Few flat colours at once.

## Typography

A chunky round face for few large words on the sky; a soft geometric sans for the rest.

## Layout

**The first screen** is window-high sky and a planet about that large, with a horizon. Wide: its middle right of centre and low; on the free sky at the left a headline, two lines, the main action, two round turning keys. Phone: words above, the planet below, keys at the thumb. Only signs lie on the world, each clear above its roof; behind the horizon, at the rim with an arrow.

**Further steps** move the camera round the planet or close to a place, large words on the sky beside it (above, on a phone). A card holds something to do, never plain text.

**The planet is the menu:** a project's three to six main things are places on it, each known by its silhouette (tall, round, long), with a sign, a task of a few presses, and a flag that stays. No map or list; signs are buttons in order, and the planet turns to the one in focus.

**An application screen** has no planet: the `.bar`, then the screen on `ground`. List beside form: two columns, one on a phone. Table: search, segments, and select above. Dashboard: an even grid of cards, then the table. An empty part takes the small island.

## Elevation & Depth

Depth is a side you see: a step of ink under each face (`--shadow-*`), light along its top. A press puts the face onto it.

## Shapes

Thick ink lines, pill keys and tags, generous corners, no hairlines. Drawings are the toys seen flat.

## Motion

Springs with weight: squash, hop, settle, one soft overshoot at most, never fast. An answer starts at once. Nothing blinks: what appears grows from where it came, and every movement turns back midway. Reduced motion: all instant.

The planet follows the hand, rolls on, and slows; trains, boats, and clouds come round in eight seconds.

## Voice

Friendly, plain, short. A wrong step is funny, never an error.

## Components

### Button

A moulded key on its side; the main one is painted.

### Link

Words on a strip of tape that rises over them.

### Segmented control

Keys in a tray; a block hops to the chosen one.

### Dropdown menu

A tray of pieces, a stud on each.

### Input

A slot that lifts when written in.

### Textarea

The same slot, deeper.

### Search

A round slot, a tipping loupe, a bead running while it looks. Give it a placeholder: the clearing key hides on `:placeholder-shown`.

### Select

A slot with a tray under it.

### Checkbox

A hole a gold peg drops into.

### Radio

A hole a glass marble drops into.

### Switch

A flap whose sun turns to a moon; elsewhere draw its two sides.

### Slider

A wooden rail with a wheel on it.

### Navigation

Signposts, the current one lifted. The first screen has only the bar.

### Tabs

The hopping block over the chapters, the page popping up below.

### Accordion

Drawers with a gold knob that turns.

### Card

A tray with a thick side; a pennant on the chosen.

### List

Rows with a coloured stud each.

### Table

A score board; its headings are keys that sort.

### Badge

A stamped tag with a stud.

### Avatar

A peg figure: round head, a coat with two letters.

### Tooltip

A speech bubble.

### Dialog

A box that hops up over the dimmed world.

### Message

A note a small figure holds up, its coat the news's colour.

### Progress and loading

The train on its track; with no figure, round a loop.

### Empty state

A small island with a bare pole, what is missing, one action.

## Do's and Don'ts

- Do keep one ink line and flat paint on every part, planet to checkbox.
- Don't use gradients or glass for depth, thin grey lines, or small text on the world.
- Don't let it read as clip art: exact spacing, few colours, real thickness.

## Checks

- [ ] Does a finger or mouse turn a large planet with a horizon, with weight?
- [ ] Is each place reached by a button sign, finished in a few presses, keeping its flag?
- [ ] Do signs and words clear each other and the buildings, at every width and hour?
- [ ] Does night light windows and lamps, words still readable?
- [ ] Does every part have the ink line and a side, going down onto it when pressed?

## The scene

Needs `three` 0.188 or later.

**Controls:** the stage's `data-turn`, `data-hour`, `data-face`, `data-close`, `data-flags`, and a `data-<place>` per activity carry the page to the scene, which writes each sign's screen place back.

**The world:** `mount` takes `container.world`, or `pattern`, two small places that show how. Write the project's own as a module `world(kit)`, set it as `container.world`, put `data-world` on the scene's element, and send a `"world"` event. Compose every place, and all round it, from the kit: each known by its silhouette and a few large things, then small ones for a close look, with villages, woods, paths, and water between, so no side is bare. An activity is DOM controls in the place's card that write `data-<place>`; the place's `act` moves the world at once.
