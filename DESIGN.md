# Design — Rupa

<!-- DESIGN owns the brand identity and the design system. It starts from the visual direction the PO picked among those the Tech Lead described in words, and what the PO approves in the application at staging is recorded here, so it always describes the application as it is. Machine-readable tokens may go in YAML frontmatter at the very top of this file, in the DESIGN.md format (https://github.com/google-labs-code/design.md). -->

This file describes the shell: Rupa's own interface. The themes in the gallery are its content; their directions are in [docs/research/theme-styles.md](docs/research/theme-styles.md) and in `content/themes/`. Terms follow [GLOSSARY.md](GLOSSARY.md).

## Brand Identity

### Name

**Rupa**, said "ROO-pah": form, appearance, in Indonesian and Sanskrit. It names what the application gives away. It is four letters, not an abbreviation, and easy to say in any language.

**Category: Theme Gallery.** The home page's title is `Rupa | Theme Gallery`; every other page puts its own name first, as in `Object Stage | Rupa` (`STACK.md`, Project conventions).

### Personality

- **Spacious.** It opens a room and lets the visitor move in it.
- **Alive.** Light, depth, and movement answer every gesture.
- **Precise.** Its own interface is small, thin, and exact, like the instruments beside a stage.
- **Plain-spoken.** Every word says what a thing does.
- **Modest beside the work.** The themes are the light in the room. Rupa is the room.

### Logo

`rupa_black.svg` on light backgrounds, `rupa_white.svg` on dark ones, supplied by the PO in the workspace's `logos/` folder and used as supplied. The mark is an R built of blocks on a grid of four by four with corners cut at 45 degrees; sizes that are a multiple of 4 px keep it sharp. The icons place `rupa_white.svg` on black.

## Theme and Art Direction

### Theme

**Room of light**, alone: a dark, deep space in which the moving themes are the only lamps. Each panel throws its colours on its neighbours and into the mist behind it. When the lights of the room itself are turned on (mode Light), it is a white studio: the same panels stand in soft, real shadows and tint the white around them.

### Art Direction

- **The work is the lamp.** Every colour in the room comes from the themes. The room itself is black or white, and its only accent is the colour of the theme in front, so the whole gallery changes as the visitor moves.
- **Depth is real.** Panels are thin slabs with an edge, standing on the inside of a wide curve around the visitor. What is far or to the side turns towards the visitor, dims, and sinks into the mist. The wall of panels goes on past every edge of the window; no floor and no band ends it.
- **The interface floats.** One capsule at the top, one dock at the bottom, both small, both out of the way until they are wanted. Only the footer's slim capsule stands beside them; nothing else lies over the room.
- **Pushed:** light, depth, the size of the panels, the flight into a theme. **Softened:** glass, which is the faint sheen of a slab's edge and never a surface to read on. **Left out:** decoration of Rupa's own, gradients that come from no theme, neon outlines, stars and particles, grain, and any colour that no theme gave.

It must not be mistaken for two of its own themes: Liquid Glass bends light through its surfaces, and Rupa's surfaces are solid; Object Stage lights one object, and Rupa has none.

The look stands near [bricelab.dev](https://www.bricelab.dev), [jesperlandberg.com](https://jesperlandberg.com), and, in mode Light, [laxspace.co](https://www.laxspace.co).

## Design Principles

1. **The themes are the show.** Whatever of Rupa is not needed now is small, dim, or gone.
2. **One space.** Gallery, search, and theme page are places in one room; the camera travels, and nothing is cut.
3. **Every action gets an answer** within 100 ms, and the larger the decision, the larger the answer.
4. **Nothing is lost by moving.** Going back always returns to the place that was left.
5. **Beauty never blocks.** No movement makes a visitor wait: each can be interrupted, and content is there before the effect is.

## Color

Black and white are the workspace's two. The other neutrals are drawn from them, so the room is faintly warm and no theme's colour is falsified.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `ground` | `oklch(0.93 0.012 85)` (white) | `oklch(0.17 0.008 50)` (black) | The room, the mist |
| `ink` | `oklch(0.17 0.008 50)` (black) | `oklch(0.93 0.012 85)` (white) | Text, icons, the main action's fill |
| `raised` | `oklch(0.97 0.006 85)` | `oklch(0.24 0.008 55)` | Navbar, dock, footer, menus, tooltips, sheets, fields: every surface of the shell, light in Light and dark in Dark |
| `ink-soft` | `oklch(0.43 0.012 60)` | `oklch(0.75 0.012 80)` | Secondary text |
| `line` | `oklch(0.84 0.012 85)` | `oklch(0.33 0.008 60)` | Dividers, decoration only |
| `edge` | `oklch(0.57 0.012 70)` | `oklch(0.58 0.01 70)` | Borders of controls |
| `lit` | `oklch(1 0 0 / 0.9)` | `oklch(1 0 0 / 0.24)` | The lit upper edge of a pane of glass, as of the footer |
| `danger` | `oklch(0.50 0.17 27)` | `oklch(0.74 0.14 27)` | Errors |
| `light` | the accent of the theme in front | the same | The tint of the mist, the thin line under the navbar's active control, the glow behind "Copy prompt". Never text, never a border that has to be seen |

- Every text pair reaches at least 4.5:1 (lowest: `danger` on `ground` in Light, 5.33:1) and every control border at least 3:1 (lowest: `edge` on `ground` in Light, 3.64:1).
- The room's `light` changes in the duration of the same name (Motion) when another theme comes to the front. Without a theme in front it is `ink` at 0.
- The main action is `ground` on `ink`. There is one per view.
- Hover moves the lightness of a token by 0.04, active by 0.08; disabled uses `ink-soft` on `raised`.
- Selection inside a control is a fill of `ink` at 12% and a 1.5 px `ink` border, so it is seen without colour.

## Typography

| Role | Typeface | Size and line height | Weight |
| --- | --- | --- | --- |
| The name | Antonio, black or white only, written "Rupa" | 20 px / 1 | 600 |
| Display | Instrument Sans | `clamp(2.75rem, 7vw, 6.5rem)` / 0.98, tracking -0.03em | 550 |
| Title | Instrument Sans | `clamp(1.5rem, 2.4vw, 2.25rem)` / 1.1, tracking -0.02em | 550 |
| Body | Instrument Sans | 1.0625rem / 1.55 | 400 |
| Interface | Instrument Sans | 0.9375rem / 1.3 | 500 |
| Label | Geist Mono | 0.75rem / 1.4 | 400, tabular figures. For figures and the kinds in a caption only: whatever has to be read to act, a group's heading included, is 14 px or more |

All are variable, under the OFL, and self-hosted. Geist Mono is for what is counted or named by kind: the number of results, the kinds under a panel's name, keys, and the prompt text when it is shown. No other text is set in it.

## Layout and Spacing

Spacing follows a 4 px unit: 4, 8, 12, 16, 24, 32, 48, 72, 112. Corners: full on the navbar, the dock, and their controls; 20 px on sheets and menus; 12 px on panels. Shadows exist only in mode Light and only under panels and floating bars.

### Gallery, canvas

- **Laptop.** The canvas is the whole window. At 1440×900 the panel in front is 720 by 450 px (16:10, the desktop preview), about 45 px from its neighbours, so that one stands whole, about 44% of the panel on each side of it is in view, and eight show around it. It takes half the window's width and at most half its height. Panels stand on the inside of a sphere, the sides of a row coming a quarter as near as a true one would bring them: away from the middle they turn towards the visitor by up to 22 degrees, dim to about 37% (64% in mode Light), and further out fade into the mist. The panel in front stands with its name in the middle of the window, clear of the navbar, and panels go on down to the lower edge. Name and kinds stand under the panel in front, and under the one that is pointed at.
- **Tablet.** The same, with panels of 70% of the window's width, three rows in view.
- **Phone.** Panels stand upright in the shape of a phone's screen, 9:16, and play the mobile preview: 65% of the width, its neighbours showing at all four edges. On a tablet and a phone the panel in front and its name stay clear of the footer: in a window too low for both, the panel is smaller.
- **Order.** The themes stand on a lattice that repeats in both directions with every row shifted, so that a theme never meets itself. The canvas opens on the first theme.
- **Search and filters.** Panels that match gather into a compact group around the middle, the canvas ends at its edges with a soft resistance, and the others go dark and fall back into the mist. The matches stay nearly evenly lit in flat rows at least 48 px apart; on a phone they stand two abreast, and up to four are whole. Up to 15 matches on a laptop and 12 on a tablet stand whole between the navbar and the line of the footer. Beyond that, as beyond four on a phone, the view starts at the first row, the lower edge cuts a row about half way down to show that more follow, and a drag or the wheel reaches the rest. Clearing brings the endless canvas back at the place it was left.

### Gallery, flat

Laptop three columns of desktop previews, tablet two, phone two of mobile previews; 32 px apart, 16 px on the phone; name and kinds under each. The page scrolls. It stands in the same room, without curve or mist, and only where the canvas cannot run (PRD, FR-03).

### Navbar

One capsule, floating 20 px under the top edge, in the middle. Its two forms:

| Form | Holds |
| --- | --- |
| **Small**, 44 px high | The logo and a search icon. While a search or a filter is on, the number found stands beside the search icon |
| **Open**, 56 px high | Four groups, a thin rule and 16 px on each side between them: logo and name; the search field; the filters, as words (Kind, Mood, Tone); the icons, without words ("Pick for me", "How it works", pause, mode) |

- It opens when the pointer comes within 24 px, when the keyboard's focus enters it, on a tap, and on the key `/`, which goes straight to the search. It shrinks 900 ms after the pointer or the focus has left, and at once when the canvas is dragged. It never shrinks while a menu is open or the search field holds the focus.
- On a laptop it is open on arrival and shrinks after 4 seconds or at the first movement of the canvas, so that a visitor knows what it holds. On a tablet and a phone it arrives small, because open it would cover the canvas.
- **Its ground is one piece** and lies under everything it holds, from end to end, at every pixel ratio (Windows at 125% and 150% among them). A thin layer is never stretched to make it: at 1.25 a layer one pixel wide reaches only four fifths of its way.
- **All sizes: a menu grows out of its button.** Kind, Mood, Tone, and the mode are buttons; each opens a menu of its own beside itself, as the dock's list of typefaces does: a panel of `raised` that begins as the button's own shape, grows from there to its full size while its rows come in, and draws itself back into the button. The navbar itself keeps its size. One menu taking another's place takes over its shape and travels to the new button. A filter's menu stays while labels are switched on and off, and its button carries the number chosen; the mode's holds Light, Dark, and System and closes with the choice. A press beside it, its button again, or Escape closes it. "How it works" is a menu like the others and does not dim the gallery.
- **Laptop.** All in one row; the menus open under it.
- **Tablet and phone.** Open, it is a small sheet of `raised` that grows out of the capsule: the search on top, then Kind, Mood, and Tone as three buttons in one row, then the icons in one row, the mode among them, each with its name under it. The menus open over the gallery, below their button and inside the window. A tap outside, or a drag, closes what was opened last; the tap does nothing else.

### Theme page

- **Laptop.** The theme fills the window. The dock floats 20 px above the lower edge, in the middle, 60 px high, in one row: back, the theme's name; "Demo", a page's window with a pointer in it, which is the landing page, and "Docs", an open book, as two icons side by side, with one mark that travels to the one in view; five palettes and the own colour; the pair in use, which opens the list of five above it; "Default look", "Pause"; all icons, whose names come on pointing and go with a press, until the pointer comes again; the main action; "Close the dock". The main action is a filled button with a copy sign and "Copy prompt". Its ground is one piece, as the navbar's. Closed, the dock draws together where it stands into a capsule of 44 px in the middle, which holds the palette in use and an arrow up; dock and capsule are one body, and nothing leaves it on the way. The capsule, or the key `H`, opens it again.
- **Tablet.** The same in two rows. A window narrower than 680 px and taller than 500 px takes the phone's form.
- **Phone.** The dock stands in two rows, about 116 px high: above, back, "Demo", "Docs", palette, type, "Default look", "Pause", and "Close the dock" as icons; below, "Copy prompt", as wide as the dock. A finger has no pointing, so after a press on "Demo" or "Docs" the page's name stands above the dock for about 1.5 seconds, in the place of the sentence after "Copy prompt". While the page is scrolled or pressed the dock draws together into one row, the icon of the page in view and "Copy prompt"; a tap on the icon opens it again. Nothing hides behind a further button. Palette and type open as a sheet of at most 40% of the height, so the theme stays in sight while it changes. On a phone lying on its side it is one row.
- **From one page of a theme to another** there is one movement, the same in every theme. The two lie side by side in the dock's order. The page in view slides aside by about 6% of the window and melts into the theme's ground; the new one, built before anything moves, comes the same way from the other side while the old one goes, about 700 ms together on `travel`, and the dock's mark runs with them. No light, dark, or empty moment lies between them: the theme's ground is under both all the time. Then the new page's contents appear in the theme's own manner. If the new page is not ready within 300 ms, the icon that was pressed says so by a line that fills under it, and the page in view stays usable. It can be turned back at any moment. Under reduced motion it is a fade of 120 ms.
- **The guide's contents** mark the section in view the same way in every theme, in the theme's own colours: its words strong and in full colour, the others dim, and one short thin line beside it that travels to the next. No box, no fill, no shift of the words. On a laptop they stand at the left, on a tablet and a phone in a bar at the top. They come into sight once the guide fills the window from its top. At the end of a guide they stand where they were, to the last entry: the list is cut from below as the page ends, and the current entry stays in sight.
- **From one section to another** the contents stay exactly where they are, on every screen; only the content beside or below them changes: on a laptop the old melts into the new in the same place; on a tablet and a phone the old fades out and the new fades in where it stood, about 400 ms together, over the theme's own ground. The page is never seen to move, and nothing flickers or settles once it can be seen. The heading of the section that was pressed always comes to rest at the top, 40 px below the window's upper edge on a laptop, in line with the first line of the contents, and 40 px below the contents bar on a tablet and a phone: in every theme, for every entry, the last ones too. Its divider lies just past that edge, on a laptop outside the window and elsewhere behind the bar, and nothing of it is seen. "Docs" in the dock leads to the guide's beginning, its title and then Colours, or to where it was left. The guide is one long page that can also be scrolled.
- **The guide has two dividers, in every theme,** each made of the theme's own material ([theme-styles.md](docs/research/theme-styles.md), What every theme has to reach): a thick one between one entry of the contents and the next (Radio, Switch), and a thin one between the parts of an entry, where it is a list or a set of groups: the rows of Typography, Spacing, and Motion, and the groups of Colours. A component's example and its states have none between them. The two are told apart at a glance, and no other line parts anything in a guide.
- A theme leaves room for the dock at the end of its page, so that nothing lies under it for good, and the guide's list of contents ends above it. In a window 640 px tall or more, what its first screen wants pressed is clear of the dock on arrival, and an object the theme is about stands whole above it; in a lower one both can be scrolled clear.

Every feature is on all three devices.

## Interface Components

The PO's choice of 2 January 2027 for Rupa's own components: they take their look from Rupa's theme, the Room of light, and they are **expressive**, so motion is part of the application's character, soft and never hurried (Motion). The components of a theme follow that theme.

Every one has hover, focus, active, and disabled states. Focus is a solid 2 px `ink` outline with a 2 px `ground` line around it, so it is seen on any theme; on a control filled with `ink` the `ground` line stands between the fill and the outline. Touch targets are at least 44 px.

| Component | Variants and notes |
| --- | --- |
| Button | Main (`ink` fill), plain (`raised`, `edge` border), quiet (text or icon alone, a fill of `ink` at 8% on hover). "Copy prompt" has the states ready, copying, copied, and refused |
| Panel | A link with its still, preview, name, and kinds. A small pencil beside the name, 14 px and without a box, says that the visitor has changed this theme's look, whatever was changed; it goes when the default look is back. Assistive technology hears "Changed by you". Loading: a dark slab with a slow sheen |
| Search field | Clear button, number found; Enter flies to the first result |
| Filter menu | Labels that can be on or off, each with its count; one that would match nothing is disabled |
| Footer | Version, "MIT licence", "GitHub", "Contact": small type of 14 px in `ink`, one row, a thin divider between each, on a slim capsule with the navbar's corners and shadow. Its ground is glass, clearly seen as such: the colours and the soft shapes of the panels move behind it as the room is dragged, while no word or name behind it can be read. What lies behind is blurred and its extremes are drawn together before `raised` goes over it, as thin as the words allow (about 35 to 45%), with a fine lit edge on top; every word on it keeps 4.5:1 over a white and over a black panel, in both modes. A browser that cannot blur, and a visitor who asks for less transparency, get `raised` whole. On a laptop it stands in the lower right corner, 20 px from both edges; on a tablet and a phone in the middle of the lower edge, 12 px above it and clear of the home bar. It lies over the panels and their names. The version reads "Rupa v1.0.0"; before the first release, "Rupa" and the commit; on staging after it, both. It never moves by itself, and it goes with the navbar on the way into a theme. No logo and no name, and no band along the floor |
| Mode menu | Light, Dark, System, each with its icon and name; the one in force is marked |
| Pause | Stops and starts every preview; states which it does. It stands on play when the previews wait: under reduced motion, on a device that saves data, and where the browser refuses to play by itself |
| Palette option | A disc of three segments: ground, ink, accent; its name on hover and focus |
| Own colour | A disc with a plus; opens a field of lightness and chroma, a hue strip, and a hex field. Arrow keys move both |
| Pair option | The theme's name set in the pair, with the names of both typefaces |
| Sheet | The dock's menus on a phone, and the prompt when the clipboard is refused |
| How it works | A menu of 340 px out of its button, on a phone inside the window: three steps, each a small moving drawing beside its title and one short sentence. The drawings are made of the logo's blocks, in `ink` with the one block that acts in `light`: a wall of panels is dragged until one stands in the middle; a panel changes its colours and its letter; the lines of a prompt close up into one block that goes into an agent's window. They play one after another while the menu is open; under reduced motion each stands at its end |
| Tooltip | The name of an icon, on pointing and on focus: one capsule that fits its words, 4 and 10 px around them, of `raised` with an edge of `line` and, in mode Light, a soft shadow. The same in the navbar, under the icon, and in the dock, over it. It goes with a press |
| Message | One line above the dock or under the navbar, gone after 4 seconds; an error stays and gives a next step |
| Nothing found | The dark room with one sentence and "Clear search and filters" |
| Not found | One dark panel standing in the room that lights up when it is pointed at or tapped, "This page does not exist.", and "Back to the gallery" |

### Icons

Every icon of Rupa's own interface, in the gallery, in the dock, and in the skeleton of a guide, is Lucide's, as the set draws it; only its size, its stroke, and its colour are set (the workspace's `STACK.md`, Quality bar, Icons). It is drawn at 20 px with a stroke that reads as 2 px, 14 px for the pencil, in `currentColor`. The family: search, clear and close, "Pick for me" (dice), "How it works" (a question mark in a circle), "Demo" (a window with a pointer in it) and "Docs" (an open book), play and pause, sun, moon, and monitor, back (an arrow to the left), the arrow of a menu, "Default look" (an arrow that turns back), copy, copied (a tick), plus, and the pencil of a changed theme. Each is recognised at once without its name.

An icon moves as a whole and never in parts, within `press` or `quick`: the arrow of a menu turns over, the dice turn, and where one icon takes another's place (pause and play, copy and copied, the three modes) the two melt into each other in the same place, with no empty moment between. Under reduced motion it changes at once.

The icons inside a theme, and in its prompt, are not Lucide's: each theme has its own, drawn in its manner. The PO decided so on 2 January 2027, because every theme has a personality of its own.

The GitHub mark, wherever it is shown, keeps its own shape and stands in Rupa's black or white; it takes no motion of its own.

## Motion

Four gestures, each with one meaning, and nothing moves outside them:

| Gesture | Means | How |
| --- | --- | --- |
| **Glide** | The visitor moves the room | The canvas follows the hand 1:1 and runs on with inertia; panels lag by depth, and the camera draws back by up to 8% at speed and returns at rest |
| **Light** | Something is chosen or let go | A panel brightens or dims, and the room follows |
| **Fly** | The visitor is taken somewhere | The camera travels on one curve, slow at both ends |
| **Breathe** | The interface makes room | The navbar and the dock grow and shrink as one body, their contents fading in as there is space |

| Duration | Value | For |
| --- | --- | --- |
| `press` | 160 ms | The answer to a press or a hover |
| `small` | 360 ms | A control, a message, a menu |
| `breathe` | 600 ms | Navbar, dock, sheets, and a menu that covers more than 15% of the window |
| `light` | 900 ms | Lighting and dimming, the room's colour, the mode |
| `dive` | 700 ms | Into a theme, until the dark is whole |
| `fly` | 1300 ms | To a result |

| Curve | Value | For |
| --- | --- | --- |
| `settle` | `cubic-bezier(0.35, 0.3, 0.1, 1)` | Arriving, breathing |
| `travel` | `cubic-bezier(0.6, 0, 0.25, 1)` | Flying |

- **Soft, not hurried.** The PO: "yang penting smooth, seamless, dan lembut (tidak terlalu cepat)" (what matters is smooth, seamless, and soft, not too fast). A movement starts within 100 ms of the press, is seen all the way, and comes to rest gently. What makes a movement look rushed is its top speed, not its length: no curve covers more than about a third of its way in the first fifth of its time, or runs at more than about three times its average speed.
- Every movement can be interrupted and goes on from where it is. No input waits for a movement to end.
- **Nothing blinks** (PRD, The theme). In the navbar and the dock the mark of a choice travels to the new one; a menu, a sheet, and the list of pairs grow out of the control that opens them and go back into it, and one that takes another's place takes over its shape; a label that changes gives way to the new one, and a width that would change with it moves or holds. Into a theme and out of it the light goes down and comes up again: one even dark over the whole window, softly closed and softly lifted, never a cut and never a part of the window left empty. A new look has no moment in the old type or without colour. Between two places within a page, the old one never goes before the new one is there: a dark or empty moment between them is a blink too.
- In the DOM, transforms, opacity, and clip-path move. The soft front of a change of mode is a mask that grows, because no transform makes a soft edge. A message's width and the width and height of the navbar's body also run, each out of the page's flow, and the colours of the dock's discs run. The rest is drawn by the canvas.
- Left alone for 6 seconds, the canvas drifts at 6 px a second until it is touched. The previews and this drift are the only movements without a cause, and "Pause" stops both.
- **Reduced motion.** The previews wait as stills for the pause switch. The canvas moves without inertia, drift, or tilt, a change of mode is a 120 ms fade, and the way into a theme is one to the dark and one from the dark to the settled page, without a zoom and without an opening movement. Nothing is lost but the movement.

## Effects

| Effect | What the visitor sees | Where it is used | Settings | Tablet and phone |
| --- | --- | --- | --- | --- |
| Endless canvas | Large slabs, each playing a theme, on the inside of a wide sphere that goes on in every direction. Dragged, the room turns around the visitor, near slabs faster than far ones | Gallery | Inertia as Glide; curve up to 22 degrees; slabs 12 px thick with a lit edge | Swipe in every direction; one slab whole at a time, settled into the middle at rest |
| Light from the work | Each preview throws its own moving colours on the slabs beside it and into the mist; the slab in front the most | Gallery | Colour sampled from the playing video at 8 by 5 points; reach one panel; a white or neutral picture throws 42% of the light of a saturated one, so that none washes the room out; in mode Light a tint of at most 12% under soft shadows | The mist takes the colour of the slab in front only |
| Lights on | The room is dark. The sentence stands in it, and the slabs light up one after another from the middle outward. At the first movement the sentence dissolves into light and the slab behind it comes to full brightness | Gallery, first visit | 1.5 s in all, 90 ms apart, each in `light`; until the sentence is gone, the slab directly behind it stays at 12%, so that its words do not show through, and the others at 30% | The same |
| Answer of a slab | The slab under the pointer brightens, turns up to 4 degrees towards the pointer, and comes 24 px nearer; its name and kinds appear | Gallery | `small`, `settle`; a sheen crosses its edge once | The slab in the middle is the one that answers |
| Gathering | On search and filters the slabs that match fly together, and the others go dark and sink into the mist | Gallery | `fly` for the first, 25 ms apart, at most 400 ms in all; a reader left below the new end of the flat page is carried up to it in `fly`, unless they scroll | The same |
| Pick for me | The room rushes past, slows like a wheel, and one slab stops in front and lights the room | Gallery | 1.6 s; any input stops it | The same |
| Into the theme | Like walking into a cinema. The slab that is pressed answers at once, lifts and lights up; then the camera goes to it, its preview playing and its neighbours moving with it, from whatever place it was pressed. Before that movement comes to rest the light goes down: one dark over the whole window, navbar and footer under it, in the theme's own dark tone (hue of the theme, lightness about 0.15, little chroma; from the look the visitor has chosen). Behind it the theme is built, and nobody sees it being built. As soon as it is whole the dark lifts and the theme plays its own opening movement from its first moment ([theme-styles.md](docs/research/theme-styles.md)): dark and opening are one movement. If the dark lasts more than a second, the theme's name comes softly in the middle with a thin line under it, along which a light travels; after ten seconds a way back to the gallery stands there too. Going back is the same reversed: the page dims, and the gallery comes out of the dark while the camera is already drawing back to where it was left. Turned back at any moment, it goes back from where it is. A swipe back that the browser draws itself shows the gallery at once | Between gallery and theme page | `dive`, `travel`, the dark closing in its second half; dark at least 200 ms; back 400 ms to the dark, then `light` with `settle` | The same |
| Breathing bar | The capsule swells to show its contents and draws itself in to give the room back; a menu does the same out of its button | Navbar, dock, their menus | `breathe`, `settle`, a small menu in `small`; contents fade in 30 ms apart; back a little shorter | The navbar grows into a small sheet |
| Lights of the room | Changing the mode turns the light of the whole room up or down: the new light spreads from the switch that was pressed, behind a soft front, as from a lamp, and shadows come and go with it. Words stay whole on both sides of the front; nowhere do they turn grey on grey | Everywhere | `light` | The same |
| New colours | A chosen palette or pair spreads over the theme from the dock upward | Theme page | `light`, a soft edge; with a new pair the edge is narrow, so that two typefaces are not read through each other; while the own colour is being dragged the change is direct | The same |
| Prompt taken | On "Copy prompt" the light of the theme runs once around the button and into it, and the label says "Copied". One sentence rises out of the dock and stands above it for about five seconds, longer while it is pointed at, then goes back into it: paste it into the coding agent, which fetches the rest from Rupa. It has the dock's ground and corners and is read out once | Dock | `light`; the prompt is on the clipboard before it starts | The same, on a phone as wide as the dock; under reduced motion it comes and goes at once |

A theme's own scene and motion belong to the theme. What makes a realistic scene look real, technique by technique, stands with the theme's direction in [docs/research/theme-styles.md](docs/research/theme-styles.md), and its settings in the theme's design document.

## Accessibility

- WCAG 2.2 level AA. Contrast as under Color.
- The gallery is a list of links in reading order, whatever the arrangement; the canvas is hidden from assistive technology. The arrow keys move the canvas by one panel and bring the focused one to the middle; Enter opens it; Escape goes back.
- Every drag has another way: arrow keys, buttons, or a typed value.
- Under forced colours every state a control can be in stays visible, in a theme as in the shell.
- "Pause" stops every movement that starts by itself. A theme's scene stops with it.
- What the shrunken navbar hides is reached by the keyboard without the pointer, in the same order as it is seen.
- The number of results, a changed palette or pair, and a copied prompt are announced once.
- The frame has a title that names the theme and the view.
- The page works at 200% zoom, at a large default text size, and at a width of 320 px.

## Voice and Tone

Short, concrete, friendly. Plain words for every control; no metaphor in a label.

| Right | Wrong | Why |
| --- | --- | --- |
| Pick a look. Your agent builds it. | Discover stunning themes for your next project | The opening sentence: it says what Rupa is for |
| 10 living themes. Open one, make it yours, copy the prompt. (The number is counted from the gallery.) | Unleash your creativity | The line under it: what to do |
| The first themes are on their way. | Nothing here yet | The line under the sentence while the gallery holds no theme |
| Copy prompt | Get started | The main action is named plainly |
| Components | Explore the system | Names what is there |
| Prompt copied. Paste it into your coding agent. | Success! | Says what to do next |
| No theme fits that yet. | No results found | Same length, more human |
| Your browser would not let us copy. The text is selected: copy it. | Clipboard error | Honest, with a way out on every device |
