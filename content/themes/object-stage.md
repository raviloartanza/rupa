## Overview

One object under its own light in a dark room: turn it down and the room goes down with it. Few words, large and quiet; depth from real materials, shadow, and focus, never ornament.

## Colors

`ground` is a near-black of one hue and `ink` a pale tint of it. `accent` is the colour of the light, and the one thing that shines: main action, current choice, glow behind a card. The `object-stage-*` colours are the object's materials, so a palette is another object in another room. A status colour always has its word.

## Typography

A quiet face for headings, large and tight; a plain sans for the rest. One name at display size, paragraphs of two lines, tabular figures.

## Layout

**The first screen** is a stage that fills the window and stays while words pass over it, one screen a step. Wide: the object two thirds across, a little below the middle; its name huge across the left, behind it, cut along its outline; below, a short line and one panel of controls, at most `34rem`, lower left. Phone: the object in the upper half, the name under it, the controls in three short rows. The lowest `96px` stay empty. The `ground` closes over the stage from below, above, and the words' side. **Further steps** move the camera to a part or a view and say one thing, on the side the object leaves free. **Below**, bands at `layout-width`, `space-section` apart: cards, tabs beside a list, a form as one ticket, messages, a foot.

## Elevation & Depth

Over the stage a panel is a veil of `surface` as strong as the light; a card is lit from above; the ticket floats; fields are sunken.

## Shapes

Controls are pills, cards and fields `radius-card`, panels and dialogs `radius-large`, finishes round samples. Lines are one pixel.

## Motion

Everything moves as if heavy and on rails. Light never switches: level, finish, and shade ease over a quarter second; the camera eases between places as the page scrolls. The pointer leans the view, a drag turns the object, and at rest the camera breathes in a loop of twelve seconds. Sections rise once as they enter.

## Voice

Short, physical, calm, as a maker speaks.

## Components

### Navigation

Name at the left, three quiet links, an outlined pill with a count, over the stage with no bar. On a phone the links go.

### Button

An outlined pill; the main one filled with the accent, glowing as the light is up.

### Link

Quiet text, underlined on hover; the current one holds an accent line.

### Input

Sunken, under a small label, its error below. The dimmer is a thin rail filled to the level, its thumb glowing as bright.

### Select

A field with the platform's list.

### Checkbox

A rounded square that fills with the accent and ticks.

### Switch

A pill; on, its knob is a small lamp.

### Card

Lit from above, words at the bottom: name, sentence, one link.

### List with statuses

Hairline rows, the status a small pill at the right.

### Tabs

Words on a hairline, a line of light under the chosen one.

### Dialog

Lit at its top, over a scrim: heading, rows, two actions.

### Message

One sentence on the soft colour of its status.

### Empty state

A dashed frame: what is missing, what would fill it, one action.

## Do's and Don'ts

- Do let one light rule whatever glows.
- Do give each step one idea and one view.
- Do not box the scene or float the object on a gradient.

## Checks

- [ ] Is the first screen an unboxed stage as tall as the window, where light, a material, and a form change both picture and page?
- [ ] Does turning the light down darken room, panels, and glows while words stay readable?
- [ ] Is the name very large behind the object and cut along its outline?
- [ ] Does scrolling move the camera through close, low, and parts-apart views and back?
- [ ] Does a still stand before the scene and where none draws, following light and choices?
- [ ] Do metal, stone, wood, and glass each read as themselves under one light?
- [ ] On a phone, is the object in the upper half and the lowest part free?

## Techniques

| Seen | Large screen | Phone |
| --- | --- | --- |
| Grain, relief, gloss | Normal, bump, and roughness maps | 512 px maps, one roughness value |
| Darker corners | `ao()` of `GTAONode`, half size | Blurred blobs only |
| Soft shadows | `VSMShadowMap` 1024, redrawn only on a change | 512 |
| Things resting | A blurred blob under each | The same |
| Light through opal | `MeshSSSNodeMaterial` | Wrapped emissive light |
| Lacquer on metal | `clearcoat` | Lower roughness |
| Glow of the filament | `bloom()` on the emissive output | A halo sprite |
| Far things soft | `dof()` | A plain wall, nothing sharp far off |

When frames are slow, give up resolution first, then depth of field, then occlusion.

## The scene

**The light** is the object's own: a cone from the filament, as wide as the shade lets out, with the only shadows; a small light in the shade; a faint fill; and an environment computed from the light's colour and the lit table, which metal mirrors. It follows `data-level`, goes warm before it goes out, and takes the room with it.

**The materials** are textured in code or from the files, coloured by the tokens: metal, opal, stone, wood, plaster, paper.

**The camera** has places that scroll moves between: the whole with the table; a control close by; the shade from below; the parts drawn apart; the whole again. Each has its own framing for a wide and a tall screen and its own depth of focus.

**What stands in it** is chosen for the project: the one thing it is about, large, the source of the light or alone under it, with a few small things of its trade on its surface, half in shadow. A practice that takes bookings might stand a desk lamp over an appointment book; a shop its one product; a studio its tool. Keep one light, real materials, contact with a surface, depth behind, and a control on the first screen that changes what is seen.
