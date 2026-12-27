# The 15 themes

The directions of the themes for `v1.0.0`, set on 23 December 2026 from [current-styles.md](current-styles.md), which holds the evidence for each style, and agreed with the PO. A direction says what a theme is; its design document in `content/themes/` says how it is built. The Tech Lead may swap a theme for a better one. On 25 December the PO chose Living Painting in place of Neobrutalism, whose thick outlines and hard, solid shadows stood too near Toy World and Ink Comic. The 15 themes of the first build are in the git history before this date.

## What every theme has to reach

The first build missed for four reasons, in the PO's judgement: its 3D was small and boxed, its illustration flat, its pages still until touched, and part of its styles not modern. So each theme meets these, and the three pilots set the mark for the others:

1. **An application within the application.** An invented product with a name, a purpose, and a voice; the hero does a real task of it. Nothing on the page reads as a template's filler.
2. **The scene is the page.** Where a theme has 3D it fills the first screen and stands in a place with its own light, behind the text. It is never a box beside a headline, and no letter is ever covered by it.
3. **Material and light first.** One light that means something, real roughness and reflection, contact shadows, depth of field where the style bears it. A plain shaded shape on a gradient fails.
4. **Alive from the first second,** and answering: something moves by itself, the pointer or the finger is felt within 100 ms, and the scroll is the camera. The screens after the hero are unlike each other, and at least one of them is there to be played with, not only scrolled through. The pointer is answered at every level of light, and the words on a control that lights up stay at 4.5:1 with any own colour.
5. **One idea nobody else has,** which a person would describe to a friend in one sentence.
6. **Sharp and smooth.** NFR-03 on a laptop and a phone. What a picture costs is looked for before anything is given up: what does not move is drawn once, what is far off is drawn small. The object the theme is about has clean edges and the screen's own resolution; each direction with a scene says what goes first and what goes last on a weak device. The mark on the PO's laptop, a processor's own graphics: at most 12 ms of the card for a frame in its full form ([frame-times.md](frame-times.md)).
7. **Unlike the others.** No other theme in the gallery has its material, its composition, or its motion, and none comes near it in its look. The PO: "setiap tema harus memiliki personalitynya tersendiri jadi ga boleh yang lumayan mirip dari segi visualnya (misal: glassmorphism dan liquid glass)" (every theme has a personality of its own, so none may look fairly similar to another, as glassmorphism and Liquid Glass would). A test: with the colours taken away, two panels or two buttons side by side are never taken for one theme's. Before a theme is built, its direction names the theme that stands nearest and what it does otherwise; one that cannot be kept apart is swapped.
8. **Its components are its own.** Each of the 25 is made of the theme's material and answers in its manner. The PO: "make sure bener-bener setiap ui component itu dibuat secara custom dan menyesuaikan dengan temanya" (make sure every single UI component is really custom made to suit its theme). A test: with its colours taken away, a component still tells which theme it is from.
9. **Nothing blinks** (PRD, The theme). The mark of a segmented control, of tabs, and of a navigation is one body that travels between the choices, in the theme's manner. The PO: "kalau ada yang sifat animasi motionnya ngeblink-blink gitu diubah agar menjadi seamless" (whatever blinks in its motion becomes seamless). And it is soft: "yang penting smooth, seamless, dan lembut (tidak terlalu cepat)" (smooth, seamless, and soft, not too fast). A theme moves in its own manner, but its curves keep to the rule of `DESIGN.md` (Motion, Soft, not hurried), and only a theme whose idea is the beat or the snap, as Kinetic Type's, goes beyond it, in small things.
10. **Its components bear a stranger's content.** The invented application shows each with the content that suits it, and the project that takes the prompt has other content: a sum of six figures with its comma and its currency, a name of two initials or of forty characters, four or five choices in a segmented control, a wide table. Each component is looked at with those too, from 320 px, in every state, its widest one included, on every ground the theme has. A chosen or current one still answers the pointer and a press, its focus ring is seen on a control printed in reverse as well, and one control may do two things (an entry of a menu that opens a dialog).

3D stands only where the style carries it. Kinetic Type and Precision Dark have none, and their type and their behaviour have to reach as far.

## The themes

Kinds: work tools, shops, finance, learning, media, events, portfolios, stays (property, travel, booking), developer tools.

| # | Theme | Application | Kinds | Mood | Native tone | The hero is used to | 3D |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **Object Stage** | A maker of one lamp | Shops, portfolios | Refined | Dark | Dim the lamp, choose its finish, put it in the bag | Full: the lamp, which lights the page |
| 2 | **Toy World** | A small planet of things to learn | Learning, media | Playful | Light | Spin the planet, open a place, finish it and plant a flag | Full: the planet |
| 3 | **Kinetic Type** | The programme of a festival for letters | Events, media, portfolios | Bold | Light | Choose a day, and the poster sets itself again | None: the type is the image |
| 4 | **Motorsport** | Live timing of a race weekend | Events, media | Bold | Dark | Follow a driver, scrub a lap | Full: a wheel and its brake, glowing under load |
| 5 | **Quiet Luxury** | Booking of a few houses by the sea | Stays, shops | Calm | Light | Choose a date and an hour, and the sun moves through the room | Full: a room, its walls, water, and sun |
| 6 | **Nature from Code** | An atlas of the climate | Media, learning, work tools | Calm | Dark | Move through the years, and the land answers | A landscape of points |
| 7 | **Flowing Light** | Payments across borders | Finance, work tools | Refined | Light | Set an amount and two currencies, and the stream carries it | A ribbon of light, in a shader |
| 8 | **Ink Comic** | A kitchen that delivers at night, told in episodes | Shops, media | Playful | Light | Choose a dish inside the panels of the story | Drawn planes standing in depth |
| 9 | **Color Playground** | A shared board for creative teams | Work tools, portfolios | Playful | Light | Throw, stack, and colour shapes with others' cursors about | Soft solid shapes with weight |
| 10 | **Precision Dark** | A tracker of work for product teams | Work tools, developer tools | Technical | Dark | Drive everything from the command menu | None: exactness, light on hairlines, speed |
| 11 | **Liquid Glass** | A player of music | Media | Futuristic | Dark | Touch one drop of glass: it parts into play, seek, and queue | Refraction over a living liquid, in a shader |
| 12 | **Hardware** | A pocket sequencer and its editor | Media, shops | Technical | Light | Press its keys and turn its knobs; the steps run in light | Full: the device |
| 13 | **Desktop OS** | The home of a small software studio | Developer tools, portfolios | Playful | Light | Open, move, and stack windows | A monitor the desktop lives in |
| 14 | **Terminal** | Deployment of applications | Developer tools | Technical | Dark | Type commands and watch a release run | An object drawn in characters |
| 15 | **Living Painting** | A florist with a garden | Shops, stays | Refined | Light | Walk into a painted garden, pick what is in bloom, and the bouquet is painted stroke by stroke | A painting whose layers stand in depth, with paint that has relief |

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

## The other 12

Each gets the same description here, its opening movement among it, before it is built, once the pilots have set the standard. Liquid Glass is the first of them, and its direction is agreed already. Motorsport, Quiet Luxury, and Hardware (scenes of objects) and Liquid Glass (one surface in a WebGL 2 shader) are meant to look real, so theirs carry Realism too; the others are drawn, flat, or abstract.

### Liquid Glass

The first of the 12 to be built. The PO: "ikuti best practices yang menggunakan liquid glass kayak apple tapi mungkin lebih oke dari segi visual, motion, interaksi, dan sebagainya" (follow Apple's best practices, but go further in look, motion, and interaction).

- **Application.** A player of music: what plays now, what comes next, the library. It makes no sound; each song has a tempo and a way of flowing of its own, designed by hand.
- **The idea.** The whole player is one drop of glass. Touched, it parts into the play button, the slider, and the queue, and flows together again; it can be pulled and thrown.
- **Scene.** A glowing liquid fills the window behind the glass and takes its colours from the palette. It flows by itself, answers the pointer and the scroll, and a song in play gives it strength: its tempo, its form, its light. The glass bends what lies behind it, most at its rim, with a thin highlight that follows the pointer.
- **Without a song.** Paused, the liquid flows slowly and a little dimmer, and the drop rests whole but still answers; on play, movement and light rise over time and never switch. An empty library is the whole drop with one sentence and one button. In a project that is not about music the liquid answers touch, scroll, and a value that runs there (progress, saving); the prose says how to choose it.
- **The rules of the glass,** from Apple: glass is for what floats and is pressed, never for content; no glass on glass, so what lies on it is drawn with fills and light; one kind of glass, clear where it is small and thicker, softer, and denser the larger it is, so that text on a panel is read easily; it does not fade in, it forms, and lights up from the point that is touched; a control inside a panel shares the centre of its corners.
- **Look.** Deep blue-black `oklch(0.15 0.025 250)`, near-white text `oklch(0.97 0.005 250)`; the liquid runs from vermilion `oklch(0.68 0.21 35)` over rose `oklch(0.72 0.17 5)` to a cold light `oklch(0.80 0.10 220)`. Content stands on calm dark surfaces without glass.
- **Type.** Instrument Sans alone, set wide for titles.
- **Components.** Of glass: button, segmented control, menu, select's list, search, switch, slider, checkbox, radio, navigation, tabs, tooltip, dialog, message. On calm dark surfaces: card, list, table, accordion, textarea, badge, avatar, progress as a vein of the liquid, empty state with the drop. The mark of a choice is a drop that flows to the new one.
- **Motion.** Thick and soft, like gel: an answer within 100 ms, a stretch, and rest without a bounce, which belongs to Toy World.
- **On a weak device** the resolution of the liquid goes first (it is soft, and nobody sees it), then the bending, which becomes frosted glass; text, the rim, and the resolution of the page last. Blur was the dearest part of a frame on the PO's laptop, so what is blurred is drawn small, once.
- **Less of it.** A visitor who asks for less transparency gets dense glass, for more contrast a plain ground with a border, for less motion glass that neither stretches nor flows.
- **How.** The glass and the liquid are one shader on the canvas behind the page, because a filter on the backdrop of the DOM (`backdrop-filter: url()`) bends only in Chromium; the DOM holds the text and the controls and tells the shader where each pane stands. So the glass bends the liquid and what the shader draws, never the page's own text. No typeface, icon, or picture of Apple's is used: their licences do not reach other people's sites.
- **Realism** is written before the theme is built (one surface in a shader: refraction, a highlight at the rim, a little dispersion, soft shadow under a pane).
- **Sources,** read on 24 December 2026: [Meet Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/), Apple's guidelines on [materials](https://developer.apple.com/design/human-interface-guidelines/materials), [Nielsen Norman Group](https://www.nngroup.com/articles/liquid-glass/) on what it costs in legibility, [WebKit bug 313914](https://bugs.webkit.org/show_bug.cgi?id=313914) on `backdrop-filter`. In iOS 27 Apple added a slider from clear to tinted ([9to5Mac](https://9to5mac.com/2026/06/15/ios-27-adds-new-liquid-glass-slider-on-iphone-heres-what-it-lets-you-do/)): here the glass has to be legible by itself.

## Files

Models, textures, and lights come from [Poly Haven](https://polyhaven.com/license) ("You can redistribute them, share them around, include them when sharing your own work, or even in a product you sell") and [ambientCG](https://docs.ambientcg.com/license/) ("You can include the raw files in your project"), both CC0 without attribution, read on 23 December 2026, or are made by us in code. The example renders on Poly Haven's site are not CC0. Quaternius puts some kits under a licence of its own that forbids direct reselling, and Kenney's licence page could not be read: a kit of either is used only after its own page says CC0.
