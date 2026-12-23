# Design — Rupa

<!-- DESIGN owns the brand identity and the design system. It starts from the visual direction the PO picked among those the Tech Lead described in words, and what the PO approves in the application at staging is recorded here, so it always describes the application as it is. Machine-readable tokens may go in YAML frontmatter at the very top of this file, in the DESIGN.md format (https://github.com/google-labs-code/design.md). -->

This file describes the shell: Rupa's own interface. The 15 themes in the gallery are its content; their looks are in [docs/research/theme-styles.md](docs/research/theme-styles.md) and in `content/themes/`. Terms follow [GLOSSARY.md](GLOSSARY.md).

## Brand Identity

### Name

**Rupa**, said "ROO-pah": form, appearance, in Indonesian and Sanskrit. It names what the application gives away. It is four letters, not an abbreviation, and easy to say in any language.

**Category: Theme Gallery.** The home page's title is `Rupa | Theme Gallery`; every other page puts its own name first, as in `Claymorphism | Rupa` (`STACK.md`, Project conventions).

### Personality

- **Skilled.** It works like a good tailor: exact, quick, and sure of its hands.
- **Warm.** Cloth, chalk, and lamplight, never a cold tool.
- **Playful.** Things have weight and answer when touched. It is allowed to make people smile.
- **Honest.** It says what a visitor gets, what is locked, and why.
- **Modest beside the work.** When a theme is on, the tailor steps back.

### Logo

`rupa_black.svg` on light backgrounds, `rupa_white.svg` on dark ones, supplied by the PO in the workspace's `logos/` folder and used as supplied. The mark is an R built of blocks on a grid of four by four with corners cut at 45 degrees, like pieces of a pattern; sizes that are a multiple of 4 px keep it sharp. The icons place `rupa_white.svg` on `loden` (Day value).

## Theme and Art Direction

### Theme

**Atelier**, alone: the workroom of a tailor. Its colour is calico and black with loden green, a tape measure's yellow, and chalk pink. Its type can be let out and taken in. Its shapes are paper patterns, chalk lines, stitches, and hanging cloth. Its motion has weight: what hangs swings, what is drawn draws itself, what is finished is cut. Its copy speaks like someone who measures you while chatting.

### Art Direction

A theme is a garment. You see it on the rail, try it on, have it altered, and leave with the pattern so it can be made again at home. Every part of Rupa has its place in that story, and nothing is added that has none:

| In the workroom | In Rupa |
| --- | --- |
| The clothes rail | The gallery |
| The fitting room and its curtain | The page of a theme and its frame |
| Alterations | The six settings |
| The pattern, cut along the line | The prompt, copied |
| A chalk mark | What the visitor changed |
| A stitched seam | What the theme does not let you change |

The room is drawn, not photographed: flat colour, lines, and light. One thing in it is solid: the rail with its hooks and hangers, real metal in 3D that catches the light of the room. It is Rupa's own object, and the only one, so it never competes with the objects of the themes. **Pushed:** weight, elastic type, measuring lines, the moment of cutting. **Softened:** texture, which is a faint weave on cloth only. **Left out:** photographs of fabric, mannequins, sewing machines, buttons as decoration, script lettering, and a vintage or luxury tone.

It must not be mistaken for two of its own themes: Scrapbook has torn paper, tape, and stickers, and Rupa has none; Japandi is quiet and tonal, without rules, and Rupa moves and draws lines.

The gallery is a stage and may be spectacular. The fitting room is quiet: there the theme is the spectacle, and the shell moves only in answer to the visitor.

## Design Principles

1. **Everything hangs from something.** Weight is the signature: an element that moves, moves as if it had mass.
2. **Show the measure.** Numbers, lines, and marks are part of the look and always true.
3. **The theme wins.** Beside a frame the shell uses black, white, and calico, and one yellow button.
4. **Every action gets an answer** within 100 ms, and the larger the decision, the larger the answer. Copying the prompt is the largest.
5. **Beauty never blocks.** No movement makes a visitor wait: each can be interrupted, and content is there before the effect is.

## Color

Black and white are the workspace's two. Every other colour is Rupa's own.

| Token | Day | Evening | Use |
| --- | --- | --- | --- |
| `ground` | `oklch(0.93 0.012 85)` (white) | `oklch(0.17 0.008 50)` (black) | The room |
| `ink` | `oklch(0.17 0.008 50)` (black) | `oklch(0.93 0.012 85)` (white) | Text, lines, the rail |
| `calico` | `oklch(0.89 0.022 85)` | `oklch(0.23 0.012 60)` | Raised surfaces: alterations, pattern sheet, fields |
| `ink-soft` | `oklch(0.42 0.012 60)` | `oklch(0.74 0.015 80)` | Secondary text |
| `line` | `oklch(0.80 0.02 85)` | `oklch(0.33 0.012 60)` | Dividers and pattern lines, decoration only |
| `edge` | `oklch(0.56 0.02 75)` | `oklch(0.56 0.015 70)` | Borders of controls |
| `loden` | `oklch(0.42 0.06 155)` | `oklch(0.76 0.09 155)` | Links, selection, focus, the stitch |
| `curtain` | `oklch(0.42 0.06 155)` | `oklch(0.30 0.045 155)` | The curtain and large green areas; text on it is white |
| `tape` | `oklch(0.86 0.16 95)` | the same | The main action, the tape measure; text on it is black |
| `chalk` | `oklch(0.80 0.09 10)` | the same | Marks of what the visitor changed; as a line only on `curtain` or black, as a fill behind black text anywhere |
| `pin` | `oklch(0.50 0.17 27)` | `oklch(0.72 0.15 27)` | Errors |

- Every text pair reaches at least 4.5:1 and every control border at least 3:1 in both modes; the lowest are `pin` on `calico` in Day, 4.71:1, and `edge` on `calico` in Day, 3.35:1.
- `tape` is light on a light ground, so its shape is always held by a 1.5 px `ink` border.
- Hover raises or lowers the lightness of a token by 0.04, active by 0.08, and disabled halves its chroma and uses `ink-soft` for text.
- One `tape` area per view. If two things are yellow, one is wrong.

## Typography

| Role | Typeface | Size and line height | Weight and width |
| --- | --- | --- | --- |
| The name | Antonio, black or white only, written "Rupa" | 28 px / 1 | 600 |
| Display | Anybody | `clamp(3.25rem, 9.5vw, 8.125rem)` / 0.98 | 800, width 50 to 150, set by the effect |
| Title | Anybody | `clamp(2rem, 3.6vw, 3.5rem)` / 0.95 | 750, width 85 |
| Heading | Anybody | 1.375rem / 1.15 | 700, width 95 |
| Body | Instrument Sans | 1.0625rem / 1.55 | 400 |
| Interface | Instrument Sans | 0.9375rem / 1.3 | 550 |
| Measure | Martian Mono | 0.75rem / 1.4 | 400, width 87.5, tabular figures |
| Prompt text | Martian Mono | 0.8125rem / 1.65 | 350, width 87.5 |

All are variable, under the OFL, and self-hosted. The display line breaks into two lines on the laptop, one per phrase on the tablet, and four on the phone. Its size stops at 8.125rem so that a visitor who zooms still gets it at 200%. In the laptop gallery it also gives way to a low window, `clamp(3.25rem, min(9.5vw, (40vh - 8.5rem) / 1.96), 8.125rem)`, so that its two lines and the tape end above the rail; at 1440×900 it is 114 px. Body lines run at most 65. Martian Mono is for things that are measured or copied, never for ornament.

## Layout and Spacing

Spacing follows a 4 px unit: 4, 8, 12, 16, 24, 32, 48, 72, 112. Corners: 2 px on controls and sheets, as cut cloth and paper are square; full rounding only on the hook of a hanger and on switches. No soft shadow in the drawn room; a hanging panel casts one flat, offset shape of `ink` at 10%, which moves with its swing.

### Gallery

- **Laptop.** The first screen is the whole gallery. The top bar is 64 px: the name on the left, search in the middle, the mode cord on the right. The display line stands top left over two lines. The rail crosses the full width at 40% of the height, never less than 16rem down, and lower where the headline and its tape reach further, as at a large text size; they never overlap. It runs past both edges. Panels are 300 by 400 px at 1440×900 and keep to 44% of the window's height, 28 px apart, so four and a half are in view and the bar below never leaves the screen. A bar at the bottom holds the filters, the count, the arrangement, and "Pick for me", with "Clear" by the count once a filter is chosen. The filters take two rows from 1360 px and three from 1280 px; from 1360 to 1439 px the labels stand closer, so that the counts of a full rail keep them on two; under 1280 px they take two rows, and the count, the arrangement, and "Pick for me" stand on a row of their own below them. The panels shrink to the room really left above the bar, whatever its height, down to 12rem; on a window too low for that, the page scrolls. The wall takes the room of the rail with five columns and scrolls down the page. Below: the three steps, then the footer.
- **Tablet.** The same, with panels of 360 by 480 px at 820×1180, so that two stand whole and a third shows its edge; the filters open as a sheet from the bottom; the wall has three columns. The panels shrink in the same way on a low window.
- **Phone.** The display line, then the rail with panels of 68% of the width (narrower on a low window or at 200% zoom, so that a panel is seen whole), one centred at a time and its neighbours showing. Search and filters are one bar fixed at the bottom. While the visitor types in the search, the field is let out across the bar with the number found on its upper edge; Enter puts the keyboard away. The wall has two columns.

### Fitting room

- **Laptop.** A 56 px bar: back to the rail, the theme's name and mood, view and width switches, "Full size", previous and next, and the mode cord. The frame fills the left; alterations stand on the right, 360 px wide, with the six settings, the reset, and a foot that is always in view. The foot is low, so that a 768 px window still shows two settings whole: "Copy prompt" over the full width, and one row under it with "Read prompt", "Download DESIGN.md", and "Copy link". Alterations come before the frame in the page's order, so that the keyboard reaches them first. The laptop view is a true 1440 px page, scaled to fit. The pattern sheet unrolls from the right edge over half of the frame, so a change is seen in both.
- **Tablet.** The frame on top, alterations below in two columns, the pattern sheet over the full width.
- **Phone.** The bar takes two rows; on a screen narrower than about 355 px it takes three, so that "Full size" stays on the screen. The frame fills the width in phone view. Alterations are a sheet at the bottom, 40% of the height, one setting at a time with six tabs ("Base tone" is "Tone" on its tab), so the frame stays in sight while a value changes. "Reset all" stands at the top of the sheet. "Copy prompt" is fixed under it, with "Read prompt" to its left and "Download DESIGN.md" and "Copy link" to its right, those three as icons. The pattern sheet is full screen.
- **Low window.** On a window lower than 576 px (a phone on its side, a page zoomed to twice its size; a large text size alone does not make a window low) the room scrolls; on a tablet or a phone the frame stops short of the head of the alterations, so that they are seen to be there.

Every feature is on all three devices.

## Interface Components

Every one has hover, focus, active, and disabled states. Focus is the running stitch (Effects) plus a solid 2 px `loden` outline, so it never depends on motion.

| Component | Variants and notes |
| --- | --- |
| Button | Main (`tape`, `ink` border), plain (`calico`, `edge` border), quiet (text with a stitch under it). At least 44 px high on touch. "Copy prompt" has the states ready, copying, copied, and refused |
| Panel | Hanger, two clips, still, name, mood; an "Altered" tag in `chalk` when the visitor has a fitting. Loading: plain calico cloth, already hanging |
| Mode cord | A pull cord with a small weight: Day, Evening, System; also a labelled button for keyboard and screen reader. Where its word would not fit in the top bar, a phone at a large text size, it keeps its sign and drops its word |
| Search field | Grows as a tape measure pulled out; shows the count as its reading; clear button |
| Filter | Cloth label, pressed or not, with its count; a label that would match nothing is disabled. Where the labels no longer fit beside each other, at a large text size too, the "Filters" button takes their place |
| Segmented switch | Landing or App screen, Laptop or Phone, Rail or Wall |
| Accent picker | A chalk block: a field of lightness and chroma, a hue strip, and a hex field. Arrow keys move both |
| Swatch options | Base tone: folded squares of cloth |
| Label options | Type: sewn labels, each set in its own pair |
| Tape slider | Corners, density, motion: a tape measure with 3 or 4 stops, each named |
| Lock | The setting closed with a cross stitch, and its reason in one sentence; a press on it is answered by "Sewn shut" sewn across the control |
| Pattern sheet | Dashed cut line around it, line numbers as measures, changed lines on a `chalk` fill, a list of its sections to jump by |
| Message | One line at the foot of the view, `ink` on `calico`; error with `pin` and a next step |
| Empty gallery | An empty rail, still swinging, with one sentence and "Clear search and filters" |
| Not found | The rail and one empty hanger that keeps swinging and can be flicked along the rail by pointer or touch (still under reduced motion), "This page does not exist.", "Nothing hangs at this address.", and "Back to the rail" |

## Motion

Motion is what people should remember of Rupa. It speaks with five gestures, each with one meaning, and nothing moves outside them:

| Gesture | Means | How |
| --- | --- | --- |
| **Swing** | It has weight | A damped spring on rotation about the point it hangs from: stiffness 90, damping 9, mass 1, at most 14 degrees |
| **Let out, take in** | It fits itself | The width axis of Anybody, 50 to 150, the line keeping its length |
| **Chalk** | Something was marked or measured | A line draws itself in its direction of travel, with a faint grain at its edge |
| **Stitch** | This is held | A running stitch, 8 px on and 5 px off, sewn along a path |
| **Cut** | It is done | A cut runs along the dashed line and the piece comes free |

| Duration | Value | For |
| --- | --- | --- |
| `press` | 120 ms | The answer to a press or a hover |
| `small` | 240 ms | A control, a stitch, a message |
| `sheet` | 480 ms | Sheets, chalk lines, filters |
| `scene` | 900 ms | Lifting a panel, the carry between rail and wall, the curtain, the cut |

| Curve | Value | For |
| --- | --- | --- |
| `settle` | `cubic-bezier(0.16, 1, 0.3, 1)` | Arriving |
| `gather` | `cubic-bezier(0.7, 0, 0.84, 0)` | Leaving |
| `shears` | `cubic-bezier(0.65, 0, 0.15, 1)` | Cutting, the curtain |

- Groups start 40 ms apart, never more than 400 ms in all.
- Every movement can be interrupted and goes on from where it is. No input waits for a movement to end.
- Only transforms and opacity move, with three exceptions the budget is made for: the width axis in the display line, the drawn lines, and the rail scene.
- Nothing loops beside a frame. In the gallery only one thing may move by itself: the rail, breathing under 1 degree until it is first touched.
- **Reduced motion.** Swing, width, travel, and curtain are gone; changes are a 120 ms fade; chalk lines and stitches appear whole; the rail moves by whole panels. Nothing is lost but the movement.

## Effects

| Effect | What the visitor sees | Where it is used | Settings | Tablet and phone |
| --- | --- | --- | --- | --- |
| Swinging rail | Themes hang as sheets of cloth from 3D metal hangers whose hooks slide along a 3D steel rail. Dragged or thrown, the hook leads, the hanger tips and turns on it, and the cloth lags behind, bends, and swings to rest, each panel a little after its neighbour; the pointer passing over one gives it a nudge | Gallery, rail | Throw with inertia; bend up to 18% of the width at full speed; the Swing gesture on the hanger, which also turns up to 10 degrees about its hook; 30 ms lag per panel; the flat shadow follows | The same, driven by the swipe. The phone draws three panels, and a device that is too slow keeps the drawn rail and gets rotation without the bend |
| Metal in the light | The rail and hangers are satin steel. Highlights run along them as they move and as the pointer passes, and the metal takes the light of the room: calico by Day, one warm lamp in the Evening | Gallery, rail | Roughness 0.35; reflections from a small light set made in code, no picture; the highlight follows the pointer within 400 px; the light changes with the pull cord, in `sheet` | The highlight follows the swipe |
| Drawn to real | At first the rail and hangers are a chalk drawing. At the visitor's first movement the drawing fills with light and turns into solid metal, and everything on it swings once | Gallery, once per visit | `scene`; the drawing and the metal share one outline, so nothing jumps | At the first touch or scroll |
| Let-out headline | "Try it on. Alter it. Take the pattern." Letters near the pointer let themselves out and the others take themselves in, while the line keeps its length | Gallery, display line | Width 50 to 150, reach 220 px, drawn in to 30% of a short line, spring as Swing. On arrival the line fits itself once, in `scene` | The tilt of the swipe on the rail drives it; at rest the three phrases take turns once |
| Tape measure | A yellow tape under the headline is pulled out to the pointer and shows its true distance in pixels; let go, it snaps back | Gallery, under the display line | Out with the pointer, back in `small` with one bounce at the end | Pulled by a finger; otherwise it lies at the width of the screen and shows it |
| Lift off the rail | The chosen panel leaves its clips, its hanger swings empty, and the cloth travels and grows until it is the frame of the fitting room. Going back, it hangs itself up again in its place | Between gallery and fitting room | `scene`, `settle`; the neighbours close the gap in `sheet` | The same |
| Theme beside | The room slides out and the previous or next theme's slides in from its side | Fitting room, previous and next | `sheet`, `shears` | The same |
| Curtain | Two halves of a loden curtain stand closed over the frame and draw aside in folds as soon as the theme is ready | Fitting room, on opening and when the view changes | `scene`, `shears`; opens on the frame's ready message; on a change of view it closes and opens in 600 ms in all | One half, drawn to the side |
| Chalk pass | When a setting changes, a chalk line runs once across the frame, and the theme is new behind it. Where the browser takes over 100 ms to start it twice in a row, the change is made at once and the line runs over it | Over the frame | `sheet`; while a slider or picker is being dragged it does not run and the change is direct | The same |
| Chalk mark | A small tailor's cross is drawn beside a setting that was changed, and beside each line it changed in the pattern sheet; on reset it is brushed off | Alterations, pattern sheet, "Altered" tag | Two strokes, `small`; brushed off with a short smear | The same |
| Running stitch | A stitch sews itself around what has focus and under what is selected; the seam of a lock is a cross stitch that tugs when it is tried; a try also sews crosses across the pressed control under the label "Sewn shut", lights the reason and brings it into view, all gone after 2.4 s (under reduced motion it stands whole, then fades) | Whole shell | `small`; a tug of 3 px, twice | On touch, for selection and locks |
| Rearranging | Searching or filtering: a panel that stays on its rail slides along it; one that changes rails is lifted off, hanger and all, and hung on the other from above; those that leave drop off their clips; those that return are hung up. Changing between rail and wall is a carry: the row in view, which both arrangements share, is unhooked, carried and hooked again in its order, larger or smaller as a whole; the rows below come off from the bottom up or are hung from the top down, and land with the same swing as the carried row; the more rows there are, the closer they follow, so that the whole stays within `scene`. No panel is stretched or flown across the others | Gallery | Search and filters: `sheet`, 25 ms apart, `settle`. Between rail and wall: `scene`, travel with `shears`. Lift of 40 px and drop with `gather` | The same, for the panels in view |
| Pick for me | The rail runs, slows like a wheel, and stops with one theme in the middle, which steps forward | Gallery | 1.6 s, ends in Swing; any input stops it | The same |
| Unrolling | The pattern sheet rolls out like paper, its curl running ahead of the text | Fitting room | `sheet`; the curl is a gradient and a scale | It comes up from the bottom |
| Cut the pattern | On "Copy prompt" shears run along the dashed line around the sheet; the piece comes free, folds twice, and slips into the button, which now says "Prompt copied". When the sheet is closed, the shears cut the whole foot of the alterations free, large enough to be seen, and it folds into the button | Fitting room | 900 ms, `shears`; the prompt is on the clipboard before the first frame of it | Around the button, 600 ms |
| Pull cord | Pulled, the cord stretches and swings, and the light of the whole room changes from the cord outward | Top bar, mode | The new mode opens as a circle from the cord in `sheet`; drag or press | The same, in the menu bar |
| Seam | A thread runs down through the three steps as the page is scrolled and sews each step's drawing together: a hanger, a chalk line, a cut pattern | Gallery, below the first screen | Tied to the scroll; the needle leads by 24 px | The same, along the left edge |

Beside these, the object of the theme in the frame is live; it belongs to the theme.

## Accessibility

- WCAG 2.2 level AA. Contrast as under Color.
- The gallery is a list of links in reading order. Arrow keys move along the rail and scroll the focused panel into the middle; Home and End go to its ends. The canvas is hidden from assistive technology.
- Every drag has another way: arrow keys, buttons, or a typed value.
- A changed setting is announced once ("Corners: round"). So is a copied prompt.
- The frame has a title that names the theme and the view. Focus moves into it only when the visitor goes there.
- Touch targets are at least 44 px. The page works at 200% zoom and at a width of 320 px.
- At a large default text size every control of the fitting room stays in the window: the bar wraps into rows, things to press grow only as far as their words need, the frame gives up height, and where the three smaller buttons of the foot would need rows of their own they keep their signs alone.

## Voice and Tone

A tailor who knows the trade and does not show off: short, concrete, a little dry. The workroom gives the words where they are clear at once; where they are not, the plain word wins. Buttons say what they do.

| Right | Wrong | Why |
| --- | --- | --- |
| Copy prompt | Take home your pattern | The main action is named plainly |
| Read prompt | Read pattern | What a visitor presses, copies, or is told about is the prompt; "pattern" is the image around it and heads the sheet, with "This is your prompt" beneath |
| Try it on. Alter it. Take the pattern. | Discover stunning themes for your next project | Ours, not everyone's |
| Prompt copied. Paste it into your coding agent. | Success! | Says what to do next |
| A module is cut square: a rounded corner would break the line it shares with the next. | This option is unavailable. | A lock gives its reason |
| Nothing on the rail fits that. | No results found | Same length, more character |
| Your browser would not let us copy. The text is selected: press Ctrl+C. | Clipboard error | Honest, with a way out |
