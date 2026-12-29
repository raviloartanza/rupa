## Overview

A screen is a poster made of one enormous word, and the word is alive. Type and lines alone: no picture, no shadow, no rounded box, no icon where a word or a figure does it. Very large against very small.

## Colors

Paper, ink, and one loud colour, each a whole field. A view takes one field, `ground`, `accent`, or `ink`, and everything on it is its one contrasting colour. Depth is never a tint.

## Typography

One variable face does the work, very light beside very heavy and very narrow beside very wide in the same line. The word, figures, controls, a list's names, and a dialog's title are in capitals in it, other headings as written; running text is small and quiet. Figures that line up are `tabular-nums`.

## Layout

**The grid** is twelve columns on a wide screen, six on a tablet, four on a phone, with `--kinetic-type-gutter` between. A thick rule (`--kinetic-type-rule`) says where a thing begins; faint column lines show only behind the word. No card has a box.

**The word** says what the view is about, in three to nine characters; a figure is a word too (`2027`, `128`), and one of one or two digits takes its noun into the word (`12 DUE`); thousands take a thin space (U+2009), with no comma and no cents, which would hang under the box. Pick the one noun or number the owner would shout: the name of the section, the state of the day, the count that matters. It fills its box edge to edge: `.sheet > h2.word[data-word]`, its text for assistive technology in `span.sr` and the `svg.stand-in` that shows before the script. `--word-lines` splits it over lines, `--word-turn: 1` stands it up to run from the lower edge, `--word-climb: a b` makes it rise from `a` of the box's height at the left by `b` to the right.

**The first screen** is window-high: a mast (the name, the views as a segmented control whose bar rests on the mast's rule, one count at the right), the word, the content hung on the grid from its own rules, and at the foot a running line of small capitals. Views are compositions of the same parts, no two alike: the word across with four columns under it; the word climbing with each column hung on a step above it; the word on two lines with a list at its side. Phone: the sheet runs longer than the window: the word takes most of the window, on two or three lines or stood up beside the list, what hangs from the grid follows, and the running line ends it. The mast stays (`.masthead[data-stays]`, one in each sheet and further screen): drawn up to its views once scrolled, always the field under it. A main view is a sheet: a fourth or fifth finds its own composition from the same parts (`data-layout`), and two sheets may share a field when they are not neighbours.

**Further down**, a few screens where type shows what the thing is. One is a card (`.proof[data-proof]`) of sheets, turned at a press by setting its `data-at`. A title sets itself line by line, each line a `.word`. A count is a ruled column of figures, each as wide and heavy as it is large, the sum enormous under it. Each screen has `data-through`; the script keeps `--through` on it, 0 to 1 as it comes up the window, and the style sheet draws with that, so the scroll drives and is never taken over. Asked for no story, leave them out.

**A screen people work at all day** (a table with filters, a form, settings) is no sheet. It keeps the grid and the rules and takes one `h2.word` by itself as its head, about a fifth of the window high, the figure it counts or its name, so that its first rows stand on the first screen, under a thick rule. It and the poster cross over inside `move()`. What the project filters or searches by, and nothing it does not, stands in one ruled row: a segmented control, a search, a select. A list beside a form is seven and five columns, one under the other on a phone. Figures side by side hang on columns, each with a small label, then the table. Messages stack in `.messages`, fixed at the foot of the window, at its right on a wide screen. A stepper is a segmented control of numbered words. A date is picked in a `details.menu` of seven columns of figures, 44 px each, as wide as the window under 360 px. An empty part is the large thin nought.

## Elevation & Depth

None. What lies over the page, a menu or a dialog, is told by a thick rule and the scrim.

## Shapes

Right angles and rules: a thick one heads, a hair one separates, a double or broken one marks. The only circle is a radio.

## Motion

Soft, never hurried, on a beat of two a second: large things take two beats (`--duration-move`), small ones one (`--duration-quick`), a press is answered at once. Curves ease at both ends and nothing bounces or blinks. The mark of a choice travels.

The word is never at rest: a slow wave of weight and width runs through it, so that a light letter stands beside a heavy one at every moment. A pointer or a finger widens and weighs down the letter under it and thins its neighbours; scrolling thins the whole word. Another view (`data-to`) turns the poster: the colour runs in down the columns, every letter in turn thins to a hairline, travels, and opens as the letter of its place in the new word, a letter too many closing into its line and a new one opening out of one; the lines of the new view set themselves once no letter lies on them. It can turn back midway. A lone word takes a new `data-word` the same way. A word typed into a field takes `data-typed`, and `data-word` at each input: only what the face draws, a word of its own while empty. Its letters go straight. Reduced motion: the word stands, and a view is simply there.

Opening: the paper and the lines of text stand at once; then the word is set column by column, each letter rising from its line as a hairline and taking its weight on the beat, in about a second. It plays once, on the first `start()`, as soon as the face has arrived, and whatever is pressed or pointed at meanwhile turns it into the next movement.

`mount` wires every `data-` hook by itself, what stands there and what is added later, so a framework only renders the markup and keeps its state. Put `data-own` around what your own code answers: there the script leaves presses, keys, and input alone, and its bars and word still follow your `aria-` attributes, `data-at`, and `data-word`. A slider's `output` and the figures in a `.progress` are the script's to write: render them empty, or leave them alone. A tab does not cross over: the page left goes at once, and the next sets itself from the left.

Give the page one control, a word, that rests what moves by itself and lets it go again: it calls the script's `stop()` and `start()` and sets `data-paused` on the root, under which endless animations pause. A press still turns a view while all else rests.

## Voice

Short, declarative, in the present: a poster, not a manual. A wrong step says what to do.

## Components

### Button

A word on a rule that widens under the pointer; `data-label` holds its room. The main one is printed in reverse.

### Link

A hair rule that thickens; the current page is printed in reverse.

### Segmented control

Words in a row, the chosen one heavy and wide, the bar travelling.

### Dropdown menu

The word's plus turns to a cross; choices are ruled rows.

### Input

Large letters on a rule that doubles while written. A wrong one takes `aria-invalid`, and `span.error` under it says what to enter.

### Textarea

Ruled lines.

### Search

The word FIND leads the line and breathes while it looks; `×` empties it and hides on `:placeholder-shown`, so give a placeholder.

### Select

The choice on a rule, the others in a ruled column.

### Checkbox

A ruled square inked with a cross; its words turn heavy.

### Radio

A ring that takes a full point.

### Switch

Two words, Off and On: the one in force is heavy and wide, a bar under it.

### Slider

A hair rule with a type slug; the figure gains weight and width as it grows.

### Navigation

Words in a row, the current one widest.

### Tabs

Words over a rule; the page sets itself from the left.

### Accordion

Ruled questions, a plus that turns.

### Card

A thick rule, a number as tall as the card bears, words under it.

### List

Ruled rows with a large figure at the head. An action stands beside its entry: `.list > .row > a.entry + button.button`.

### Table

Ruled columns, small capital heads, a selected row in reverse. It stands in a named `.table-wrap[role=region][tabindex=0]`, which scrolls a wide one.

### Badge

A word in a box of rules: inked, broken, or doubled says which.

### Avatar

Initials as large as their square.

### Tooltip

A reversed note that sets itself over the word.

### Dialog

A sheet under a very thick rule, one question large.

### Message

A ruled band with its first word heavy. `hidden` runs it out to the right. `[data-dismiss]` then slides the rest into its room: drop it from your state no sooner than `--duration-move` after. Under `data-own`, set `hidden`, and on its `opacity` `transitionend` remove it inside `move()`.

### Progress and loading

A number that fills its column as far as the thing is done, `--value` 0 to 1.

### Empty state

A large thin nought, what is missing, one action.

## Do's and Don'ts

- Do let one word be enormous and the rest small; do cut a word rather than shrink it.
- Do keep the letters fitted edge to edge and the grid visible in the rules.
- Don't add shadows, gradients, pictures, or round corners, or colour a part of one view differently.
- Don't animate anything that nobody asked for besides the word and the running line.

## Checks

- [ ] Does one word fill its view edge to edge, a light letter beside a heavy one at every moment?
- [ ] Does a pointer or a finger move the letters while the page still scrolls under it?
- [ ] Does turning a view keep every line readable, the colour running down the columns?
- [ ] Is every control a word or a figure and a rule, and the main one printed in reverse?
- [ ] Under reduced motion, does the word stand still in full?
- [ ] Can the visitor stop what moves by itself, and start it again?
