## Overview

Plain, calm, and complete: an instrument panel for people who read before they act. Soft light ground, one confident accent, generous space, and a single solid object that turns slowly behind the words. It is not decorative: nothing is drawn that does not say or do something.

## Colors

`ground` carries the page, `surface` the things that stand on it, `sunken` the wells behind tabs and disabled fields. `ink` is for text, `ink-soft` for what explains it. One accent: it fills the main action of a view, and `accent-text` marks what is current or selected. Status colours appear only beside a word that names the status.

## Typography

One face for headings, one for text, as the chosen pair gives them. Headings are tight and balanced; text runs no wider than 34rem. Small text is for labels and helpers, never for a paragraph.

## Layout

A hero of words on the left and the scene behind and to the right, at nearly the height of the window. Below it, bands centred at `layout-width`, each opened by a heading and set `space-section` apart. Cards and form fields stand in two columns. At 1024 px and above the scene keeps its right two thirds. At 768 px the same, tighter. Below 768 px the scene takes the upper half of the hero, the words sit below it, and everything is one column. The page ends with generous space under its last line.

## Elevation & Depth

Three heights: the ground, raised things (cards, hovered buttons) with `shadow-raised`, and the dialog with `shadow-floating` over a scrim. Fields are sunken with `shadow-sunken`.

## Shapes

Corners are soft: `radius-control` for controls, `radius-card` for cards, `radius-large` for the dialog and the empty state, `radius-pill` for tabs, switches, and status labels. Borders are one pixel.

## Motion

Sections rise `space-lg` and fade in over `duration-scene` as their top enters the lower edge of the window, once. Buttons lift one pixel under the pointer over `duration-press` and settle one pixel down under the finger. The switch's knob springs across over `duration-quick`. The dialog arrives from `space-md` below over `duration-move`. The scene turns once in ten seconds and leans towards the pointer. Easing is `ease-out`, and `ease-spring` for the knob alone. Under reduced motion nothing rises, nothing turns, and every state changes at once.

## Voice

Short, exact, and calm. A button says the action it does, an error says what to type, and an empty state says what would fill it.

## Components

### Button
Plain by default, `button-main` for the one main action of a view, `button-quiet` in a bar.

### Link
Underlined only on hover; the current page is in the accent.

### Segmented control
Plain buttons side by side; the pressed one stands on the soft accent.

### Dropdown menu
A button that lets down the platform's own disclosure.

### Input
A label above, the field below, the error under the field in `danger`.

### Textarea
The same field, two controls high.

### Search
The same field, with the platform's own clearing.

### Select
Looks as an input does, with the platform's own list.

### Checkbox
A square that fills with the accent and shows a tick.

### Radio
A round box; one of its group is filled.

### Switch
A pill whose knob travels; on, it fills with the accent.

### Slider
The platform's own, in the accent.

### Navigation
The brand on the left, links in the middle, one quiet button on the right. On a phone the links take a row of their own.

### Tabs
A sunken pill holding the choices; the selected one stands on the surface.

### Accordion
A question that opens onto its answer.

### Card
A surface with a heading, a sentence, and at most one link.

### List
Rows divided by lines, the name on the left, the status as a small pill on the right.

### Table
Rows ruled with hairlines, the head in the same face.

### Badge
A small pill with its word.

### Avatar
Initials in a round frame.

### Tooltip
One line under the control it explains.

### Dialog
A heading, the fields, and two actions, the main one last.

### Message
One sentence on the soft colour of its status.

### Progress and loading
The platform's own bar, in the accent.

### Empty state
A dashed frame with what is missing, why it matters, and the one action that fills it.

## The scene

One solid object, lit from the upper left with a rim of the glow colour, its surface finely grained. It fills the hero's right side and passes behind nothing that must be read. Change what stands there to the one thing the project is about, keeping one object, its light, its slow turn, and its lean towards the pointer. A project about a product shows the product's shape; one about data shows one solid form that stands for its main record; where nothing fits, keep the knot.

## Do's and Don'ts

- Do keep one main action to a view.
- Do pair every status colour with a word.
- Don't add gradients, glass, or a second accent.
- Don't put text over the busiest part of the scene.
- Don't animate anything that repeats beside text being read.

## Checks

- [ ] Is there exactly one filled accent button in each view?
- [ ] Does each status colour stand beside a word that names it?
