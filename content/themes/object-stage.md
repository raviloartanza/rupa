## Overview

One object lights a dark room: turn it down and the room follows. Few words, large and quiet; depth from real materials, shadow, and focus, never ornament.

## Colors

`ground` is near-black, `ink` a pale tint of it. `accent`, the light's colour, alone shines: main action, current choice, glow behind a card. `object-stage-*` are the materials, so a palette is another object in another room. A status colour has its word.

## Typography

Large, tight, quiet headings; a plain sans for the rest. One name at display size, two-line paragraphs, tabular figures.

## Layout

**The first screen** is a window-high stage that stays while words pass over it, a screen a step. Wide: the object from the middle to near the right edge, a little low; its name huge at the left; lower left, a short line and one control panel. The scene never cuts or covers a letter. The name ends by 58% of a wide stage, short of the object's lit parts, and in its column on a phone: the script shrinks a longer one. A name of several words takes a line each (`<br>`). If your object stands elsewhere, move that 58%, or the object by `seen` in `WHOLE`. Phone: the object in the upper half, the name under it, three short rows of controls; the lowest `96px` empty. **Further steps** move the camera to a part or view and say one thing where there is room.

**An application screen** has no stage: the `.places` rod, then `.band`s, each opened by a `.head`. A list beside a form: `.pair`, fields one under another, the main button last. A table: a `.row` of `.search`, `.segments`, and `.select` above it. A dashboard: `.cards`, one figure (`.price`) and its `.progress` or `.status` each, then the table. A message stands above what it speaks of.

## Elevation & Depth

Depth is light, and all of it follows `--level`.

## Shapes

Controls are pills, one-pixel lines, finishes round.

## Motion

All is heavy, as on rails, and nothing blinks: what appears, goes, or moves takes time, on `--ease-out`, turns back from where it has got to, and comes at once under reduced motion. Light never switches: after level, finish, and shade, name, panel, and scene ease over about `--duration-move`; the control answers at once.

Over `--duration-move`: one mark travels to a new segment, tab, place, or swatch; a dialog and its scrim fade in and out, rising `--space-lg`; a message put away closes its height; a preset runs slider, figure, and light there, the nearest preset staying marked; another shade grows from the joint as the old shrinks into it; the still fades off the first frame. Over `--duration-quick`: a tab's panels, stacked in one place, cross-fade; a menu fades, drifting `--space-sm`, and a select's list fades; sorted rows slide; tick and rivet grow; a bulb warms.

Scroll eases the camera between places; a step's words wait for it. The pointer leans the view, a drag turns the object, the resting camera breathes in a twelve-second loop. A further section rises once (`data-rise`).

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

Milled into the dark, a slit of light on its floor.

### Textarea

The same, with a knurled corner.

### Search

A channel, a brass loupe, a clearing rivet.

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

Numbers struck on brass plates.

### Table

A ledger under a double rule.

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

An unlit bulb, what is missing, one action.

## Do's and Don'ts

- Do let one light rule whatever glows.
- Do give each step one idea and one view.
- Don't box the scene or float the object on a gradient.

## Checks

- [ ] Is the first screen an unboxed stage whose light control changes picture and page, the name whole and readable?
- [ ] Does dimming darken room, panels, glows, and still, with words readable?
- [ ] Without its colour, is each control still a part of the object's workshop?
- [ ] Do the scene's metal, stone, wood, and glass each read as themselves?
- [ ] Does each choice's mark travel, and does what opens, closes, sorts, or is put away move both ways?

## Techniques

| Seen | Large screen | Phone |
| --- | --- | --- |
| Grain, relief, gloss | Maps and maths | 512 px maps, one roughness |
| Soft shadows | `VSMShadowMap` 1024, redrawn on change | 512 |
| Things resting; light through opal | A soft blob each; wrapped emissive light | The same |
| Lacquer on metal | `clearcoat` | Lower roughness |
| Glow of the filament | `bloom()` on the emissive output | A halo sprite |
| Far things soft | `dof()` | A plain wall, nothing sharp far off |

Slow frames give up resolution, then depth of field (a phone, shadow detail).

## The scene

The scene needs `three` 0.188 or later.

**Its own controls** are the dimmer and two turn buttons (0.6 radians a press), at every width, and on a wide screen the light's presets (Low 15, Evening 70, Full 100).

**What stands in it** suits the project: the one thing it is about, large, giving the light or alone under it, with a few small things of its trade half in shadow. A booking practice might stand a lamp over its appointment book. The camera looks almost level and the near edge of the bench is dark, so what lies flat shows as a sliver: things stand, or lean back. Their faces take the light at x 1 to 2.6, z -0.9 to 0.5, as `stage` places them; nearer the camera a face that stands upright is in shadow. Keep real materials, contact with a surface, depth behind, and a first-screen control that changes what is seen. With the lamp go all that hangs on `SHADES`, `FINISHES`, `PULLED` (it comes apart), the dial, and where `draw` puts the light.
