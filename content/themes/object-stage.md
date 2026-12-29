## Overview

One object lights a dark room: turn it down and the room follows. Few words, large and quiet; depth from real materials, shadow, and focus, never ornament.

## Colors

`ground` is near-black, `ink` a pale tint of it; the name's ink follows the light, never under 46% of `ink`, so it holds 3:1. `accent`, the light's colour, alone shines: main action, current choice, glow behind a card. `object-stage-*` are the materials, so a palette is another object and room. A status colour has its word.

## Typography

Large, tight, quiet headings; a plain sans for the rest. One name at display size, two-line paragraphs, tabular figures.

## Layout

**The first screen** is a window-high stage that stays as words pass over it, a screen a step. Wide: the object from the middle to near the right edge, a little low; its name huge at the left; lower left, a short line and one control panel. The scene covers no letter. The name ends by 58% of a wide stage, short of the lit parts, and in its column on a phone; several words take a line each (`<br>`), within 40% of the stage's height. The script shrinks what is longer or taller. For an object elsewhere, move that 58%, or the object by `seen` in `WHOLE`. Phone: the object in the upper half, the name under it, three short rows of controls; the lowest `96px` empty. Without finishes or shades, those rows hold the project's first choice (`.segments`) and action (`.button-main`). **Further steps** move the camera to a part or view and say one thing.

**An application screen** has no stage: the `.places` rod and beside it, in one parent, `.band`s, each opened by a `.head`. A list beside a form: `.pair`, fields one under another, the main button last. A table: above it a `.row` of those of `.search`, `.segments`, and `.select` that the project searches or filters by, and none where it has none. A dashboard: `.cards`, one figure (`.price`) and its `.progress` or `.status` each, then the table. A message stands above what it speaks of.

## Elevation & Depth

Depth is light; all of it follows `--level`.

## Shapes

Controls are pills, one-pixel lines, finishes round.

## Motion

All is heavy, as on rails, and nothing blinks: what appears, goes, or moves takes time, on `--ease-out`, turns back midway, and is instant under reduced motion. Light never switches: after level, finish, and shade, name, panel, and scene ease over about `--duration-move`; the control answers at once.

Over `--duration-move`: one mark travels to a new segment, tab, place, or swatch; a dialog and scrim fade, rising `--space-lg`; a message put away closes its height; a preset runs slider, figure, and light there, the nearest preset staying marked; another shade grows from the joint as the old shrinks into it; sorted rows slide. Over `--duration-quick`: a tab's panels, stacked in one place, cross-fade; a menu fades, drifting `--space-sm`, and a select's list fades; tick and rivet grow; a bulb warms. A view or page gives way to another inside `move(() => ...)`: the rod stays and its mark travels, what leaves fades where it stood, what arrives grows in, and a stage never starts anew. Between two documents the look has no motion of its own.

Scroll eases the camera between places; a step's words wait for it. The pointer leans the view, a drag turns the object, the resting camera breathes in an eight-second loop. Once, as it opens, the light comes on from dark: the object's own, then what stands by, then the room.

## Voice

Short, physical, calm, as a maker speaks.

## Components

### Button

A turned ring round a dark face; the main one is the light itself.

### Link

Quiet words over a slit of light.

### Segmented control

A milled slot; the choice is a brass cap.

### Dropdown menu

A tray with a pilot at each row.

### Input

Milled into the dark, a slit of light on its floor. What is wrong is said under it, in `.error`.

### Textarea

The same, with a knurled corner.

### Search

A channel, a brass loupe, a clearing rivet. Label its field and give it a placeholder: the rivet hides on `:placeholder-shown`.

### Select

A dimmer's dial beside the choice.

### Checkbox

A brass rivet, the tick punched in.

### Radio

Small bulbs, of which one burns.

### Switch

The lamp's own lever in a hex nut.

### Slider

A lit groove, a knurled thumb. With `data-dimmer` it lights the page.

### Navigation

Places hang from a rod. The first screen has none: a name, three links, a counting button; no links on a phone.

### Tabs

The chosen slit shines down.

### Accordion

A screw head turns to open.

### Card

A picture light that widens to the hand.

### List

Numbers struck on brass plates. An action stands beside its entry: `li.row > a.entry + button.button`.

### Table

A ledger under a double rule, in a named `.table-wrap[role=region][tabindex=0]` that scrolls a wide one.

### Badge

A riveted plate.

### Avatar

A brass washer, a pilot for presence.

### Tooltip

An engraved tag swinging on its cord.

### Dialog

Lit by a brass rail; actions in a `form method="dialog"`.

### Message

A pilot lamp and one sentence.

### Progress and loading

A filament in a tube; with no figure, a knurled dial.

### Empty state

A bare plinth with the place of the thing drawn over it, what is missing, one action.

## Do's and Don'ts

- Don't box the scene or float the object on a gradient.

## Checks

- [ ] Is the first screen an unboxed stage whose light control changes picture and page, the name whole and readable?
- [ ] Does the light come on once from dark as it opens?
- [ ] Does dimming darken room, panels, glows, and still, with words readable?
- [ ] Without its colour, is each control still a part of the object's workshop?
- [ ] Do the scene's metal, stone, wood, and glass read as themselves, the object sharp?

## Techniques

| Seen | Large screen | Phone |
| --- | --- | --- |
| Grain, relief, gloss | Maps and maths | 512 px maps, one roughness |
| Soft shadows | `VSMShadowMap` 1024, redrawn on change | 512 |
| Lacquer on metal | `clearcoat` | Lower roughness |
| Glow of the filament | `bloom()` at a quarter size | A halo sprite |

Both: soft blobs under what rests, light wrapped through opal, `texture().bias()` to soften what is far, bright samples weighed less.

Slow frames give up shadows, pixels (at least 1 a CSS pixel), then smooth edges.

## The scene

Needs `three` 0.188 or later.

**Its own controls**: the dimmer and two turn buttons (0.6 radians a press) at every width, and the light's presets (Low 15, Evening 70, Full 100) on a wide screen.

**What stands in it** is large, giving the light or under it, with a few small things of its trade. The camera looks almost level and the bench's near edge is dark: what lies flat shows as a sliver, so things stand or lean. Their faces take the light at x 1 to 2.6, z -0.9 to 0.5; nearer the camera an upright face is in shadow. Keep real materials, contact, depth behind, and a first-screen control that changes what is seen. With the lamp go all that hangs on `SHADES`, `FINISHES`, `PULLED` (it comes apart), the dial, `hewn`, and where `draw` puts the light.

## Task

One that chose among that application's wares (a finish, a form, a size) is built only where this project has such a choice; elsewhere its place goes to the project's first task.

## Stage

**Choosing what stands in it.** Change `stage` to show the one thing this project is about, and with it all that names its objects: the camera's places (one for each screen of the story, no more and no fewer), each material's paint, the contact shadows, and any movement of the shown object alone. Keep the light, the camera's manner, and the rest.

A turn goes about the upright axis through the origin of the group `lamp`: stand the thing on it, its middle there, or a turn carries it out of the frame. `WHOLE.at`, what the camera looks at, is that middle; `JOINT`, `BULB`, `LEAN`, and `HOME` are the lamp's alone.
