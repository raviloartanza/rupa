## Overview

Glass floats over a living liquid in the dark: it bends what lies behind it, runs together like water, and parts into the controls you ask of it. Colour is the liquid's alone; the glass is clear and what is read stands calm.

## Colors

`ground` is a deep blue-black, `ink` a near-white of it. The liquid has four colours of its own: `liquid-glass-deep` (the dark it moves in), `liquid-glass-flame` and `liquid-glass-bloom` (its warm light), `liquid-glass-cold` (a glint), so another palette is another liquid. Glass has no colour: it is `ink` mixed thin over `surface`. `accent` fills only the one leading button. A status colour stands on a bead beside its words, never alone.

## Typography

One clear sans, or a display face with a plain one. A large title set in the display face and sized by its own letters: write `--letters` (how many it has) on its holder `.titles`, and it takes the width, then a second line. Figures are tabular. No text is smaller than `--text-small`.

## Layout

**The first screen** holds one thing, a drop of glass with the project's first task in it: closed, one body with its title and state; touched, it parts into a round main action, a wide pane of controls, and a pane of what follows. On a wide screen they stand side by side; upright and on a phone they stand one under another; on a short upright phone (320 by 568) they draw together, and on a low lying one (667 by 375, 844 by 390) they stay side by side and smaller. The drop is never a card grid: one body, at most three parts. The bar floats over the top: the name in one pane, places in another.

**An application screen** has no drop. Its outline:

```
div.page
  div.sea[data-scene] > picture.still[data-still]
  header.bar > a.brand[data-glass] + nav.places[data-glass][data-marks] > i.mark + a.place[aria-current=page] + a.place
  main.screen
    h1
    div.row[data-basin=soft] > label.search[data-glass] + div.segments[data-glass][data-marks] + label.field > select.select
    div.table-wrap.sheet > table.table
```

A list beside a form: `.split` of a `.panel[data-glass]` inside `.basin[data-basin]` and a `.list.sheet`. A dashboard: the one figure that matters in a pane in a basin, then `.cards` of `.card.sheet`, each a `.figure` and its `.progress`. Controls that float over the liquid are glass; rows, figures, and words lie on `.sheet`.

## Elevation & Depth

Three layers: the ground, what lies calm on it, and glass floating over both. Depth is the rim: thin light on the upper edge, the liquid bent inside it, a soft shadow below. Glass grows denser the larger it is. No glass on glass: on a pane, controls are fills and light.

## Shapes

Drops and pills; corners concentric (a row inside a tray takes the tray's radius less its padding). A choice is marked by a drop of glass, not by a line or a colour.

## Motion

Thick and soft, like gel: an answer within 100 ms, a stretch, and rest without a bounce, on `--ease-out`; what travels takes `--duration-move`. The mark of a choice is a drop that flows to the new one, leading side first. What opens flows out of where it was asked for and leaves the same way; a tab's panels, stacked in one place, give way to each other. Sorted rows slide, an accordion grows under its row. A view gives way to another inside `move(() => ...)`, and the liquid never restarts. Under reduced motion nothing stretches or flows: each change is instant and the drop opens with a short fade.

**What a press does**, and what a project calls itself: `mount(root)` wires every control under `root` by its classes and `data-` hooks, and the drop; each piece is exported for a project that keeps its own state: `press`, `mark`, `choose`, `toggle`, `raise`, `lower`, `sort`, `dismiss`, `fill`, `judge`, `wire`, `parting`. A framework may own the state (`aria-pressed`, `aria-selected`, `aria-current`): the drop of choice follows whoever writes it.

The drop: what `mount` or `parting` gives back parts it with `open(true)` and lets it run together with `open(false)`; a press or Enter parts it, Escape or a press beside it lets it run together, as does a long rest; it can be pulled and thrown by pointer or finger, and pushed by the arrow keys. A finger that scrolls the page is left to scroll.

## Voice

Short and quiet, as of someone at your side. A sentence says what happens next.

## Components

### Button

A pill of glass that lights from where it is touched. The leading one and the destroying one hold their colour as a core inside the glass.

### Link

Words with a line under them; where you are, the line thickens into the liquid.

### Segmented control

One rail of glass, a drop on the chosen one. Five fit a phone with short words; longer words go to a `select`.

### Dropdown menu

A tray of glass out of its button, drawn by the styles since it floats over content. An entry may raise a dialog with `data-open`.

### Input

On a pane of glass or a sheet, a channel. What is wrong is said under it.

### Textarea

On the calm sheet, never glass: long words need a still ground.

### Search

A pill with a sign, its words and a button that empties it; a drop of light runs along its foot while it looks.

### Select

A pill that names the choice. Where a browser styles its list, it is glass that flows out; elsewhere the system's own.

### Checkbox

A bead of glass that the liquid rises into.

### Radio

Round beads; in a group, a drop behind the chosen row.

### Switch

A channel with a drop that draws itself out as it crosses.

### Slider

A vein of the liquid with a drop, which swells under the hand. With an `output` in `.dial`, its value.

### Navigation

A rail of places with a drop on where you are.

### Tabs

The drop runs to the tab; panels stacked in one place give way to each other.

### Accordion

Questions on a calm sheet, parted by lines of light; a bead runs down as one opens.

### Card

A sheet with its picture, rising toward the hand; the chosen one takes a lit rim (`aria-current`).

### List

Rows on a calm sheet, lit under the hand. A long name is cut with an ellipsis. An action stands beside its row: `li > button.row + button.step`.

### Table

Figures on a calm sheet; a wide one scrolls inside `.table-wrap`, never the page. A `.sort` button in a heading orders its column.

### Badge

A word on a small sheet with a bead of its kind.

### Avatar

A round sheet with the liquid settled in its foot; an empty bead for nobody. Two letters at most.

### Tooltip

A small bead of glass over what it names, drawn by the styles.

### Dialog

A large pane over the dimmed page. In one that destroys, the button that keeps takes the focus.

### Message

A capsule of glass with a bead of its kind; `data-dismiss` sends it away.

### Progress and loading

A vein of the liquid; with no figure, a swell runs along it.

### Empty state

The whole drop at rest, one sentence, one button.

## Do's and Don'ts

- Do keep glass for what floats and is pressed; content lies on calm surfaces.
- Don't lay glass on glass, and don't let the shader draw a pane over page content.
- Don't give glass a colour of its own, a heavy border, or a bounce.
- Don't set words straight on the moving liquid without a pane under them, or check their contrast against the brightest part of it.

## Checks

- [ ] Does the first screen's drop part into its parts and run together again, by press, keyboard, and pull, without a blink?
- [ ] Is the liquid seen only through glass and in its openings, and does it change with the value the project ties to it?
- [ ] Is every word on glass at 4.5:1 while the liquid moves, in every palette?
- [ ] Does the mark of a choice flow to the new one, and does every menu and dialog leave the way it came?
- [ ] Without WebGL, is every pane still dense, lit glass with all words readable?

## The scene

One shader on one canvas of its own, WebGL 2, no library. It draws the liquid in a low resolution and, at the screen's own, bends it through every pane the page tells it of. The DOM holds all words and controls.

**Telling it of a pane:** `data-glass=""` on the element; panes with the same name (`data-glass="drop"`) run together, `data-melt` (px) says how readily. A pane has nothing of the page under it, only the liquid: what floats over content (menu, tooltip, dialog over a page, a bar over a list) keeps the styles' glass. At most eight are drawn (six on a narrow screen), the nearest the middle of the window first; the rest keep the styles' glass, so nothing is ever without it. `--glass` (0 to 1) fades a pane; `data-grow` scales it; `data-veil` on an element inside darkens the glass under it (`data-veil="words"` under its words only).

**Openings:** the liquid is seen where `data-basin=""` (a rounded opening, such as `.basin` around a form) or `data-basin="soft"` (a band that fades into the ground at its foot, and at its top where something stands above it, such as the first screen). With none on the page it fills the window.

**What moves it:** on the scene's element, `data-playing="false"` slows and dims it; `data-tempo` (beats a minute), `data-form` (four numbers: scale, warp, stretch, angle), and `data-tones` (which of its colours lead) say how it flows; `data-level` (0 to 1) how strong its light is. A project ties one of its values to them (progress, saving, spending against a budget) so the liquid says something; where nothing plays, leave `data-tempo` at 60. The pointer or finger stirs it, and the scroll moves it on.

**On a weak device** the liquid's resolution goes first, then the bending, which becomes frosted glass; words, the rim, and the page's resolution last.

**Without a script or WebGL** the styles' glass stands, dense and lit, over the still; write `data-state="open"` on the drop in a project without script. No control depends on the scene: where none starts, each answers as it does with it, over the still. Under reduced transparency the panes turn solid; under more contrast the liquid is gone and each pane has a border.

### Techniques

| Seen | Large screen | Phone |
| --- | --- | --- |
| Bend of thick glass, most at the rim | The pane's own slope, one look-up | The same |
| Large glass softer and denser | Smaller copies of the liquid, no blur pass | The same |
| A trace of colour at the rim | Three look-ups in the rim alone | None |
| Bright edge and one soft gleam | Computed from one light at the pointer | The same, at the finger |
| Panes that run together | A smooth union, at most eight | Six |
| The liquid never repeating | Warped noise at a quarter size | At a sixth |
