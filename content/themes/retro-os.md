## Overview

A desktop computer of the grey-plastic years, rebuilt to be good to use: windows with title bars on a coloured desktop, bevels lit from the top left, pixel lettering for names and headings, plain sans for reading. Depth says one thing only, whether something can be pressed or filled. Not a parody, and no real system's logo, icon, name, or wallpaper.

## Colors

- `--retro-os-desktop` behind everything, with a fine dot pattern. `ground` for window bodies, `surface` for what presses, `sunken` for what is typed in or listed.
- `accent` with `on-accent`: the title bar of the window in use, the one main action, the chosen row. `accent-text`: progress, bars, and marks of "chosen" on grey.
- `ink-soft` greys a title bar behind, and disabled text.
- `highlight`, `line`, `shade`, `shadow` only build bevels, lightest to darkest.
- Status colours sit as `-soft` tags with a square lamp, always beside a word. Chart series: `accent-text`, `series-2`.

## Typography

Display face for title bars, headings, buttons, and big numbers; body face for everything read. `font-size-adjust` on the small lettering keeps it one height in any face. Set nothing in capitals yourself, and space no body text.

## Layout

Everything stands in a window or on a bar, never loose on the desktop. Windows overlap a little where there is width; their gaps come from the `space` tokens. `layout-width` caps the landing only; the application screen fills the window.

### The landing page

A working desktop: each section is a screen of desk, and its parts are windows with a title bar and a roll-up button.

1. A task bar fixed to the bottom: the brand as its menu button, one button per section, a clock.
2. A column of desktop icons linking to the sections; a large "readme" window (display headline, lead, the accent action, a plain one); the object in its own window overlapping it; a small progress window over their lower edges.
3. A history window: a list of versions beside a preview of what changed, a button that restores with a progress bar, and a small note window.
4. A settings window of group boxes, and beside it a window whose number and bar follow the settings.
5. A setup window with numbered steps, progress, Back and Next; a small price window over its corner.
6. A status bar as the footer.

Below 1024 the windows stand in one column, stepped left and right, and the icons leave. On a phone they are full width and the task bar keeps the section buttons.

### The application screen

The same desk. Laptop (1024 up): the header is a window whose title bar holds the heading, with search and the primary button beneath; figures in a window beside the chart's (1 to 1.15), the table's across both; a status-bar footer; the menu is the task bar, its current place pressed in, clock and user at its end.

Tablet: one column of windows; the task bar keeps its icons and words.

Phone (below 768): brand and user in a bar on top, the five places a task bar at the bottom (icon over word), column heads a swipeable row, each table row a small window whose title bar holds the number.

## Elevation & Depth

- `shadow-control`: raised, for buttons, tabs, and bars. `shadow-pressed`: held or current.
- `shadow-sunken`: fields, lists, progress, the chart's field, status cells.
- `shadow-raised`: a window, with a one-pixel frame and a flat offset shadow. `shadow-floating`: the dialog.
- Group boxes and cards are etched lines. No blur and no gradient.

## Shapes

`radius-control`, `radius-card`, and `radius-large` all stay at nothing: a bevel needs a square corner. Only radio buttons are round. A `border-width` edge marks fields, boxes, and the switch.

## Motion

Things change at once or in steps; nothing eases.

- **Hover** (mouse): what can be pressed lightens at once.
- **Press:** the bevel turns inward and a button's label shifts 2px (`duration-press`).
- **Windows** open in steps as they come into view (`duration-move`, `ease-out`).
- **Progress** fills block by block (`duration-scene`, `ease-spring`); chart bars rise the same way.
- **The window in use** comes forward; the others' title bars grey.
- **Dragging** a title bar moves its window, only with a mouse at 1024 up, never off either side.
- **Rolling up:** the title bar's button folds the window to that bar, so nothing needs a drag.
- **Reduced motion:** nothing opens or fills over time.

## Voice

Plain and a little dry, like good help text: short labels, verbs on buttons, "Next", "Back", "Restore". Say what happened, with the name of the thing. No error-box jokes, no period slang, no exclamation marks.

## Components

### navigation
A task bar: brand, one button per place with its own small drawing, then clock and user. Pinned to the bottom.

### button
Raised; pressed it turns inward. The default action is `accent`. Disabled text is `ink-soft`, embossed.

### link
Underlined `accent-text`.

### input
Sunken white well with an `edge` border; `danger` outline and a sentence in error.

### select
The same well with a solid triangle.

### checkbox
Small sunken square with a heavy tick, a filled square when partly checked. A radio is the round one.

### switch
Sunken track with a raised block that slides; on, the track fills `accent-text`.

### tabs
Property-sheet tabs: the chosen one `ground`, capped with a thick `accent-text` line.

### figure
An etched group box: label, large number, note, and its share as blocks in a progress bar.

### card
An etched group box, `space-md` inside.

### chart
Columns of stacked blocks, two a week, in a sunken field.

### table
A list view: raised column heads over a sunken list, dotted rules, the chosen row solid `accent`. `data-label` on a cell holds its column's name, which a phone prints over the value.

### status
Sunken tag in a soft fill, a square lamp of the full colour, and the word. `data-status` names the stage: `new`, `active`, `ready`, `done`.

### dialog
A window over `scrim`: title bar, fields, buttons at the right.

### toast
A small window above the task bar, right, the floppy mark before its words.

### empty state
A sunken well holding a folder drawn in CSS, a heading, a line, a button.

### footer
A raised status bar with small text and links.

## The object

A floppy disk in a few flat faces, the case in the accent, drawn at half resolution and scaled up unsmoothed. A press turns it over in steps; a mouse tips it in notches.

To swap the shape, tell your agent: "Replace the body of shape() with (your shape): one BufferGeometry of separate triangles, about three units wide, with normals, in groups numbered 0 to 4 for body, metal, paper, lines, and stripe. Keep finish() and mount()."

## Do's and Don'ts

- Do put everything in a window, a bar, or an icon.
- Do bevel only what can be pressed, typed in, or listed.
- Do keep one accent action in sight.
- Don't nest a window in a window, or grey text on grey except when disabled.
- Don't round corners, blur, or ease.
- Don't copy any real system's marks or pictures.

## Checks

- [ ] Are raised things lit top and left, shaded bottom and right, and hollows the reverse?
- [ ] Is every corner square?
- [ ] Does every window have a title bar, grey when another is in use?
- [ ] Does a pressed button turn inward?
- [ ] Does progress move in blocks, never smoothly?
- [ ] Can every window that drags also be rolled up with a button?
- [ ] Is the menu a task bar, the current place pressed in?
- [ ] On a phone, is each table row a small window with its number as title?
- [ ] Is there no real system's logo, icon, name, or wallpaper?
- [ ] Is the chosen row solid `accent` with readable text?
