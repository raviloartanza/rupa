# The themes

The directions of the themes, from [current-styles.md](current-styles.md), which holds the evidence for each style. A direction says what a theme is; its design document in `content/themes/` says how it is built. `v1.0.0` opens with ten, chosen with the PO on 27 December 2026 because they are the most unlike one another and have the strongest character; five more follow after it, one by one ([Later](#later)). The Tech Lead writes a direction, the PO reads a short summary of it before the theme is built and may change anything. The themes of the first build, and those that were swapped out, are in the git history.

## What every theme has to reach

The first build missed for four reasons, in the PO's judgement: its 3D was small and boxed, its illustration flat, its pages still until touched, and part of its styles not modern. So each theme meets these, and the three pilots, all approved by the PO, set the mark for the others:

1. **An application within the application.** An invented product with a name, a purpose, and a voice; the hero does a real task of it. Nothing on the page reads as a template's filler.
2. **The scene is the page.** Where a theme has 3D it fills the first screen and stands in a place with its own light, behind the text. It is never a box beside a headline, and no letter is ever covered by it.
3. **Material and light first.** One light that means something, real roughness and reflection, contact shadows, depth of field where the style bears it. A plain shaded shape on a gradient fails.
4. **Alive from the first second,** and answering: something moves by itself, the pointer or the finger is felt within 100 ms, and the scroll is the camera. The one or two screens after the hero are unlike each other, and at least one of them is there to be played with, not only scrolled through. The pointer is answered at every level of light, and the words on a control that lights up stay at 4.5:1 with any own colour.
5. **One idea nobody else has,** which a person would describe to a friend in one sentence.
6. **Sharp and smooth.** NFR-03 on a laptop and a phone. What a picture costs is looked for before anything is given up: what does not move is drawn once, what is far off is drawn small. The object the theme is about has clean edges and the screen's own resolution; each direction with a scene says what goes first and what goes last on a weak device. The mark on the PO's laptop, a processor's own graphics: at most 12 ms of the card for a frame in its full form ([frame-times.md](frame-times.md)).
7. **Unlike the others.** No other theme in the gallery has its material, its composition, or its motion, and none comes near it in its look. The PO: "setiap tema harus memiliki personalitynya tersendiri jadi ga boleh yang lumayan mirip dari segi visualnya (misal: glassmorphism dan liquid glass)" (every theme has a personality of its own, so none may look fairly similar to another, as glassmorphism and Liquid Glass would). A test: with the colours taken away, two panels or two buttons side by side are never taken for one theme's. Before a theme is built, its direction names the theme that stands nearest and what it does otherwise; one that cannot be kept apart is swapped.
8. **Its components are its own.** Each of the 25 is made of the theme's material and answers in its manner. The PO: "make sure bener-bener setiap ui component itu dibuat secara custom dan menyesuaikan dengan temanya" (make sure every single UI component is really custom made to suit its theme). A test: with its colours taken away, a component still tells which theme it is from.
9. **Nothing blinks** (PRD, The theme). The mark of a segmented control, of tabs, and of a navigation is one body that travels between the choices, in the theme's manner. The PO: "kalau ada yang sifat animasi motionnya ngeblink-blink gitu diubah agar menjadi seamless" (whatever blinks in its motion becomes seamless). And it is soft: "yang penting smooth, seamless, dan lembut (tidak terlalu cepat)" (smooth, seamless, and soft, not too fast). A theme moves in its own manner, but its curves keep to the rule of `DESIGN.md` (Motion, Soft, not hurried), and only a theme whose idea is the beat or the snap, as Kinetic Type's, goes beyond it, in small things.
10. **Its components bear a stranger's content.** The invented application shows each with the content that suits it, and the project that takes the prompt has other content: a sum of six figures with its comma and its currency, a name of two initials or of forty characters, four or five choices in a segmented control, a wide table. Each component is looked at with those too, from 320 px, in every state, its widest one included, on every ground the theme has. A chosen or current one still answers the pointer and a press, its focus ring is seen on a control printed in reverse as well, and one control may do two things (an entry of a menu that opens a dialog).
11. **Two dividers of its own.** Its guide parts one entry from the next with a thick divider and the rows and groups within an entry with a thin one (`DESIGN.md`, Theme page), both of the theme's material, told apart at a glance:

   | Theme | Between entries | Within an entry |
   |---|---|---|
   | Object Stage | A round brass rod, a few pixels thick, that shines on the side the lamp stands on and loses its shine as the lamp is dimmed | A hairline |
   | Toy World | The railway track | A dashed line |
   | Kinetic Type | A thick black rule | A hairline |
   | Liquid Glass | A rod of clear glass, bright along its upper edge, with the liquid's colours in it where they pass | A line of light, as fine as the edge of a pane |
   | Motorsport | The kerb of the track, slanted blocks of white and carbon | The painted line of the track, one even stroke |
   | Terminal | A row of `═` across the columns | A row of `─` in grey |
   | Quiet Luxury | A ledge of travertine with the shadow it throws; a ledge is no line | The shadow of a fold in linen, soft on one side |
   | Flowing Light | A strand of the ribbon, in its colours | One thread, grey |
   | Living Painting | One broad stroke of the brush, its bristles running out at the end | One dry stroke of a fine brush |
   | Desktop OS | The grooves of a title bar, three lines of a pixel | An etched line: one pixel dark, one light |

12. **A dashboard that feels different and reads at once.** The PO: "dashboard jangan dibuat terlalu kompleks tapi mengakomodir semua ui components ... memberikan kesan kepada user yang melihat ini dashboard feels differently dari kebanyakan dashboard tapi tetap mudah dibaca dan digunakan" (not too complex, yet a home for every component; it feels different from most dashboards and is still easy to read and to use). What it has to hold is in the PRD (The theme). Three tests: with the object taken away a task gets harder; with the colours taken away it is told from the nine others by its arrangement alone; and its text, tables, and forms are as calm as in the best plain dashboard, because the theme's strength lies in the object, the material, and the motion, not in decoration around the figures.

3D stands only where the style carries it. Kinetic Type and Precision Dark have none, and their type and their behaviour have to reach as far.

## The themes

Kinds: work tools, shops, finance, learning, media, events, portfolios, stays (property, travel, booking), developer tools.

Numbers 1 to 10 are in `v1.0.0`, in the order they are built; 11 to 15 come later, in that order.

| # | Theme | Application | Kinds | Mood | Native tone | The hero is used to | 3D |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **Object Stage** | A maker of one lamp | Shops, portfolios | Refined | Dark | Dim the lamp, choose its finish, put it in the bag | Full: the lamp, which lights the page |
| 2 | **Toy World** | A small planet of things to learn | Learning, media | Playful | Light | Spin the planet, open a place, finish it and plant a flag | Full: the planet |
| 3 | **Kinetic Type** | The programme of a festival for letters | Events, media, portfolios | Bold | Light | Choose a day, and the poster sets itself again | None: the type is the image |
| 4 | **Liquid Glass** | A player of music | Media, finance | Futuristic | Dark | Touch one drop of glass: it parts into play, seek, and queue | Refraction over a living liquid, in a shader |
| 5 | **Motorsport** | Live timing of a race weekend | Events, media | Bold | Dark | Follow a driver, scrub a lap: the wheel is the lap | Full: a wheel and its brake, glowing under load |
| 6 | **Terminal** | Deployment of applications | Developer tools, work tools | Technical | Dark | Type commands and watch a release run | An object drawn in characters |
| 7 | **Quiet Luxury** | Booking of a few houses by the sea | Stays, shops | Calm | Light | Choose a date and an hour, and the sun moves through the room | Full: a room, its walls, water, and sun |
| 8 | **Flowing Light** | Payments across borders | Finance, work tools | Refined | Light | Set an amount and two currencies, and the stream carries it | A ribbon of fine threads of light, in a shader |
| 9 | **Living Painting** | A florist with a garden | Shops, stays | Refined | Light | Walk into a painted garden, pick what is in bloom, and the bouquet is painted stroke by stroke | A painting whose layers stand in depth, with paint that has relief |
| 10 | **Desktop OS** | The home of a small software studio | Developer tools, portfolios | Playful | Light | Open, move, and stack windows | A monitor the desktop lives in |
| 11 | **Precision Dark** | A tracker of work for product teams | Work tools, developer tools | Technical | Dark | Drive everything from the command menu | None: exactness, light on hairlines, speed |
| 12 | **Ink Comic** | A kitchen that delivers at night, told in episodes | Shops, media | Playful | Light | Choose a dish inside the panels of the story | Drawn planes standing in depth |
| 13 | **Color Playground** | A shared board for creative teams | Work tools, portfolios | Playful | Light | Throw, stack, and colour shapes with others' cursors about | Soft solid shapes with weight |
| 14 | **Hardware** | A pocket sequencer and its editor | Media, shops | Technical | Light | Press its keys and turn its knobs; the steps run in light | Full: the device |
| 15 | **Nature from Code** | An atlas of the climate | Media, learning, work tools | Calm | Dark | Move through the years, and the land answers | A landscape of points |

**Other names, for search:** Object Stage: product stage, spotlight. Toy World: low poly, diorama, planet. Kinetic Type: Swiss, International Style, typographic. Motorsport: racing, acid green. Quiet Luxury: Japandi, wabi-sabi, minimal, natural. Nature from Code: generative, particles, data landscape. Flowing Light: gradient, aurora, ribbon. Ink Comic: manga, comic, spot colour, risograph. Color Playground: expressive, colour blocking, Memphis. Precision Dark: dark mode, SaaS, command menu. Liquid Glass: glassmorphism, frosted. Hardware: skeuomorphic, synth, industrial. Desktop OS: retro OS, windows, 90s. Terminal: CLI, ASCII, monospace, hacker. Living Painting: classical art, oil painting, impressionist, painterly.

**Too close, kept apart (own):**

- *Object Stage and Motorsport* both light one thing in the dark. Object Stage is warm, slow, and has a single lamp; Motorsport is cold black with acid lime, hard edges, and speed.
- *Precision Dark and Terminal* are both dark tools. Precision Dark has a proportional sans, hairlines, and panes; Terminal has one monospace grid and nothing off it.
- *Flowing Light and Liquid Glass* both live from colour in motion. Flowing Light is white with one crisp ribbon; Liquid Glass is dark, and colour is seen only through glass.
- *Ink Comic and Living Painting* both stand flat pictures in depth. Ink Comic is line on white paper, cut into panels; Living Painting has no line at all, only paint and daylight, in one picture that fills the window.
- *Quiet Luxury and Living Painting* are both calm and full of daylight. Quiet Luxury is a real room with real materials; Living Painting never pretends to be real, and its brush is seen in everything.
- *Toy World and Ink Comic* both have ink outlines. Toy World's line is even, around round solids in full colour, and every control stands on a step of ink; Ink Comic's is drawn with a brush, swells and breaks, and nothing in it has a side.
- *Kinetic Type and Precision Dark* are both without a scene, made of type and lines; the direction of Kinetic Type says what parts them.
- *Toy World and Color Playground* are both playful solids. Toy World is one outlined place seen from outside; Color Playground is loose shapes on a board.

## The pilots

### Object Stage

- **Application.** The page of a workshop that makes one lamp. The visitor turns it, dims it, chooses among finishes and shades, sees the price follow, and puts it in the bag.
- **The idea.** The lamp is the only light on the page. Dimming it dims the room, the table, and the text's surroundings with it; at its lowest only its filament and one line of text are left. The chosen palette is the lamp's own light and finish.
- **Scene.** The lamp stands on a dark table with things of the workshop half in the shadow, never alone on a gradient. Brushed metal, opal glass, stone or walnut, with textures and a faint environment light from files. Scroll is the camera: the whole, the dial from close by, the shade from below, the parts drawn apart, and back.
- **Look.** Warm near-black `oklch(0.15 0.012 60)`, ivory text `oklch(0.93 0.02 85)`, amber light `oklch(0.80 0.13 75)`. Few words, large and quiet, set far from the object. Hairlines and empty space hold the layout.
- **Type.** Hedvig Letters Serif with Hanken Grotesk.
- **Components.** Each looks like a part of the lamp, made in the same workshop: brass that warms and lights when it is pressed, a switch like the lamp's own, a slider like its dimmer with a knurled thumb, checkboxes like brass rivets and radios like small bulbs, fields milled into the dark, tabs and accordions that let light through a slit, a tooltip like an engraved tag, progress as a filament that heats. The light of the page falls on them, and they lose it when the lamp is dimmed. Drawn by the browser, never 3D, quiet at rest.
- **Motion.** Slow and heavy, as a camera on rails; light always changes over time and never switches.
- **Opening.** Dark ground and the words; then the lamp is lit: the filament glows first, and its light reaches shade, stone, and wall one after another.
- **On a weak device** the shadows go first, at half their detail, then pixels, down to one a CSS pixel, and the clean edges of a large screen last. The background has no step of its own: its softness costs nothing, its glow is drawn at a quarter already, and a workshop that loses objects would be a visible jump.
- **Realism.** Tone mapping: Khronos PBR Neutral, because the visitor's own colour has to stay recognisable on the lamp. The techniques of `TOOLKIT.md` (Realistic shaders) it uses:

  | Technique | Shows | Large screen | Phone |
  | --- | --- | --- | --- |
  | Roughness map, normal mapping | The grain of metal and wood | Maps of at most 1024 px | Maps of 512 px, one value of roughness |
  | Solid noise and pattern from position | The stone foot as one block of travertine; the fine knurl of the dial | Computed | The same |
  | Clearcoat | Lacquer over the metal | Yes | A smoother surface instead |
  | Subsurface scattering | Light inside the opal shade | An emissive light that wraps the shade | The same |
  | Soft shadows | The only light throws them | 1024 | 512 |
  | Contact shadow | Things rest on the table | A blurred blob under each | The same |
  | Emissive bloom | The filament glows | Computed from the lamp alone, drawn apart at a quarter of the size | A halo sprite |
  | Soft background | The workshop lies behind | The farther a texture lies, the smaller the copy it is read from; no blur pass, and never the lamp | The same |
  | Multisampling | The lamp's edges are clean at the screen's own pixels, at most 2 a CSS pixel; a very bright sample weighs less in the average, so what shines is smoothed like the rest | 4 samples | 4 samples |

  Left out: depth of field, because at half resolution it doubled the edge of the stem and cost 6.6 of 17 ms on the PO's laptop; caustics, planar reflection, volumetric fog, and transmission glass, because nothing on the bench calls for them; computed ambient occlusion and computed subsurface scattering, because beside a picture without them nobody sees the difference, and they cost frames.

### Toy World

- **Application.** A place to learn by going around a small planet: a harbour, an observatory, a garden, a workshop, each an activity of a few minutes. A finished one gets a flag, and the planet fills with them.
- **The idea.** The whole application is one planet that can be spun with a finger. The interface has no separate map or menu: the places on the planet are the menu.
- **Scene.** A planet about as high as the window, with places, trees, water, clouds, a small train that never stops, and a sun that brings day and night around. Ink outlines, one atlas of colours, soft contact shadows, small figures that wave when pointed at. Models and atlas are our own or CC0.
- **Look.** Sky `oklch(0.88 0.06 225)`, cream `oklch(0.96 0.03 90)`, ink outline `oklch(0.25 0.04 280)`, coral `oklch(0.72 0.16 30)`, grass `oklch(0.75 0.15 145)`. Thick rounded controls that look moulded from the same material.
- **Type.** Bagel Fat One with Figtree.
- **Components.** Toys of the same moulded material: thick, outlined in ink, with a side that is seen and pressed flat. They squash, hop, and settle, and small figures take part (a switch is a flap with a sun and a moon, progress is the train on its track).
- **Motion.** Springs with weight: things squash, hop, and settle, soft and unhurried as a toy in the hand; the planet has inertia.
- **Opening.** The sky and the words; then the planet rolls up from below, slows as if by its own weight, and the signs hop up over their places one after another.
- **Day and night** belong to the planet: its far side is dark, with lit windows. In a light look the sky behind the words stays light at every hour, at night a dusk from lavender to peach, so that ink words read. The night world (the palette Lantern) keeps a dark sky with light words, and its day is a low, warm dawn.
- **On a weak device** pixels go first, down to one a CSS pixel. No shadow is thrown on any device: the soft shade under things is painted into the ground once, at the start, and costs nothing after it. The places, the figures, and the ink outlines go last: a world that loses things would be a visible jump.
- **Dashboard.** The studio of the same small world, where the people who make its lessons work. The planet is the map of the work: each lesson is a place on it, and its state is seen there, a building site for a draft, the finished place for a published one, small figures for the children who are there now, a flag for each time it was finished this week. A place is pressed to open its lesson beside the planet; a lesson waiting in the box of drafts is pulled onto a free spot and its place is built there; the planet turns by itself to whatever row of the table is chosen. Two entries, "World" and "Lessons".
- **Without lessons.** In a project that teaches nothing, the places are its own main things (a bank's accounts, a clinic's rooms), and a flag is whatever is finished there; the prose says how to choose them.

### Kinetic Type

- **Application.** The programme of a festival for type and print: three days, talks and workshops, a seat to book.
- **The idea.** One word fills the window and is never at rest. Its line is always full: when one letter takes room, by widening, the others give it, and the edges of the window are never left. The whole programme is set inside it along a visible grid. Choosing a day sets the poster again, letter by letter, in another word, another composition, and another field of colour.
- **What carries it.** Variable type at the largest size a window takes, moved along its axes of width and weight by the pointer, a finger, and the scroll; letters that turn into the next word's, every one of them in the same way; lines of text that run along the edges of the grid. No scene, no picture, no shadow. It has to be as rich as a theme with 3D: scale, rhythm, and flat colour from edge to edge do that work.
- **Look.** Paper white `oklch(0.97 0.004 100)`, ink `oklch(0.16 0.005 270)`, signal red `oklch(0.57 0.225 28)`. Twelve columns, everything hangs from a line. A day may turn the page: ink on paper, paper on red, paper on ink.
- **Type.** Roboto Flex alone, wide and heavy for headings, plain for text; the other pairs bring other variable faces, each with an axis of its own to move.
- **Components.** Made of type and lines alone: a button is a word that widens under the pointer, a switch is ON and OFF changing their weights, progress is a number that fills its column. No surface, no shadow, no icon where a word or a figure does it.
- **Motion.** On a beat: 120 beats a minute, and every movement begins and ends on one. What is large takes two beats (a second) and eases at both ends; only a small mark moves inside one. A press is answered at once, and what it sets off lands on the beat. Exact, without a bounce, which belongs to Toy World, and never hurried.
- **A turn** from one day to another: every letter does the same, one after another from the left, a few hundredths of a second apart. It thins to a hairline where it stands, travels to its place in the next word if that is elsewhere, and opens out of that line as its new letter; where the new word is shorter or longer, the letters too many close into their line and go with it, and those that are new open out of one. No letter is treated in another way because both words hold it. The PO: "mending ga pake sekalian untuk semua huruf atau pake di semua huruf" (either no letter morphs, or every letter does). The colour runs down the columns as before, and a turn can be turned back midway. A word typed from a field is not a turn: its letters go straight to their new places, all of them alike, without the hairline.
- **Further down.** Three screens, each of another kind. First the festival's badge, to be played with: one large card hung from a rule like a proof from a press; the visitor types a name (up to 14 characters; before that the badge carries the festival's own word), and it is set at once to fill the card from edge to edge, on two lines where that is larger, with living letters that answer the pointer and the finger; a press on the card prints it again in the next of the three fields, paper, red, ink. It must not look like the other two, which are lines of type drawn by the scroll: it is an object with an edge, held in the middle of an empty sheet. On a phone it fills the width, the field stands above it, clear of the keyboard, and no letter ever lies over other words. Then the title that sets itself, then the column of figures.
- **Opening.** The paper and the talks; then the word is set column by column, each letter rising from its line as a hairline and taking its weight on the beat.
- **Nearest theme:** Precision Dark, which also has no scene and lives from type and lines. It is dark, small, and dense, its panes lie in depth, and its type keeps still; here one word is as large as the window, flat, in daylight colours, and always moving.
- **On a weak device** the running lines rest first, then the wave moves fewer letters at a time; the answer to the pointer and the setting of a new day go last. A letter whose axes change is laid out anew, so each is set anew on every other frame and only moved in between, in a box of its own that lays out nothing else.
- **Without a festival.** The word is whatever the project is about at that moment: a name, a day, a state, or a figure (a warehouse's count is a word too), three to nine characters; the days are the project's main views. The prose says how to choose it, and what an ordinary screen of work does with a word that size. A main view is a sheet of the poster, and a fourth or fifth finds its own composition from the same parts; two sheets may share a colour when they are not neighbours. A screen people work at all day (a table, a form, settings) is no sheet: its word is a head of about a fifth of the window, so that the first rows of the work stand on the first screen, and the way between the two is a cross-fade. On a coloured field whatever is printed in ink elsewhere (button, badge, avatar) takes the field's one contrasting colour.

## The other seven

In the order they are built. Liquid Glass, Motorsport, and Quiet Luxury are meant to look real, so theirs carry Realism; Terminal, Flowing Light, Living Painting, and Desktop OS are drawn, flat, or abstract. A theme's default colours are far from every other's: seen as two rows of panels, none is taken for another even before it moves.

### Liquid Glass

Agreed with the PO on 24 December 2026 after a grill of its own. The PO: "ikuti best practices yang menggunakan liquid glass kayak apple tapi mungkin lebih oke dari segi visual, motion, interaksi, dan sebagainya" (follow Apple's best practices, but go further in look, motion, and interaction).

- **Application.** A player of music: what plays now, what comes next, the library. It makes no sound; each song has a tempo and a way of flowing of its own, designed by hand.
- **The idea.** The whole player is one drop of glass. Touched, it parts into the play button, the slider, and the queue, and flows together again; it can be pulled and thrown.
- **Scene.** A glowing liquid fills the window behind the glass and takes its colours from the palette. It flows by itself, answers the pointer and the scroll, and a song in play gives it strength: its tempo, its form, its light. The glass bends what lies behind it, most at its rim, with a thin highlight that follows the pointer.
- **Without a song.** Paused, the liquid flows slowly and a little dimmer, and the drop rests whole but still answers; on play, movement and light rise over time and never switch. An empty library is the whole drop with one sentence and one button. In a project that is not about music the liquid answers touch, scroll, and a value that runs there (progress, saving); the prose says how to choose it.
- **The rules of the glass,** from Apple: glass is for what floats and is pressed, never for content; no glass on glass, so what lies on it is drawn with fills and light; one kind of glass, clear where it is small and thicker, softer, and denser the larger it is, so that text on a panel is read easily; it does not fade in, it forms, and lights up from the point that is touched; a control inside a panel shares the centre of its corners.
- **Look.** Deep blue-black `oklch(0.15 0.025 250)`, near-white text `oklch(0.97 0.005 250)`; the liquid runs from vermilion `oklch(0.68 0.21 35)` over rose `oklch(0.72 0.17 5)` to a cold light `oklch(0.80 0.10 220)`. Content stands on calm dark surfaces without glass.
- **Type.** Instrument Sans alone, set wide for titles.
- **Components.** Of glass: button, segmented control, menu, select's list, search, switch, slider, checkbox, radio, navigation, tabs, tooltip, dialog, message. On calm dark surfaces: card, list, table, accordion, textarea, badge, avatar, progress as a vein of the liquid, empty state with the drop. The mark of a choice is a drop that flows to the new one.
- **Motion.** Thick and soft, like gel: an answer within 100 ms, a stretch, and rest without a bounce, which belongs to Toy World.
- **Opening.** The liquid in the dark, barely lit, and the words; then light rises in it, and the drop gathers out of it, swells, and is let go.
- **Further down.** The queue as drops on a string, which the visitor pulls apart, throws away, and lets run together in another order. Then the song from inside: the window is the liquid alone, with one line of its words after another. Then the library, a calm dark page of covers and lists, on which only what floats is glass. The guide is the same calm dark page: its words, tables, and code stand on the deep ground, and a specimen of glass stands in a basin, a rounded opening in that ground through which the one liquid is seen, continuous from basin to basin.
- **Nearest theme:** Flowing Light, also colour in motion, whose direction says what parts them.
- **On a weak device** the resolution of the liquid goes first (it is soft, and nobody sees it), then the bending, which becomes frosted glass; text, the rim, and the resolution of the page last. Blur was the dearest part of a frame on the PO's laptop, so what is blurred is drawn small, once.
- **Less of it.** A visitor who asks for less transparency gets dense glass, for more contrast a plain ground with a border, for less motion glass that neither stretches nor flows.
- **How.** The glass and the liquid are one shader on the canvas behind the page, because a filter on the backdrop of the DOM (`backdrop-filter: url()`) bends only in Chromium; the DOM holds the text and the controls and tells the shader where each pane stands. So the glass bends the liquid and what the shader draws, never the page's own text. No typeface, icon, or picture of Apple's is used: their licences do not reach other people's sites.
- **Realism.** One surface in a shader; the light is worked out by hand, in linear colour. Tone mapping: Khronos PBR Neutral on the liquid, because its colours are the palette's.

  | Technique | Shows | Large screen | Phone |
  | --- | --- | --- | --- |
  | Refraction | What lies behind is bent, most at the rim, as a thick lens does it | The slope of the pane's own form, one look-up | The same |
  | Thickness | Large glass is softer and denser | The liquid read from smaller copies of itself; no blur pass | The same |
  | Dispersion | A trace of colour at the rim | Three look-ups, in the rim alone | None |
  | Fresnel rim light | The thin bright edge | From the slope and one light that follows the pointer | The same, the light follows the finger |
  | GGX highlight | One soft gleam on the curve | Computed | The same |
  | Soft shadow | The glass floats | The pane's form once more, wider, softer, lower | The same |
  | Procedural noise | The liquid flows and never repeats | Drawn at a quarter of the size | At a sixth, fewer octaves |
  | Panes that run together | Two drops become one | A smooth union of the forms, at most eight at a time | Six |

  Left out: caustics and bloom, because the liquid is itself the light; reflections of a room, because there is none.
- **Sources,** read on 24 December 2026: [Meet Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/), Apple's guidelines on [materials](https://developer.apple.com/design/human-interface-guidelines/materials), [Nielsen Norman Group](https://www.nngroup.com/articles/liquid-glass/) on what it costs in legibility, [WebKit bug 313914](https://bugs.webkit.org/show_bug.cgi?id=313914) on `backdrop-filter`. In iOS 27 Apple added a slider from clear to tinted ([9to5Mac](https://9to5mac.com/2026/06/15/ios-27-adds-new-liquid-glass-slider-on-iphone-heres-what-it-lets-you-do/)): here the glass has to be legible by itself.

### Motorsport

- **Application.** Live timing of a race weekend in an invented series: practice, qualifying, and the race, with twenty drivers, their gaps, tyres, and laps. Its teams, drivers, and track are invented; no real series, sponsor, or tyre maker is named or drawn.
- **The idea.** The wheel is the lap. Pull the lap along with a finger, and the wheel spins as fast as the car was there, steers where the track bends, and its brake glows where the driver braked.
- **The hero is used to** follow a driver, chosen from the order of the race, and to scrub a lap along its curve of speed. Left alone, the lap runs by itself.
- **Scene.** One front wheel with its brake, upright, and suspension, larger than the window is high, cut by its edge, close enough to read the drill holes of the disc. It hangs in a cold black garage with two long strips of light, which run along every edge as the wheel turns. At speed the spokes melt into rings, the strips streak, and the ground under the tyre runs. The disc goes from black over dull red to orange as the brake bites, throws that light on the inside of the rim, and cools again on the straight. Scroll is the camera: the whole; the disc from close by, through the spokes; the parts drawn apart along the axle; and the track from above, a thin line the wheel has become a point on.
- **Look.** Cold black `oklch(0.13 0.008 250)`, carbon `oklch(0.22 0.008 250)`, white `oklch(0.97 0.003 250)`, acid lime `oklch(0.90 0.21 122)`; heat from `oklch(0.42 0.17 28)` to `oklch(0.80 0.17 62)` for the disc alone. Everything leans by twelve degrees, forward, cut at sharp corners; no corner is round. Lime marks what is fastest and what is pressed, nothing else.
- **Type.** Saira alone: condensed, heavy, and slanted for headings and positions, normal width for text, figures of equal width everywhere, because times are read in columns.
- **Components.** Of the pit wall and the car: a button is a slanted plate with a lit edge, along which the light runs when it is pressed, as on a grid; the segmented control and the tabs have a slanted block that shoots over and brakes; the switch is a paddle; the slider is the lap itself, a curve of speed with a marker; a checkbox is a tyre's coloured ring closing; progress is five start lights that come on and go out; a badge is a tyre's letter; the table is the timing tower, whose rows overtake each other when it is sorted; a message drops as a flag; the tooltip is a line of telemetry with a value at its end; the empty state is an empty grid place.
- **Motion.** Acceleration: it leaves hard, runs, and brakes late, without a bounce. Small things take about 200 ms, large ones 700 to 900 ms, so that it is quick and never a snap. What moves leans into its way.
- **Opening.** Black and the words; five lights come on over the wheel one after another, go out together, and the wheel begins to turn from rest.
- **Further down.** The lap laid out: speed, brake, and gear of two drivers over each other, pulled by the finger, with the difference in time growing between them. Then the wheel drawn apart, each part with its one figure. Then the tower of the whole field, which lives: places change while it is watched.
- **Nearest theme:** Object Stage, also one lit object in the dark. That is warm, slow, and still, with a single lamp and a serif; this is cold, cut on a slant, and never stands still, and its object is too large for the window.
- **On a weak device** the ground and the strips' reflection go first, then pixels, down to one a CSS pixel; the wheel's edge and the glow go last. No shadow is thrown: a garage of black needs none but the dark painted under the tyre.
- **Without a race.** In a project that has none, the wheel's speed is whatever runs there (a delivery, a build, a training session), the heat is its load, and the lap is the span of time the screen is about; the prose says how to choose them. A project that has no such thing keeps the slant, the lights, and the tower, and leaves the wheel out.
- **Files.** The wheel is made by us: one model written by a script in our repository, with its own ambient occlusion baked, at most 900 KB and half of it on a phone. Carbon weave, brushed metal, and the drill holes are computed; rubber takes a CC0 map if code does not look real.
- **Realism.** Tone mapping: ACES, because its roll into white is what makes the hot disc look hot; lime stands in the page's own styles and is not touched by it.

  | Technique | Shows | Large screen | Phone |
  | --- | --- | --- | --- |
  | Roughness map, normal mapping | Brushed hub, worn disc face, moulded lines of the tyre | Maps of at most 1024 px | 512 px |
  | Pattern from position | Carbon weave, drill holes, turned rings of the disc | Computed, fading as they get finer than a pixel | The same |
  | Clearcoat | Lacquer over the carbon | Yes | A smoother surface instead |
  | Emissive heat | The disc from black to orange, and its light inside the rim | A ramp by temperature, and one light that follows it | The ramp, and a tint in place of the light |
  | Emissive bloom | The glow of the disc and the strips | From what shines alone, at a quarter of the size | A halo sprite |
  | Turning blur | Spokes that melt into rings at speed | The wheel's inner parts cross-fade to a ring blurred beforehand | The same |
  | Baked ambient occlusion | Depth between spokes and calliper | From the file | The same |
  | Fresnel rim light | The long strips along each edge | In the environment, two strips drawn by us | The same |

  Left out: motion blur of the whole frame and depth of field, whose cost Object Stage showed; heat haze, because it would have to bend text or be too small to see; live ambient occlusion and thrown shadows.

### Terminal

- **Application.** Deployment of applications from the command line: projects, releases, their logs, and the way back.
- **The idea.** There is one grid of characters and nothing off it, the solid thing in its middle included; and everything on the page can be typed.
- **The hero is used to** type a command, with the next word offered in grey, and watch a release run. Whoever does not type presses the commands offered under the line; they are typed out before the visitor's eyes.
- **Scene.** The release is a thing built of characters: a tower of some two hundred blocks turning slowly in the grid. Every step that passes lays its layer, block by block, with a flare of brighter characters; a step that fails leaves a hole and shakes what stands on it; a rollback takes the layers off and lays the old ones again. Light and form are told by which character stands in a cell, from a point to a full block, and the edges by strokes that follow them. The pointer is a lamp over the grid; a finger turns the tower.
- **Look.** Plum black `oklch(0.16 0.022 320)`, bone `oklch(0.90 0.02 90)`, grey `oklch(0.62 0.02 320)`, live green `oklch(0.84 0.20 148)`, coral for what failed `oklch(0.72 0.17 25)`, amber for what waits `oklch(0.83 0.14 80)`. Green is what is alive now, never decoration. No scanlines, no glow, no curved glass: those are a costume.
- **Type.** JetBrains Mono alone, in two sizes: one cell for text, and headings built out of cells, five rows high, from the same blocks as the tower.
- **Grid.** A cell has a fixed width and height; every margin, line, and box is a whole number of cells, on a phone as well, where the window is about 40 cells wide. Lines and frames are drawn by the page's own borders in the middle of a cell, not by box characters, which a web typeface may lack.
- **Components.** Written, not drawn: a button is `[ Deploy ]`, whose brackets step outward under the pointer and which fills by a run of blocks when it is pressed; a checkbox is `[x]`, a radio `(•)`; a switch is `off ▪──` turning into `──▪ on`, cell by cell; a slider is a row of blocks filled by eighths; progress is a bar with its figure and a counting time; tabs are the panes' titles set into their upper line; a menu and a select are a list with a `>` that walks; a table is columns by cells, sorted with rows moving cell by cell; a dialog is a pane that opens from its middle line; a tooltip is what `--help` says; a message is a line of the log with its time; an avatar is two letters in a frame; the empty state is a prompt with a waiting cursor.
- **Motion.** In whole cells, and still soft: what moves steps from cell to cell, quicker at first and slower at its end, 12 to 24 steps, so the eye follows it; text arrives as if typed, never slower than it is read. Nothing slides between cells, and only the cursor blinks, as softly as a breath.
- **Opening.** An empty line with a cursor; the first command types itself, and the tower is laid from below while the words of the page are written beside it.
- **Further down.** A log to be walked with the keys, in which every line can be opened. Then the map of the world in cells, with the release arriving region by region. Then a duel of two releases, old and new, drawn as a difference line by line, which the visitor accepts or takes back.
- **Nearest theme:** none of the ten. Precision Dark, which comes later, is also a dark tool; it has a proportional sans, hairlines, and panes, and nothing in it stands on a grid of characters.
- **On a weak device** the tower turns at fewer pictures a second first, which suits it, then its cells get larger; text and typing never wait for it. The tower is drawn small (one pixel a cell) and shown through one picture of the characters, so it costs little anywhere.
- **Accessibility.** Every bracket, bar, and block of characters is hidden from a screen reader, which hears a plain button with its name; a line that types itself is there whole for it at once.
- **Without a release.** The tower is whatever the project builds, fills, or loses: an order's steps, a course's lessons, a stock's shelves; the commands are its own main actions, five to eight of them, each with a plain button beside it, because not everybody types.
- **How.** The tower in Three.js at the size of the grid, then one full-screen pass that reads brightness, edge, and colour and sets the character from a small picture of the typeface drawn at the start; the text in the DOM stands on the same grid.

### Quiet Luxury

- **Application.** The booking of three houses by the sea: rooms, dates, the hour of arrival, what is cooked.
- **The idea.** The room has its true sun. Choose a date and an hour, and the light comes through the window as it does there then: low and long in January, a small bright square at noon in June, gold on the back wall before dinner.
- **The hero is used to** choose the date and the hour of arrival; the sun moves through the room while the finger is on the hour, and the price and the words follow.
- **Scene.** One room, seen from its middle, as wide as the window: a lime-washed wall, a bench of travertine, a bed of linen or a table of dark oak, a vase with one branch, and a tall opening with the sea in it. A thin curtain breathes. The patch of sun lies on wall and floor, sharp near the window and softer farther off, cut by the frame, the branch, and the curtain, and everything else is lit by what it throws back. Outside, water glitters towards the sun and the sky has the hour's colour. Scroll walks through the house: the room, the water from close by, a stair with one bar of light, the terrace at dusk with its lamps.
- **Look.** Chalk `oklch(0.94 0.008 105)`, travertine `oklch(0.83 0.028 78)`, dark oak `oklch(0.34 0.035 55)`, ink `oklch(0.25 0.015 60)`, sea `oklch(0.55 0.055 218)`. Text is small, on much empty wall, and never in the sun's patch where that would cost its contrast. No card, no frame, no line: things are parted by space and by light.
- **Type.** Marcellus for headings, in few words, with Albert Sans, light but never thin, for the rest.
- **Components.** Made of light and shadow, on stone, linen, and oak: the main button is a slab of travertine with a real edge, and when it is pointed at the sun comes over it; the mark of a choice (segmented control, tabs, navigation) is a patch of sun that wanders to the new one; a switch is a shutter that turns and lets the light in; the slider is the sun on its arc; fields are a fold in linen, with the light in the fold when they are in focus; a checkbox is a peg set into oak; an accordion opens like a drawer, its shadow growing inside; a dialog is a door standing ajar, whose light falls into the page first; the calendar and the table have no lines, only rows lit when they are touched; progress is a shadow crossing a wall; the empty state is an empty room with its patch of sun.
- **Motion.** The slowest theme: 700 to 1200 ms for what is large, with long ends, but an answer begins at once. Light moves first, and the thing follows. Nothing bounces, springs, or overshoots.
- **Opening.** The room in the blue before sunrise with the words on it; then the sun comes up through the window to the hour of the day it is where the house stands.
- **Further down.** The day: the visitor pulls the sun from morning to night, and the house says what happens at each hour (bread, swimming, fire). Then the materials, close by, each a wall of the window that the light grazes, felt by the pointer. Then the year as a band of twelve suns, from which a month is chosen.
- **Nearest theme:** Living Painting, also calm and in daylight. Here everything is real, silent, and nearly without colour, and no hand is seen; there everything is paint. Object Stage is also about one light: its light is a lamp in the dark, this one the sun in a bright room.
- **On a weak device** the glitter of the water goes first, then the curtain's own movement in the light, then pixels; the patch of sun and its soft edge go last.
- **Without a house.** The sun's hour is the time that matters in the project (an appointment, a delivery, an opening hour), or the hour of the visitor; the room may be a shop's, a practice's, or a studio's, from the same parts. On a screen of work there is no room: chalk, oak, and the wandering patch of sun as the mark of what is chosen.
- **Files.** The light is worked out beforehand by a small path tracer of ours, a script in the repository: for about 24 places of the sun, how much light each part of the room receives, in small grey maps, at most 1.2 MB together and 500 KB on a phone. The browser blends the two nearest and multiplies them with the colours in force, so that a changed palette is lit rightly too. Models of the furniture are ours; linen, stone, and wood take CC0 maps from Poly Haven or ambientCG.
- **Realism.** Tone mapping: Khronos PBR Neutral, because walls and stone must keep the palette's colours in full sun.

  | Technique | Shows | Large screen | Phone |
  | --- | --- | --- | --- |
  | Light worked out beforehand | Bounce, corners that darken, colour thrown from floor to wall | Maps for 24 places of the sun, blended | 12 places, at half the size |
  | The patch of sun | Its shape and its edge, softer the farther it falls | Computed from the window's outline and the sun's true place | The same |
  | Soft shadows | The branch and the curtain in the patch | Their outline, blurred by distance, read from one small picture | The same |
  | Roughness map, normal mapping | Trowel marks in lime, holes of travertine, weave of linen | 1024 px | 512 px |
  | Subsurface scattering | The curtain glows with the sun behind it | Light that wraps through the cloth | The same |
  | Fresnel, computed waves | The sea and its glitter | Two layers of waves, the glitter by the sun's place | One layer |
  | Procedural noise | The lime wall is never one even colour | Computed | The same |

  Left out: thrown shadows from a shadow map and live ambient occlusion, because the maps hold both more truly; volumetric light, because clean sea air shows no shafts; planar reflection, because nothing in the room is polished.

### Flowing Light

- **Application.** Payments across borders: an amount, two currencies, the fee, the time of arrival, and what was sent before. Rates are examples and say so; no real bank or payment service is named.
- **The idea.** The money is a ribbon of light. Its width is the amount, its two ends are the two currencies' colours, and it turns from one into the other on the way; a single thread that leaves it is the fee.
- **The hero is used to** set an amount and two currencies. The ribbon swells and thins under the finger, the thread of the fee splits off with its figure beside it, and "send" lets a pulse of light run through it from edge to edge.
- **Scene.** A white window, crossed from edge to edge by one ribbon made of several hundred fine threads lying side by side. It twists slowly in space, so that it is seen now flat and wide, now on edge, where the threads crowd and the colour burns; where it folds over itself the colours lie over each other, and a soft tinted light falls on the white beneath. It is crisp: threads, not a cloud. The pointer parts the threads like a hand in water. Scroll follows it: through the turn where the currencies change, over a map that is only the ribbons between cities, and into the single thread.
- **Look.** White `oklch(0.99 0.002 250)`, ink blue `oklch(0.24 0.06 265)`, quiet grey `oklch(0.93 0.006 260)`; the ribbon from cobalt `oklch(0.52 0.21 262)` through a pale rose `oklch(0.86 0.09 10)` to persimmon `oklch(0.72 0.18 45)`. Everything but the ribbon is white and ink: the ribbon is the page's only colour.
- **Type.** Funnel Display with Funnel Sans, medium weights, figures of equal width; an amount is the largest thing on a screen.
- **Components.** White, flat, and fine, and each holds a piece of the ribbon: the main button is ink with the threads running inside its edge, which spread over it when it is pressed; the mark of a segmented control, of tabs, and of the navigation is a strand that flows to the new choice, thin on the way and full where it rests; a slider's track is the ribbon, widening with the value; a switch fills with threads from one side; a checkbox is a mark drawn by one thread; a field's lower edge is a thread that lights from where it was touched; progress is a pulse travelling; the table draws a fine strand from sender to receiver under the row in hand; a dialog rises on its tinted light; the avatar is two colours meeting; the empty state is one thread at rest.
- **Motion.** One current: everything flows from left to right, in long curves with an even middle, 500 to 900 ms, and what comes later rides on what came before. A figure runs to its new value along with the ribbon's width.
- **Opening.** White and the words; one thread crosses the window from the left, the others follow it, and the ribbon opens.
- **Further down.** The route: the visitor pulls a transfer along its way and sees at each stop what was taken and what is left. Then a week as seven ribbons side by side, each as wide as its sum. Then the list of what was sent, a working table in calm white.
- **Nearest theme:** Liquid Glass, also colour in motion. That is a dark liquid seen through thick glass, round and heavy; this is white, dry, and made of lines. No surface here is see-through and none blurs what is behind it.
- **On a weak device** the threads become fewer and wider first, then the pixels of the ribbon, which is drawn apart from the text; the light it casts goes last, because it is one soft shape.
- **Without money.** The ribbon joins any two things a project moves between (from one city to another, from draft to published, from hours planned to hours worked), its width is the figure that counts, and its two colours are its two ends. On a screen of work it is a strand of a few threads at the head of the page.
- **How.** One full-screen shader in WebGL 2: the ribbon is a twisted strip worked out for each pixel, its threads a pattern across its width that fades into even colour where they get finer than a pixel, so nothing flickers. Colours are blended in OKLab, so that cobalt reaches persimmon without grey.

### Living Painting

- **Application.** A florist with a garden: what is in bloom this week, bouquets, and a table for tea among the beds.
- **The idea.** You walk into a painting, and it is wet. The garden is made of brush strokes that sway in the wind; pick what is in bloom, and the bouquet is painted for you, stroke by stroke.
- **The hero is used to** pick flowers from the garden, up to nine stems; each is painted into the bouquet at the side, and its price and its note follow. A vase or paper is chosen, and the bouquet is put in the basket.
- **Scene.** A garden by the sea in spring, filling the window: sky, sea, a low house with a tiled roof, blossoming trees, beds, grass in front, in six layers standing in depth. Each layer is some thousands of strokes of ours: every stroke has a direction, a length, a colour mixed on the brush, the marks of its bristles, and relief, and low daylight rakes over it so that the paint stands off the canvas. Wind goes through the trees as strokes that lean and come back. The pointer is a dry brush: strokes under it bend and settle again. Scroll walks into the garden, layer past layer, until single strokes are as large as a hand, and then the camera draws back, and the picture hangs whole.
- **Look.** From the painting: canvas `oklch(0.95 0.015 90)`, sky `oklch(0.78 0.055 235)`, leaf `oklch(0.70 0.12 125)`, roof and rose `oklch(0.72 0.12 30)`, deep violet for text `oklch(0.30 0.06 300)`. No black, no grey, no line: a shadow is a darker colour. Text stands on bare canvas, primed and calm, where the picture leaves off in open strokes.
- **Type.** Ibarra Real Nova with Alegreya Sans; both come from a written hand.
- **Components.** Painted: the main button is one broad stroke, whose bristles run out at its end and which is laid anew, wetter, when it is pressed; the mark of a choice is a stroke pulled from the old one to the new; a checkbox is two touches of the brush, a radio one dab; a switch is a dab pushed over from cool to warm; a slider is paint drawn out, thicker towards the hand; a field is a patch of bare canvas with a thin wash under it; cards are studies on canvas with an unpainted border; the table is thin washes across its rows; progress is a bed coming into bloom; a message is a card stuck into the bouquet; the dialog is a canvas leaned in front of the picture; the empty state is a sketch in thinned paint, with one flower finished.
- **Motion.** A hand painting: each stroke is laid along its own direction, quick in the middle and lifting at its end, 300 to 600 ms, several overlapping. What goes away is taken up by a dry brush, back along the way it came.
- **Opening.** The primed canvas and the words; then the large tones are laid from the sky down, then the trees, and last the light touches on them.
- **Further down.** The bouquet turned about in the hand, painted from each side, and signed with the sender's name. Then the year: the same bed in four seasons, repainted over each other as the visitor pulls through them. Then the shop's shelf, a calm page of studies.
- **Nearest theme:** Quiet Luxury, also calm and in daylight: that pretends to be a photograph, this never does, and it is full of colour where that has almost none. Toy World is as colourful, but every shape there has an outline and a side; here nothing has either.
- **On a weak device** the wind reaches fewer strokes first, then relief is lit at half the pixels, then there are fewer, larger strokes; the direction of the strokes and the light on them go last, because they are what makes it a painting.
- **Without a florist.** The garden is the place the project is about, painted from a picture of its own: the prose gives the way from a photograph or a painting to the small guide pictures, and the bouquet is whatever is put together there (a menu, a trip, a team). On a screen of work: canvas, washes, and strokes as marks; no garden.
- **How.** A painting of the public domain is the guide, not the picture that is shown: small pictures of each layer's colour (512 px) and of the way its strokes run. Our code lays the strokes by them, so the palette can change their colours, the wind can move them, and nothing is a photograph that slides about. Strokes at rest are painted once into a picture that stays, with their height beside their colour; each frame lays only those that move and lights the whole once. The guides are at most 600 KB together, 250 KB on a phone.
- **Sources,** all released under CC0 by the Cleveland Museum of Art, whose [open access page](https://www.clevelandart.org/open-access) says that credit is welcome and not required; checked on 27 December 2026, each work's own record says CC0. The garden: Claude Monet, *Gardener's House at Antibes*, 1888 (1916.1044). The flowers: Claude Monet, *Spring Flowers*, 1864 (1953.155), and Pierre-Auguste Renoir, *Roses in a Vase*, about 1890 (1941.14). Water and the darker palette: Claude Monet, *Water Lilies (Agapanthus)*, about 1915 to 1926 (1960.81). The painters and the museum are credited in `docs/ARCHITECTURE.md`; no signature is shown, and the page never says that its picture is by them.

### Desktop OS

- **Application.** The home of a small software studio: its four little programs, its work, its notes, and a way to write to it, on a computer of its own with an invented system.
- **The idea.** The site is a computer. Its pages are windows to be opened, moved, stacked, and thrown aside; step back, and it is a monitor on somebody's desk.
- **The hero is used to** open, move, stack, and tidy windows. The programs work, in small: a drawing pad, a note, a tiny player of patterns, a calculator that is also the price list.
- **Scene.** The desktop fills the window, with a wallpaper that moves slowly (hills and a sky made of a few hundred coloured squares, whose hour is the visitor's), icons, and three windows open in good order. Scrolling draws the camera back: the desktop turns out to be the lit glass of a round-cornered monitor on a desk by a window, with a keyboard whose keys go down as the visitor types, a mouse that follows the pointer, a mug, a plant, and the glow of the screen on all of them. A press on the glass, and the visitor is inside again.
- **Look.** Wallpaper blue-green `oklch(0.80 0.07 200)`, window grey `oklch(0.93 0.008 95)`, ink `oklch(0.22 0.02 280)`, title bars magenta `oklch(0.60 0.23 350)`, small signs in lemon `oklch(0.91 0.15 105)`. Lines of exactly one or two pixels, bevels of one pixel of light and one of dark, corners of 6 px, patterns of dots. It takes the good manners of the nineties and none of the muddle: spacing, contrast, and size are of today.
- **Type.** Pixelify Sans for titles and signs, always at sizes where its squares fall on whole pixels, with Public Sans for everything that is read.
- **Components.** Parts of the system: a button has a bevel that turns inside out when it is pressed; a segmented control is a row of tool keys with one held down, whose hollow slides over; tabs are the folders' tongues; the navigation is the bar with its menus, the clock at its end; a menu opens downward line by line and closes the same way; a scrollbar, a select, and a slider have a grip with three grooves; a checkbox has a cross of pixels; the switch is a rocker; progress is a row of blocks filling, with a true figure; a dialog is a window with a sign in it, whose shadow grows as it comes forward; a message rises out of the bar; the tooltip is a lemon note; a card is a window without its buttons; the table is the list of a folder; the empty state is an empty folder with one square figure asleep in it.
- **Motion.** Things have a frame before they have a body, softly: a window grows out of its icon as an outline that fills, 350 to 500 ms, and goes back into it. A dragged window lags a little, leans, and settles; thrown to the side, it glides and snaps to half the desktop. No jump of a single frame, which was true to the nineties and is wrong here.
- **Opening.** A dark glass, one line that says the system's name, and the wallpaper builds itself out of its squares, from coarse to fine; then the icons, then the windows.
- **Further down.** Out to the desk, as above. Then the studio's shelf: its programs as boxes with a cover, which can be taken out and turned about. Then a wall of small windows, each a piece of work that runs.
- **Nearest theme:** Toy World, the other playful one with thick, pressable things. That is a round world outside in springs and paint; this is flat, square, exact to the pixel, and full of small text. Terminal is also a computer, and has neither a window nor a pointer.
- **On a phone.** There the system is a pocket computer: one program at a time fills the glass, the bar lies at the foot, the open windows are a stack that is flicked through, and stepping back shows the little device lying in the sun.
- **On a weak device** the desk loses its reflections first, then pixels; the desktop is the page's own elements and stays sharp always.
- **Without a studio.** The programs are the project's main parts, three to six, each an icon and a window (orders, customers, reports); an application of work has its screens as windows that remember their place, and a plain view with one window at full size is always one press away.
- **How.** The desktop is the DOM, scaled and set by one transform; the monitor and the desk are a Three.js scene on the canvas behind it, seen straight enough that the glass and the DOM lie exactly on each other. The windows' behaviour is our own small script, and all of it works with the keyboard: a list of the open windows, moving by the arrow keys, closing by Escape. The models are ours, with their light baked, at most 900 KB and half of it on a phone. No icon, sound, picture, or name of a real system is used.

## Later

These come after `v1.0.0`, one at a time, each a release of its own, in this order. A direction as full as those above is written before each is built; what is settled:

- **Precision Dark,** a tracker of work driven by a command menu. A command's light runs along the hairlines to what it changed, and the page says truly how many milliseconds it took; the list, the board, and the timeline are the same rows, regrouped. Neutral black with a blue-white light; Mona Sans with Geist Mono.
- **Ink Comic,** a kitchen that delivers at night. Black shapes on white paper with one yellow, more shadow than line; you order, and the next panels draw themselves with your dish in them. Londrina Solid with Shantell Sans.
- **Color Playground,** a shared board for creative teams. Soft solid shapes with weight that dye each other where they touch and come to rest on the letters of the headline. Rethink Sans.
- **Hardware,** a pocket sequencer and its editor. The device and the page are one: a key pressed in either goes down in both, and the page is its display. A pale mint body with one vermilion key; Host Grotesk with Doto.
- **Nature from Code,** an atlas of the climate. One land of points that the visitor pulls through the years; its record is a real one, NASA's [GISTEMP](https://data.giss.nasa.gov/gistemp/), which asks to be cited. Geologica.

## Files

Models, textures, and lights come from [Poly Haven](https://polyhaven.com/license) ("You can redistribute them, share them around, include them when sharing your own work, or even in a product you sell") and [ambientCG](https://docs.ambientcg.com/license/) ("You can include the raw files in your project"), both CC0 without attribution, read on 23 December 2026, or are made by us in code. The example renders on Poly Haven's site are not CC0. Quaternius puts some kits under a licence of its own that forbids direct reselling, and Kenney's licence page could not be read: a kit of either is used only after its own page says CC0.
