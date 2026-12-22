## Overview

A drive at night toward a setting sun. The page is what one sees through the windscreen: a sky, a sun cut into slices, a range drawn in light, a floor of lines running to meet the car, posts going by; in front of it, signs and panels, and at the foot a dashboard. The scene answers: the wheel turns the horizon, reading drives down the road, and the sun goes down as one goes. It is not a picture of a sunset behind a headline: if nothing answers the hand, it is wrong.

## Colors

- `ground`, `surface`, `sunken`: the night (or the pale day), its panels, and the wells in them.
- `accent` is the first tube: what may be pressed, what is chosen, and the first series. `series-2` is the second tube: what is measured, outlines of keys, posts, the underline of a link.
- `--synthwave-sky` and `--synthwave-dusk` run from the top of the sky to the horizon; `--synthwave-sun` and `--synthwave-flare` from the crown of the sun to its foot; `--synthwave-grid`, `--synthwave-floor`, `--synthwave-hill`, and `--synthwave-star` draw the rest of the scene.
- Words stand on `surface` or on the upper sky, in `ink`. One neon to a job; body text is never neon and never glows.

## Typography

A display face for the headline and section names; a sign face (`--synthwave-font-sign`) for small headings, figures, presets, and the dashboard, where digits must read at a glance; a plain body face for the rest.

## Layout

### The landing page

One scene, fixed behind the whole page, its horizon a little below the middle; everything else scrolls past it, centred on the vanishing point.

1. **The top.** A mast sending waves beside the name; three plain links.
2. **The road**, the first screen, symmetrical: the headline in two lines, the second in the accent, one sentence, two keys, and the object standing on the horizon before the sun, with a line that says how to drive.
3. **Down the road.** Highway signs, each on two posts, on alternate verges with the road showing between them; the name large, the hour at the foot where a sign gives its distance.
4. **The dial.** One wide car radio: a lit frequency scale with a needle, a row of level bars, a line saying what is on, and four presets.
5. **The request line.** A short form on the right verge; the headlights flash across the road when it is sent.
6. **Dawn.** A closing panel with half a sun coming up over it.

The dashboard stays along the foot of the screen: speed, distance, what is on air, and a steering wheel with its range. On a phone it is two rows, the wheel on the second, and the presets stand two by two.

### The application screen

The station's console, flat: no sun, no floor. Laptop (1024 up): a sunken column with the name, the places as numbered presets with the one in use lit, and the user. To the right the page's name over a two-colour rule, the date, a search field, and the main key; four figures, each with its share as a rev counter; a chart of two lines of light; a table under tabs set into one bar like radio bands. A plain footer.

Below 1024 the column lies across the top; below 1200 the figures stand two by two. On a phone each table row becomes a card with column names over the values.

## Elevation & Depth

Panels are flat with a thin edge. Light is depth: `shadow-control` is a soft glow round what is lit, `shadow-raised` a long fall under a sign, `shadow-floating` both, for the dialog, the radio, and the dashboard.

## Shapes

Plain rectangles with the corner tokens, and capsules for lamps and switches. Curves belong to the sun, the wheel, and the road's posts.

## Motion

Forward. Only `transform`, `translate`, `rotate`, `scale`, and `opacity` move in the scene.

- **The road runs** toward the driver and posts fly out of the vanishing point; both run at the needle's speed.
- **Driving.** Scrolling raises the speed, adds up the distance, and lowers the sun; let go and the needle falls back to cruising.
- **Steering.** The range, or a drag across the first screen, tilts and shifts the horizon, with far things moving less than near ones, and turns the wheel. A drag straightens when let go; the range stays where it is put.
- **Signs** start small near the vanishing point and grow out to their verge as they are reached.
- **On the air,** the level bars beat while a programme is tuned and lie flat on static.
- **Flashed,** the headlights blink twice, never more than three times a second.
- **On the application screen** the dialog and the toast pull in from the right.
- **Reduced motion:** nothing runs, flies, or blinks, and the sun holds until the dawn panel is reached, then is down at once, so one sun stands there, not two; the horizon still turns to the wheel, at once.

## Voice

A late-night presenter: close, calm, short sentences. Talk to someone who is driving: the road, the hour, the coffee. Keys say what happens: "Find a programme", "Flash your headlights". No hype, no exclamation marks.

## Components

### navigation
Numbered presets; the one in use has the accent's frame and glow.
### button
An outline in the second tube that lights under the pointer; the main action is filled with the accent.
### link
Underlined in the second tube, turning to the accent under the pointer.
### input
A sunken well with its label above. A fault tints it and writes the message below.
### select
As an input.
### checkbox
A small well with the corner tokens; ticked, a lit lamp in a ring.
### switch
A capsule track with a round knob; on, the track is lit in the accent and the knob stands to the right.
### tabs
One sunken bar holding them; the chosen one is filled with `ink`.
### figure
A flat panel: label, number in the sign face, note, and a segmented bar as long as its share.
### card
A flat panel with a thin edge, at the corner tokens.
### chart
Two smooth-jointed lines over faint rules, one in each tube, with a legend of two dashes.
### table
Plain and straight: faint rules, a second-tube rule under the head, no glow.
### status
A capsule with a lamp that glows in the status colour; what is done has its lamp steady and dull.
### dialog
A panel with an edge and a glow over a scrim, pulling in from the right.
### toast
A panel framed in the second tube at the lower right.
### empty state
A line drawing of a road running to where the sun was, a heading, a line, and a key.
### footer
One thin rule and a quiet line.

## The object

A beacon of bent neon: a pyramid of tube with rungs round it, turning slowly over the horizon and sending three rings out across the road. A press, or a change of programme, sends a brighter pulse. It is a button, so a keyboard can press it too.

To swap the shape, tell your agent: "Replace the body of shape() with (your shape): a list of straight runs of tube, each with from and to points and the tube it takes (main or echo), within about three units across. Keep finish() and mount()."

## Do's and Don'ts

- Do make the scene answer: scroll, wheel, drag, dial.
- Do put words on a panel wherever the scene passes behind them.
- Do keep one neon to a job, and the application screen flat.
- Don't glow body text or animate a large blur.
- Don't move the scene by anything but transforms and opacity.
- Don't copy any game, car, or logo of the era.

## Checks

- [ ] Do the floor and the posts run toward the viewer, faster while the page is scrolled?
- [ ] Does the sun sink as the page is read, and the needle fall back when the scrolling stops?
- [ ] Do the range and a drag on the first screen turn the horizon, and does a drag straighten when let go?
- [ ] Does the dial name a programme near its frequency and say static between two?
- [ ] Do the presets tune it, showing which one is on without colour alone?
- [ ] Is every word readable over the scene in light and dark tones?
- [ ] Is there no sideways scroll, and does the dashboard cover no control at the end of the page?
- [ ] Under reduced motion, does nothing move by itself while the wheel still steers?
