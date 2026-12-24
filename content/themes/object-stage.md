## Overview

One object lights a dark room: turn it down and the room follows. Few words, large and quiet; depth from real materials, shadow, and focus, never ornament.

## Colors

`ground` is a near-black, `ink` a pale tint of its hue. `accent`, the light's colour, alone shines: main action, current choice, glow behind a card. `object-stage-*` are the materials, so a palette is another object in another room. A status colour has its word.

## Typography

Large, tight, quiet headings; a plain sans for the rest. One name at display size, two-line paragraphs, tabular figures.

## Layout

**The first screen** is a window-high stage that stays while words pass over it, one screen a step. Wide: the object from the middle to near the right edge, a little low; its name huge at the left; lower left, a short line and one control panel, at most `34rem`. Words always stand before the scene, which never cuts or covers a letter. The name ends by 58% of a wide stage, short of the object's lit parts, and within its column on a phone: the script sets a longer one smaller. A name of several words goes on lines of its own (`<br>`), and the longest is fitted. If your object stands elsewhere, move the script's 58% with it, or the object itself by `seen` in `WHOLE`. Phone: the object in the upper half, the name under it, three short rows of controls; the lowest `96px` empty. The `ground` closes over the stage from below, above, and the words' side. **Further steps** move the camera to a part or view and say one thing where there is room. **Below**, bands at `layout-width`, `space-section` apart: cards, tabs beside a list, a form as one ticket, messages, a foot.

## Elevation & Depth

Depth is light: cards lit from above as far as the lamp is up, a veil of `ground` where words lie on the stage, sunken fields.

## Shapes

Controls are pills, one-pixel lines, finishes round.

## Motion

All is heavy, as on rails. Light never switches: after level, finish, and shade, the name and the panel ease over `--duration-move` and the scene settles in about as long, while the control answers at once. Scroll eases the camera between places; a step's words wait for it. The pointer leans the view, a drag turns the object, the resting camera breathes in a twelve-second loop. Sections rise once.

## Voice

Short, physical, calm, as a maker speaks.

## Components

### Navigation

Name, three quiet links, a counting pill, no bar. No links on a phone.

### Button

An outlined pill; the main one accent-filled, glowing with the light.

### Link

Quiet, underlined on hover; the current one keeps an accent line.

### Input

Sunken, label above, error below. The dimmer is a thin rail filled to the level, its thumb glowing as bright.

### Select

The platform's list.

### Checkbox

A rounded square; on, accent and a tick.

### Switch

A pill; on, its knob is a small lamp.

### Card

Words at the bottom: name, sentence, one link.

### List with statuses

Hairline rows, a small status pill or an action at the right.

### Tabs

On a hairline, a line of light under the chosen one.

### Dialog

Lit from above, over a scrim: heading, rows, two actions.

### Message

One sentence on its status's soft colour.

### Empty state

A dashed frame: what is missing, what fills it, one action.

## Do's and Don'ts

- Do let one light rule whatever glows.
- Do give each step one idea and one view.
- Don't box the scene or float the object on a gradient.

## Checks

- [ ] Is the first screen an unboxed, window-high stage with the object, its name, and one control panel, where the light's control changes picture and page?
- [ ] Does dimming darken room, panels, and glows, with words still readable?
- [ ] Once the scene runs, is every letter of the name whole, in front of the scene, and readable where it lies over lit metal?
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
