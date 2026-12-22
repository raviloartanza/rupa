## Overview

A two-colour print run: two transparent inks on uncoated paper, one drum after the other, a hair out of register, and where they cross a third colour that was never chosen. Loud, warm, and handmade, the voice of a poster wheat-pasted on a wall for a thing worth going to. Not a flat illustration with a grain filter over it: the paper is clean and the flecks are in the ink. Not a scrapbook either: nothing is cut out, taped, tilted, shadowed, or lifted. It is one flat sheet.

## Colors

- `ground` is the paper, `surface` a clean sheet laid on it, `sunken` the inside of a field.
- The first drum's ink is `accent`; the second's is `series-2`. Every large shape is one of the two.
- Where they cross, `--risograph-blend` mixes them into the third colour: it multiplies on light paper and screens on black card. Set it on the layer that lies above, never by choosing a third colour by hand.
- `ink` is the one dark ink of running text. A heading may instead be struck by both drums.
- `on-accent` is the paper showing through a solid of the first ink.

## Typography

Headings are large, in capitals, and set tight; they are art as much as words. A heading that both drums print is written twice, its own text in the second ink and the same text over it in the first, `--risograph-slip` off, so the fringes show each ink and the body of the letter shows their overprint. Running text is one ink, in the body face, never offset and never grained.

## Layout

### The landing page

One printed job on a sheet `--layout-width` wide, with a printer's target at its head and colour bars at its foot. No cards, no boxes, no rules between parts: shape and size do the separating.

1. **The poster.** Left, a headline of three lines that fills half the screen, one paragraph, two keys, and one line of practical facts, with a colour bar under them. Right, the object, printed over a solid circle of the first ink at its upper right and a half-disc of stripes in the second ink rising from below, so that the three cross.
2. **The programme.** Dates as huge numerals in the second ink, each with a shape of the first run over it: a slash, a ring, a half disc, an arch. Two columns, the right one set lower by `--space-xl`, each numeral beside its title, a sentence, and a key that goes to the press and prints that night.
3. **The press.** Left, the choices: which night, which drums run, how far they slip, and a key that pulls a print. Right, the sheet itself, three by four, each drum's shapes and word on a layer of its own: the night's word at the foot, the club's name and the date at the head, and the night's sky between, a streak, a disc with four moons, a half moon, or an arch with a belt of three. One night is chosen at a time, and the programme, the press, and the request all hold it.
4. **The request.** A large heading and two fields with a key under them; beside them a ticket with a dashed cutting line, set a little askew, that prints as the form is filled in: the chosen night's number under its own shape, the name struck by both drums, and the event and its time. It adds nothing the form does not say, so it is hidden from a screen reader.
5. **The colophon.** A heavy rule of the second ink, the two overlapping circles, two lines of text, and a link back.

Held upright, the poster takes only the height it needs, so the programme shows below it. Below 1100 the programme is one column and every other date steps in from the left. Below 900 the poster stacks, words over art, the press stacks, and the ticket goes under the form. On a phone each key takes a whole line and nothing is offset sideways.

### The application screen

Laptop: a spine down the left printed solid in the first ink, holding the two circles on a paper label beside the name, the places set large in the display face, a colour bar on a label of its own, and the user. The current place is a knock-out: paper-coloured ground, ink-coloured words. Beside it, on bare paper: the title struck large, the date, search, a printer's target, and the main key; then four figures side by side, each a label with a halftone shape at its right, a big numeral, and a tint bar for its share; the chart, its two series overlapping by half a bar; and the table between two heavy rules.

Below 1024 the spine lies across the top; below 1100 the figures stand two by two. On a phone each row becomes a small block with its column names in it.

## Elevation & Depth

None. A print is flat. The one thing that seems to stand out is a layer of the second ink that has slipped out from under a key, a dialog, or a toast: it is misregistration, not a shadow, and it is never blurred.

## Shapes

Big plain geometry: circles, half discs, rings, arches, slanted bars, stripes, and halftone dots. Shapes overlap each other and the object; words overlap nothing but their own second printing. Corners follow the corner tokens: guillotined, die cut, or punched round. Grain is flecks of paper colour inside solid ink, from two small dot patterns at different spacings.

## Motion

The drums run, one and then the other. Nothing fades.

- **The press run.** On load the second ink is wiped across the headline and the stripes from left to right over `duration-scene`; `duration-move` later the first follows over the headline and the circle, and slides into place a little past its mark and back.
- **Registration.** The mouse pushes the second drum: it drifts up to `--risograph-slip` either way of its mark and settles on a loose spring. A quick scroll or swipe nudges it too.
- **Reached parts.** A date or heading below the window stays blank until a third of its block shows, then is struck: second ink, first ink.
- **Keys.** Pointed at, a layer of the other ink slips out from under; pressed, the key moves onto it and the two are in register.
- **A pull** feeds a fresh sheet: a roller crosses it once for each drum, and each drum's layer appears behind it.
- **The application** runs its bars up once, the second series `duration-move` after the first.
- **Reduced motion:** both inks are there from the start, a hair apart, and nothing moves.

## Voice

Like a good flyer: short, direct, warm, and specific about place and time. Imperatives that invite, not sell. One exclamation is one too many. Numbers are printed as numerals, large where they matter.

## Components

### navigation
The spine: solid first ink with paper-coloured words in the display face. The current place is knocked out to a paper ground with its mark filled.
### button
An outline in the second ink, the label in one ink. The main action is solid first ink with a layer of the second already showing under it. Hover slips a layer out further; press brings it home.
### link
Underlined thick in the first ink, the underline moving up and turning to the second under the pointer.
### input
A tinted field on a ruled line of ink, its label bold above it.
### select
As an input.
### checkbox
A square outline; ticked, filled with the second ink inside a margin of paper.
### switch
An outlined track with a round dot of ink; on, the track fills with the second ink and the dot turns to paper and slides right.
### tabs
Words in a row; the chosen one is a solid block of ink with paper-coloured words.
### figure
No box. A label, a huge numeral in the second ink, a note, and a tint bar as long as the share; a halftone circle, diamond, triangle, or half disc, inks alternating, at the label's right, never touching the numeral.
### card
As a figure: paper, type, and one shape.
### chart
Solid bars of the two inks, each pair overlapping by half so that a third colour shows where they share the ground.
### table
Plain: a heavy rule above and below, a ruled head, hairlines between rows, numbers ranged right. The sorted column's head is a solid block of ink.
### status
A tinted capsule with its word and a printed mark: one dot, a dot and a ring, a square, a tick.
### dialog
A clean sheet with a ruled edge and a layer of the second ink slipped out from under it, its title struck, a colour bar under the title.
### toast
A solid strip of ink with paper-coloured words and the same slipped layer.
### empty state
Two large circles that cross, a heading, a sentence, and a key, inside a dashed rule.
### footer
A heavy rule of the second ink and one line.

## The object

A ringed planet, printed: two halftone screens at different angles, one in each drum's ink, the second a few pixels off the first, so the shaded side shows the third colour and the edges show each ink alone. The ring adds its own ink where it crosses the planet. It turns slowly, a drag spins it, the mouse slips the drums, and a press prints it again, one drum and then the other. It is a button, so a keyboard can work it, and it is blended over the shapes behind it like any other layer of ink.

To swap the shape, tell your agent: "Replace the body of shape() with (your shape): a body and a band, two geometries within about two units of the middle; finish() prints the body from its normals and the band from its distance to the axis. Keep finish() and mount()."

## Do's and Don'ts

- Do use two inks and the paper, and let their overlap make every other colour.
- Do keep running text in one dark ink, clean and in register.
- Do print big: one numeral, circle, or headline that fills the eye.
- Don't add shadows, gradients, borders around blocks, or blur.
- Don't lay grain over the whole page: flecks belong inside solid ink.
- Don't pick a third colour by hand or tint text to imitate the overlap.
- Don't tape, tear, or tilt anything.

## Checks

- [ ] Are there only two inks besides the text ink, the first of them the accent?
- [ ] Where the two inks cross, does a third colour appear by blending, on light paper and on black card?
- [ ] Does a night chosen anywhere print its own sheet?
- [ ] Are the big headings printed twice, a few pixels out of register, with their text readable?
- [ ] Is the paper clean, with flecks only inside solid ink?
- [ ] On load, does one ink arrive before the other?
- [ ] Does the registration follow the mouse and settle back?
- [ ] Is there no card, box shadow, tilt, or tape anywhere?
- [ ] Is running text one ink, never offset?
- [ ] Under reduced motion, are both inks there at once and nothing moving?
