## Overview

One object lights a dark room: turn it down and the room follows. Few words, large and quiet; depth from real materials, shadow, and focus, never ornament.

## Colors

`ground` is a near-black, `ink` a pale tint of its hue. `accent`, the light's colour, alone shines: main action, current choice, glow behind a card. `object-stage-*` are the materials, so a palette is another object in another room. A status colour has its word.

## Typography

Large, tight, quiet headings; a plain sans for the rest. One name at display size, two-line paragraphs, tabular figures.

## Layout

**The first screen** is a window-high stage that stays while words pass over it, one screen a step. Wide: the object from the middle to near the right edge, a little low; its name huge at the left; lower left, a short line and one control panel, at most `34rem`. Words always stand before the scene, which never cuts or covers a letter. The name ends by 58% of a wide stage, short of the object's lit parts, and within its column on a phone: the script sets a longer one smaller. A name of several words goes on lines of its own (`<br>`), and the longest is fitted. If your object stands elsewhere, move the script's 58% with it, or the object itself by `seen` in `WHOLE`. Phone: the object in the upper half, the name under it, three short rows of controls; the lowest `96px` empty. The `ground` closes over the stage from below, above, and the words' side. **Further steps** move the camera to a part or view and say one thing where there is room.

**A screen of the application** has no stage: the `.places` rod, then `.band`s, each opened by a `.head`. A list beside a form: `.pair`, fields one under another, the main button last. A table: a `.row` of `.search`, `.segments`, and `.select` above it. A dashboard: `.cards`, one figure (`.price`) and its `.progress` or `.status` each, then the table. A message stands above what it speaks of.

## Elevation & Depth

Depth is light, and all of it follows `--level`: cards lit from above, rings of turned metal catching it, fields and slots milled into the dark, a veil of `ground` where words lie on the stage.

## Shapes

Controls are pills, one-pixel lines, finishes round.

## Motion

All is heavy, as on rails. Light never switches: after level, finish, and shade, the name and the panel ease over `--duration-move` and the scene settles in about as long, while the control answers at once. Scroll eases the camera between places; a step's words wait for it. The pointer leans the view, a drag turns the object, the resting camera breathes in a twelve-second loop. A section of a further screen rises once (`data-rise`).

## Voice

Short, physical, calm, as a maker speaks.

## Components

### Button

A turned metal ring round a dark face, a filament below; the main one is the light itself.

### Link

Quiet words over a slit of light.

### Segmented control

A slot milled for a few choices; the chosen one is a brass cap.

### Dropdown menu

A tray with a pilot at each row.

### Input

Milled into the dark, label above, error below, a slit of light on its floor.

### Textarea

The same field, with a knurled corner.

### Search

A milled channel, a brass loupe, a clearing rivet.

### Select

A dimmer's dial beside the choice.

### Checkbox

A seat for a brass rivet; the tick is punched in.

### Radio

A small bulb on its screw base; the chosen one burns.

### Switch

The lamp's own lever in a hex nut, with a pilot lamp.

### Slider

A lit groove, a knurled thumb. With `data-dimmer` it lights the whole page.

### Navigation

Places hang from a rod under small shades. The first screen has no rod: a name, three links, a counting button; no links on a phone.

### Tabs

The slit under the chosen one shines down into its panel.

### Accordion

A screw head turns a quarter to open.

### Card

A picture light: its rail and cone widen to the hand.

### List

Hairline rows, numbers struck on brass plates, a lamp beside each status.

### Table

A ledger under a double rule; a heading sorts.

### Badge

A riveted plate, its status in colour and word.

### Avatar

Initials or a face in a brass washer, a pilot for presence.

### Tooltip

An engraved tag with a brass eye, swinging in on its cord.

### Dialog

Lit by a brass rail, over a scrim; actions in a `form method="dialog"`.

### Message

A pilot lamp and one sentence.

### Progress and loading

A filament in a glass tube, hot as far as the work is; with no figure, a knurled dial.

### Empty state

An unlit bulb on a twice-ruled sheet, what is missing, one action.

## Do's and Don'ts

- Do let one light rule whatever glows.
- Do give each step one idea and one view.
- Don't box the scene or float the object on a gradient.

## Checks

- [ ] Is the first screen an unboxed, window-high stage with the object, its name, and one control panel, where the light's control changes picture and page?
- [ ] Does dimming darken room, panels, and glows, with words still readable?
- [ ] Once the scene runs, is every letter of the name whole, in front of the scene, and readable where it lies over lit metal?
- [ ] Without its colour, is each control still a part of the object's workshop, none a plain browser control?
- [ ] Does each further screen of the stage move the camera to another view of the object, with that screen's words?
- [ ] Without the scene, does a still stand in its place and darken with the light?
- [ ] Once the scene runs, do its metal, stone, wood, and glass each read as themselves?
- [ ] On a phone, is the object in the upper half, with the lowest `96px` of the first screen free?

## Techniques

| Seen | Large screen | Phone |
| --- | --- | --- |
| Grain, relief, gloss | Maps, and maths on position | 512 px maps, one roughness value |
| Soft shadows | `VSMShadowMap` 1024, redrawn only on a change | 512 |
| Things resting | A soft blob under each | The same |
| Light through opal | Wrapped emissive light | The same |
| Lacquer on metal | `clearcoat` | Lower roughness |
| Glow of the filament | `bloom()` on the emissive output | A halo sprite |
| Far things soft | `dof()` | A plain wall, nothing sharp far off |

Slow frames give up resolution first, then depth of field (a phone, the detail of its shadows).

## The scene

**The light** is the object's own, following `data-level` and warming before it goes out. The still is dimmed by `--level`. The words lie over still and scene alike, on a shadow of the `ground`.

**The camera** has wide and tall framings. The scene needs `three` 0.188 or later.

**Its own controls** are the dimmer and two turn buttons (0.6 radians a press), at every width, and on a wide screen the light's presets (Low 15, Evening 70, Full 100).

**What stands in it** suits the project: the one thing it is about, large, giving the light or alone under it, with a few small things of its trade half in shadow. A booking practice might stand a desk lamp over its open appointment book, propped on a block; a shop its product; a studio its tool. The camera looks almost level and the near edge of the bench is dark, so what lies flat shows as a sliver: things stand, or lean back. Their faces take the light at x 1 to 2.6, z -0.9 to 0.5, as `stage` places them; nearer the camera a face that stands upright is in shadow. Keep one light, real materials, contact with a surface, depth behind, and a first-screen control that changes what is seen. With the lamp go `STATIONS`, `paint`, the contact shadows, and all that hangs on `SHADES`, `FINISHES`, `PULLED` (it comes apart), the dial, and where `draw` puts the light.
