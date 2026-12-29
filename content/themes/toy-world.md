## Overview

A small planet you turn with a finger, a place on it for each thing you can do.

## Colors

`toy-world-*` paint the world: a palette is another world and weather.

## Typography

A chunky round face for few large words on the sky; a soft geometric sans for the rest.

## Layout

**The first screen** is window-high sky and a planet about that large, with a horizon. Wide: its middle right of centre and low; on the free sky at the left a headline and a lead of two or three short lines each, the main action, two round turning keys. Phone: words above, the planet below, the turning keys in its lower corners. Only signs lie on the world, each clear above its roof (behind the horizon, at the rim with an arrow; where it would cover words, it fades). Without a scene they stand in a row under the words. A headline line holds about nine letters: keep the words short.

**Further steps** move the camera round the planet or to a place, large words on the sky beside it (above, on a phone). A card holds something to do, never plain text. Asked for no story, leave them out.

**The bar stays:** its pieces float with no ground; scrolled, they draw closer and smaller, and words melt before them.

**The planet is the menu:** a project's three to six main things are places on it, each known by its silhouette (tall, round, long), with a sign, a task, and a flag. The task is what the owner already does there and no other (where there is nothing, keys in its card that move something in the world); the flag stays while the project's own data says it is done, and the script stores nothing. No map or list; signs are buttons in order, and the planet turns to the one in focus.

**An application screen** follows from the first screen with the planet put away: the `.bar`, the `ground`, a heading in the display face at title size, then `.card`s, each holding one thing. Wide: a list or table beside a form, about seven columns to five; one column on a phone, the form after the list. A table has above it, in one row, those of search, segments, and select that the project searches or filters by; a column's head shares its edge with what stands under it, figures to the right; on a phone it keeps the name and the state, the rest in a line under the name. Dense, never crowded: one main action, at its card's foot, stuck to the window's foot while a long form scrolls; a message says what was done and offers undo. Several figures: an even grid of cards, then the table. An empty part takes the small island.

## Elevation & Depth

Depth is a side you see: a step of ink under each face (`--shadow-*`), light along its top. A press puts the face onto it.

## Shapes

Thick ink lines, pill keys and tags, generous corners, no hairlines. Drawings are the toys seen flat.

## Motion

Springs with weight: squash, hop, settle, one soft overshoot at most, never fast. An answer starts at once. Nothing blinks: what appears grows from where it came, and what can be undone turns back midway. A screen gives way to another inside `move(() => ...)`: the bar stays, what leaves fades where it stood, what arrives grows in, and the planet never starts anew. Reduced motion: all instant.

The planet follows the hand, rolls on, and slows; trains, boats, and clouds come round in eight seconds. It opens once: the planet rolls up, then its signs grow.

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

A tray of pieces, a stud on each. The bar's: `.bar-end > details.menu > summary.button + .menu-list > a.menu-item`.

### Input

A slot that lifts when written in. A wrong entry takes `aria-invalid`, and under it `span.error`: a worried face and what to enter.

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

A flap whose sun turns to a moon; `.plain` for what is not day and night.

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

Rows with a coloured stud each. An action stands beside its entry: `.list > .row > a.entry + button.button`.

### Table

A score board; its headings are keys that sort. It stands in a named `.table-wrap[role=region][tabindex=0]`, which scrolls a wide one.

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

- [ ] Does the planet roll up, then its signs grow, and a finger or mouse turn it with weight?
- [ ] Is each place reached by a button sign, its task done there, and its flag kept?
- [ ] Do signs and words clear each other and the buildings, at every width and hour?
- [ ] Does night light windows and lamps, words still readable?
- [ ] Does each key, card, and slot have the ink line, and a key go down onto its side when pressed? Links, sort keys, unchosen segments and tabs, and avatars aside.

## The scene

Needs `three` 0.188 or later.

**Controls:** the stage's `data-` attributes (see the module's head) drive the scene, which writes each sign's place back. A sign: `nav.signs > button.sign[data-pin=name][data-open-place=name] > svg.pennant`. A place's card: `.card.place[data-place=name][hidden]` with `.button.button-round.place-close[data-close]`, an `h2[tabindex=-1]`, its task, and `[data-plant=name]`. The bar: `header.bar > a.brand` (`svg.spinner`, the name), then `.bar-end`: the progress `.track` and `label.night > span.sr + input.switch[data-night]`.

**The world:** `mount` takes `container.world`, or `pattern`, a small example. Write the project's as a module `world(kit)` with the kit, light, and camera kept; set `container.world`, mark the scene's element `data-world`, send a `"world"` event. Build every place, and all round it, from the kit: a silhouette and a few large things, then small ones; villages, woods, paths, and water between, so no side is bare. Places are seen from above: lean what stands flat and upright back (`r: [-0.7, 0, 0]`), give a place one tall thing, in its middle and 3 units at most (its sign stands above it, under the bar; more leans over the neighbour at the rim), the rest under 1.5, set places 30 to 55 degrees apart. An activity is DOM controls in the place's card that write `data-<place>`; its `act` moves the world at once. `STATIONS` takes a row for each screen of the story.
