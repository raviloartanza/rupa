## Overview

Flat paint, thick borders, one hard shadow, and weight. Every part of the page is a block that stands a little off the paper: it rises when it is pointed at, sinks into its own shadow when it is pressed, and shoves the blocks beside it. Loud, blunt, and funny, the manner of a sandwich counter that will not do half portions. Not the usual yellow box with a black shadow and nothing to do: the colours come in pairs that change with the tone, the blocks are never quite straight, and everything that looks like it can be pushed can be.

## Colors

- `ground` is the paper, `surface` a plain block, `sunken` a bin that is used up and the side of the application.
- `edge` draws every border. `shadow` is the hard shadow: the colour of the ink on a light ground, a loud colour of its own in the dark, where a black one would be lost.
- `--neobrutalism-block-a` and `--neobrutalism-block-b` are the two block colours of the tone, with `--neobrutalism-on-block` for the lettering on either. `accent` with `on-accent` is the third block: the main action, one slab of the headline, one figure.
- `ink` as a fill, with `ground` as its lettering, is what is chosen: the current place, the open tab, the head of the table.

## Typography

One heavy face for everything that shouts (the headline, titles, names, figures) and one plain face for everything that is read, never lighter than medium. Headlines are very large and set tight. Small lettering is bold rather than grey: hierarchy comes from size and weight, not from fading.

## Layout

### The landing page

Blocks on paper, in one column of `layout-width`, each with air around it:

1. **The masthead.** The name as a tilted block, then three raised keys, the last filled with the accent.
2. **The first view.** Left, the headline as four blocks stacked and set in further each time, each a different colour and a little askew; a paragraph; two keys. Right, the object on a large block with a hard shadow, and a sticker under it that dares the visitor to prod it.
3. **A band of words** across the whole page, ink on paper reversed, tilted, between two thick lines.
4. **The counter.** Left, six bins two by two, each a block in its own colour. Right, held in view as the page scrolls, the sandwich piled layer by layer between two slices on a thick counter line, and under it the height, the weight, the price, and a verdict.
5. **The rules** as a staircase: four numbered blocks, each set in further than the one above, each with a key that argues. Under them one very large block that says not to push it.
6. **The order**, one block holding a name, a time, and a key, and the answer under them.
7. **The foot:** a line of small lettering, then the name as wide as the page.

Below 900 everything stands in one column and the sandwich no longer stays in view. On a phone the name takes a whole line with the three keys sharing the next, the two keys of the first view take a line each, and the stairs step less.

### The application screen

Laptop (1024 up): a column at the left on the sunken tone, holding a star and the name, the places as raised keys with the current one pressed in and filled with ink, a sticker, and the user. To its right the title as a tilted block with the date, a search field and the main key; then each part under its name in a reversed block: four figures as blocks of different colours, none quite straight; a chart of bordered bars; the table in a thick frame with a reversed head. A footer under a thick line.

Below 1024 the column lies across the top; below 1100 the figures stand two by two. On a phone each table row becomes a small block with its column names over the values.

## Elevation & Depth

One step, hard-edged. A block stands `--neobrutalism-drop` off the page and its shadow is solid, with no blur: `shadow-control` for keys, `shadow-raised` for blocks, `shadow-floating`, twice as far, for what lies over the page. Pressed or chosen, a block moves down and to the right by the drop and its shadow goes. There is no soft shadow and no gradient anywhere.

## Shapes

Rectangles with thick borders, at the corner tokens: sawn square, sanded, or chunky. Things meant to look stuck on are tilted a degree or two. A nine-pointed star is the one odd shape: the object, the mark beside the name, and the picture of an empty list.

## Motion

Weight, and nothing else. Only `translate`, `rotate`, and `scale` move, so nothing is laid out again.

- **A press sinks and shoves.** The pressed block drops into its shadow in `duration-press`; its neighbours are pushed straight away from it, the nearest hardest, and spring back over `duration-move` on `ease-spring`.
- **Blocks arrive by falling.** The headline slams down block after block at the first paint; a block marked `data-thud` hangs a little above its place until it is half in view, then drops.
- **A layer lands** on the sandwich from above each time one is added.
- **The forbidden key** shoves every block on the page at once.
- **The band of words** moves only while the page is scrolled, a jolt at a time.
- **On the application screen** the figures and bars drop and rise once, the dialog falls onto the desk, and the menu and tabs shove each other.
- **Reduced motion:** everything is in its place from the start; a press changes state and nothing travels.

## Voice

Blunt, short, and dry. Orders, not invitations: "Pile it up", "Shout your order". Jokes are told with a straight face and never twice. Sentences under ten words where they can be. No exclamation marks: the type shouts, the words do not have to.

## Components

### navigation
A column of raised keys, each with a small coloured square. The current one is pressed in and filled with ink. On a narrow screen it lies across the top, without the squares.
### button
A thick border and a hard shadow. It rises under the pointer and sinks flat when pressed. The main action is filled with the accent. A quiet one has no shadow until it moves.
### link
Underlined with the border's thickness; under the pointer it becomes a block of the second colour.
### input
A thick box, its label in bold above. It takes a shadow while it is written in. A fault fills it with the danger tint and puts the message in a block of the same.
### select
As an input.
### checkbox
A large bordered square. Ticked, an ink check springs into it.
### switch
A thick slot with a solid square knob; on, the slot fills with ink and the knob, now pale, stands to the right.
### tabs
Separate raised keys; the chosen one is pressed in and filled with ink.
### figure
A block in one of the four fills, a little askew: its label, the number very large, its note, and a bordered meter filled as far as its share.
### card
A thick border, the surface tone, and a hard shadow.
### chart
Bordered bars in pairs standing on a thick line: one filled with the accent, one striped in the second block colour.
### table
A thick frame with a shadow. The head is reversed, the sorted column a block of the accent with a triangle. Rules are as thick as the borders. A selected row is filled with the first block colour.
### status
A sticker in the status colour and its tint, with a solid shape of its own: square, triangle, diamond, circle.
### dialog
One big block with a double border that falls onto the page, its head over a strip of hazard stripes.
### toast
A block of the first colour that falls in at the lower right.
### empty state
A block with a very large star, a heading, a line, and a key.
### footer
A line of bold small lettering under a thick rule.

## The object

A fat nine-pointed star sawn from a block: flat paint, a thick outline along every edge, its own hard shadow behind it, and a face made of two dots and a curve. It tilts to look where the pointer is. A press squashes it, shuts its eyes, opens its mouth, and turns it on by one point. It is a button, so a keyboard can work it too.

To swap the shape, tell your agent: "Replace the body of shape() with (your shape): a list of parts, each with its geometry and the name of its material (face, side, line, ink, or shade), within about four units across. Give the face parts the names eye, smile, and gasp, or take the face out of mount(). Keep finish() and mount()."

## Do's and Don'ts

- Do give every block that can be pushed a press that sinks it, and neighbours that move.
- Do keep borders thick and shadows solid, one drop away.
- Do tilt what is stuck on, by a degree or two, and keep text blocks readable.
- Don't blur anything: no soft shadow, no gradient, no glass.
- Don't animate size or position in a way that moves the layout.
- Don't fade small text to make it quieter.

## Checks

- [ ] Does every border have the same thickness, and every shadow a hard edge?
- [ ] Does a pressed key sink into its shadow, and do its neighbours move and come back?
- [ ] Do the headline's blocks land one after another at the first paint?
- [ ] Is what is chosen filled with ink and pressed in, in both tones?
- [ ] Do the block colours change with the base tone, and stay readable?
- [ ] Is there no sideways scroll on a phone, though blocks are tilted?
- [ ] Does the chart tell its two series apart without colour, by fill and by stripes?
- [ ] Does every key that changes something work from the keyboard, with the same shove?
- [ ] Under reduced motion, is everything in place at once and nothing moving?
