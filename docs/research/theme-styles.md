# Theme styles for v1.0.0

Checked 22 December 2026. The question: which 15 styles does the gallery open with, what is the established practice of each, and what keeps any two from looking alike?

Eighteen candidates were researched. Statements without a mark rest on the sources listed under their style. **(2nd)** marks a secondary source, **(x)** a source seen only as a search excerpt, and **(own)** our own inference or idea. Pages were read through extraction tools: open the source before quoting it. Contrast ratios were calculated from the hex values given.

## The rule for choosing

A theme stays only when it has a material, a composition, and a motion that no other theme in the gallery has. Where two candidates came out alike on an app screen, one stays.

| Dropped | Closest to | Why it went |
| --- | --- | --- |
| Editorial | Swiss, Japandi | It shares the pale ground, the wide space, and the quiet photographs, and an app screen hides what is left: the high-contrast serif. First in line for a later release |
| Bento | Glassmorphism | It is a layout without a material of its own: on an app screen both become rounded cards with thin borders and a neutral sans |
| 8-bit pixel art | Terminal, Retro OS | Dark ground, a fixed cell grid, few colours, and no blur or radius: on an app screen only the sprites differ |

Dropped earlier as near doubles (own): Memphis (Neobrutalism), Cyberpunk (Synthwave, Terminal), Bauhaus (Swiss), Aurora (Glassmorphism, which needs such a backdrop), Neumorphism (Claymorphism), Newsprint (Editorial).

## The 15 themes

Moods and the last column are our own.

| Theme | Mood | Material | Composition | Motion | Our own idea |
| --- | --- | --- | --- | --- | --- |
| Swiss | Calm | Flat ink on white | Modular grid, asymmetric | Short linear slides along the grid axes | The grid shows itself: its lines appear while the visitor acts, and elements move from field to field |
| Japandi | Calm | Wood, clay, and paper tones | Areas divided by tone and empty space, no rules | Slow fades that settle, no loops | A soft window shadow drifts across the page as the visitor scrolls |
| Art Deco | Refined | Lacquer, gold, and chrome lines | Strict symmetry, stepped frames | Curtain and fan openings | The sunburst carries data: fan charts, and dividers that open like lift doors |
| Art Nouveau | Refined | Drawn line and plant forms | One flowing curve holds the page | Strokes drawn along the curve | A single whiplash line runs through the page and becomes the navigation edge, the frame, and the chart line |
| Neobrutalism | Bold | Flat colour, thick border, hard shadow | Stacked blocks | Hard, abrupt presses | Blocks have weight: a pressed one sinks into its shadow and nudges its neighbours |
| Risograph | Bold | Two transparent inks on uncoated paper | Poster with overprinted shapes | Ink layers arrive one by one and settle off-register | The registration shifts slightly with the pointer, and the third colour appears where the inks overlap |
| Claymorphism | Playful | Inflated clay | Loose, chunky pieces | Squash and stretch | A pressed control keeps a dent for a moment, then recovers |
| Scrapbook | Playful | Torn paper, tape, stickers | Overlapping pieces, slightly rotated | Peel, stamp, slide under tape | Statuses are rubber stamps, and pieces can be picked up |
| Retro OS | Retro | Grey bevelled plastic | Overlapping windows and a task bar | Instant states, stepped progress | The landing page is a working desktop whose sections are windows |
| Synthwave | Retro | Neon light | Horizon, sun, vanishing point | The ground runs toward the viewer | The sun is the scroll position: it sets as the page is read |
| Y2K Chrome | Futuristic | Liquid metal, translucent plastic | Floating blobs | A highlight sweeps the metal | The metal reflects the accent colour and follows the pointer |
| Glassmorphism | Futuristic | Translucent glass over a vivid ground | Layers in depth | Glass flexes and materialises | The glass takes its tint from what passes beneath it |
| Terminal | Technical | Character cells on black | Fixed cell grid | Output line by line, blinking cursor | The page can be driven by typed commands |
| Blueprint | Technical | White line on Prussian blue | Drawing sheet with a title block | Lines draw themselves, then dimensions appear | Dimension lines are live: they show the real size of elements |
| Hardware | Technical | Machined metal, lamps, engraved labels | Rack of panels | Knobs turn, switches snap, needles sweep | Controls are real: a knob redraws a curve and turns the object, a meter shows a value |

### The closest pairs that stay, and what keeps them apart

| Pair | What keeps them apart |
| --- | --- |
| Risograph, Scrapbook | Risograph is one flat print in two inks: no objects, no shadow, no tape. Scrapbook is objects lying on paper in many colours, with shadows and rotation |
| Neobrutalism, Scrapbook | Neobrutalism stays straight and paper-free; Scrapbook has no hard black shadow |
| Terminal, Blueprint | Terminal has characters only, on black. Blueprint is blue, has three line weights and dimension lines, and is a drawing |
| Hardware, Y2K Chrome | Hardware is matte metal with square panels and engraved labels. Chrome is mirror-like, curved, and has no panels or knobs |
| Synthwave, Terminal | Synthwave has a scene and gradients; Terminal has neither |
| Art Deco, Art Nouveau | Ruled geometry and symmetry against a grown curve and asymmetry |

## The 3D object of each theme

The PO's decision: every theme carries one 3D object, generic enough to be swapped, so a generated project has one from the start. It stands on the landing page's first screen; the app screen has none. Each is drawn in the manner of its theme, so a flat theme stays flat.

| Theme | Object |
| --- | --- |
| Swiss | Plain sphere, cube, and cone that move between grid fields |
| Japandi | Stack of smooth stones |
| Art Deco | Stepped tower with gold lines |
| Art Nouveau | Flower bud on a curved stem |
| Neobrutalism | Thick star with a black outline and flat shading |
| Risograph | Planet shaded with halftone dots in two inks |
| Claymorphism | Soft cloud that dents when pressed |
| Scrapbook | Folded paper plane |
| Retro OS | Low-poly floppy disk |
| Synthwave | Pyramid of neon lines |
| Y2K Chrome | Blob of liquid metal |
| Glassmorphism | Glass ring that bends its backdrop |
| Terminal | Turning torus made of text characters |
| Blueprint | Exploded gear assembly with dimension lines |
| Hardware | Large metal knob that turns |

- An object is made in code, never from a model file: the prompt is text, and a file cannot travel in it.
- The prompt holds the object's source. The shape is kept apart from the material, the light, and the motion, so a user can ask their agent for another shape and the theme stays.
- It loads after the text, rests off screen, stands still under `prefers-reduced-motion`, and has a lighter form on the phone. Gallery cards show a still picture.

## Rules for every theme

- Text reaches a contrast of 4.5:1, large text 3:1, and the boundary and state of a control 3:1: [WCAG text](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [WCAG non-text](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).
- Motion stops or shortens under `prefers-reduced-motion`: [WCAG](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html). Nothing flashes more than [three times a second](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html).
- On the app screen the style lives in the frame, the navigation, the controls, and the figures; tables and forms stay plain and straight (own).
- Typefaces are free and carry an open licence. No theme uses a company's name, logo, icons, or product likeness.

## Practice, style by style

### Swiss

- **Defines it.** Grid-based layout, sans-serif type, objective photography, functional colour (x), asymmetry, and basic geometric shapes.
- **Done well.** Carbon's grid is usable as it is: 4, 8, or 16 columns on an 8 px unit. It carries dense tables best of all 15 (own). Without strict alignment and jumps in scale it reads as an unstyled template (own).
- **Typefaces.** Hanken Grotesk, Inter for tabular figures.
- **Same look.** "International Typographic Style".
- **Sources.** https://www.eguide.ch/en/?p=2615 and https://www.nb.admin.ch/en/the-zurich-concretists and https://carbondesignsystem.com/elements/2x-grid/overview/ and https://rsms.me/inter/ and https://fontsource.org/fonts/hanken-grotesk/about

### Japandi

- **Defines it.** Scandinavian functionalism with Japanese minimalism: a warm, muted palette, wood and stone, deliberate empty space. Wabi adds imperfect form (x).
- **Done well.** Areas are separated by tone, not lines; irregularity stays in imagery and never enters the data grid (own). Beige on beige fails contrast. Sans headings, filled clay and wood tones, and no rules keep it from Editorial (own).
- **Typefaces.** Zen Kaku Gothic New, with Shippori Mincho as a rare accent.
- **Same look.** Wabi-sabi, on a screen (own).
- **Sources.** https://dac.dk/en/magazine/japan-and-scandinavia-found-each-other-long-before-we-learned-to-call-it-japandi and https://www.metmuseum.org/essays/the-japanese-tea-ceremony and https://fontsource.org/fonts/zen-kaku-gothic-new/about and https://fontsource.org/fonts/shippori-mincho/about

### Art Deco

- **Defines it.** Geometric and stepped forms, sun rays, Egyptian motifs, lacquer, chromed steel, mirror, and Bakelite; black, green, and gold (2nd). Strict symmetry (own).
- **Done well.** Ornament stays on the frame, the header, and the dividers (own). Gold `#AC936E` reaches 2.94:1 on white and 7.15:1 on black, so gold belongs on dark.
- **Typefaces.** Limelight or Poiret One for titles only, Josefin Sans at larger sizes, and a plain sans in tables.
- **Sources.** https://www.vam.ac.uk/articles/an-introduction-to-art-deco and https://www.vam.ac.uk/articles/art-deco-in-the-home and https://www.dezeen.com/2025/03/12/significant-art-deco-buildings-usa-art-deco-centenary/ and https://fontsource.org/fonts/poiret-one/about and https://fontsource.org/fonts/limelight/about and https://fontsource.org/fonts/josefin-sans/about

### Art Nouveau

- **Defines it.** Fluid line, flowers, leaves, and insects, asymmetry, structure and decoration as one; the whiplash, "an ornamental S-curve". No source gave a palette: muted olive, ochre, and plum are our own.
- **Done well.** The curve is the structure and not a sticker; one ornament per view, straight table rows, light SVG (own). The geometric Vienna and Glasgow branch is avoided, because it drifts toward Art Deco (own).
- **Typefaces.** Federant or Amarante for titles, with a plain text face, because both have one weight.
- **Same look.** Jugendstil, Sezessionstil, Stile Liberty.
- **Sources.** https://www.vam.ac.uk/articles/art-nouveau-an-international-style and https://www.vam.ac.uk/articles/the-whiplash and https://fontsource.org/fonts/federant/about and https://fontsource.org/fonts/amarante/about

### Neobrutalism

- **Defines it.** High contrast, blocks, two or three bold colours, thick borders, a solid single-colour shadow. Values in use: 2 px black border, shadow `4px 4px 0 0`, 5 px radius, weights 500 and 700, headline about twice the body.
- **Done well.** Neutral body type, generous padding, controls that look clickable. A table takes one outer border and thin row rules, no shadow per row (own). Clutter and clashing pairs are the pitfall.
- **Typefaces.** Archivo Black (2nd) for headlines, DM Sans for body.
- **Motion.** A control moves 4 px into its shadow, which disappears.
- **Same look.** Neubrutalism. Plain brutalism is raw and unstyled.
- **Sources.** https://www.nngroup.com/articles/neobrutalism/ and https://github.com/ekmas/neobrutalism-components

### Risograph

- **Defines it.** One master per ink, transparent inks that mix where they overlap, layers that rarely align, a 0.25 in margin without full bleed, uncoated paper, grain (x). One printer's inks: Red `#FF665E`, Yellow `#FFE800`, Medium Blue `#3255A4`, Fluorescent Green `#44D62C`, Black.
- **Done well.** All text in one dark ink: printers discourage text in several colours, and Medium Blue reaches 7.07:1 on white where Red reaches 2.87:1. Offset and grain only on art and large headings, a static grain tile, few blend layers (own).
- **Typefaces.** Bricolage Grotesque, Work Sans for the interface.
- **Sources.** https://www.mica.edu/campus-life-and-resources/places-and-spaces/maker-spaces-fabrication-studios/printmaking-studio/risograph-file-prep/ and https://artslab.unm.edu/research/risograph/ and https://dolce.pub/risoprinting and https://fontsource.org/fonts/bricolage-grotesque/about

### Claymorphism

- **Defines it.** Two inner shadows, light at the top left and dark at the bottom right, one larger outer shadow, very round corners, pastels (2nd). Values in use: radius 32 to 48 px, `8px 8px 16px rgba(0,0,0,.25)`, `inset -8px -8px 12px rgba(0,0,0,.25)`, `inset 8px 8px 12px rgba(255,255,255,.4)`.
- **Done well.** Minimal type, strong accents, and good contrast keep it from looking childish. Clay for buttons, figures, and toggles; table rows stay flat inside one clay tray (own).
- **Typefaces.** Fredoka for headings, Nunito for the rest.
- **Motion.** Scale down on press; squash and stretch (2nd).
- **Sources.** https://hype4.academy/articles/design/claymorphism-in-user-interfaces and https://smashingmagazine.com/2022/03/claymorphism-css-ui-design-trend/ and https://www.nngroup.com/articles/skeuomorphism/

### Scrapbook

- **Defines it.** Warm paper, stickers with die-cut outlines tied by one ink or tape colour, torn notes, tape, snapshots, slight rotation (2nd). No authoritative owner of the style was found.
- **Done well.** Hand-drawn parts in moderation: handwriting everywhere is hard to scan, and hand-drawn controls get missed. Only decoration rotates, never an input or a row; tables sit on ruled paper (own).
- **Typefaces.** Caveat for short notes, Special Elite for typed labels, DM Sans for body (own).
- **Same look.** Collage, which leans on cut-out photographs.
- **Sources.** https://www.smashingmagazine.com/2008/01/03/hand-drawing-style-in-modern-web-design/ and https://trends.daisyui.com/trend/scrapbook-sticker-ui/ (2nd) and https://trends.daisyui.com/trend/collage/ (2nd)

### Retro OS

- **Defines it.** Face `#C0C0C0`, shadow `#808080`, highlight `#FFFFFF`, light `#E0E0E0`, frame `#000000`, title and selection `#000080`, desktop `#008080`. Light from the upper left. A bevel is two 1 px rings: raised buttons, sunken when pressed; fields sunken twice, status fields once; group boxes etched. Bold title bars.
- **Done well.** No needless nesting, and no 3D on what is not interactive. Grey text on the face colour reaches 2.17:1, so it is only for disabled controls.
- **Typefaces.** Pixelify Sans for headings over Arimo; the other fittings set Silkscreen over Arimo, or VT323 over IBM Plex Mono.
- **Risk.** Microsoft's logos, icons, and trade dress need a licence (x): icons are original, and "Windows" is not in the theme's name.
- **Sources.** https://techshelps.github.io/MSDN/WINGUIDE/S118D6.htm (mirror) and https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-drawedge and https://goma.googlesource.com/wine/+/refs/tags/wine-20010824/windows/syscolor.c and https://www.microsoft.com/en-us/legal/intellectualproperty/trademarks

### Synthwave

- **Defines it.** Oversaturated 1980s revival: neon, airbrush imagery, laser grids, a horizon with a sunset. One palette (2nd): `#0D0221`, `#FF2E97`, `#00E5FF`, `#FF6B35`, `#8B00FF`.
- **Done well.** The sun and the grid belong to the landing page, as a scene fixed behind all of it so that the sun can set as the page is read, with body text on a panel or on the upper sky; the app screen gets flat panels and one neon per role (own). No glowing body text and no large animated blur (own).
- **Typefaces.** Orbitron for display, Outfit for the rest (2nd).
- **Same look.** Outrun, Retrowave. Vaporwave is ironic and collaged (2nd).
- **Risk.** No likeness of the Out Run game, its logo, or its car.
- **Sources.** https://cari.institute/aesthetics/corporate-synthwave and https://en.wikipedia.org/wiki/Synthwave (2nd) and https://chrislemke.github.io/website_designs/examples/Synthwave.html (2nd)

### Y2K Chrome

- **Defines it.** Silver, gradients, blobby electronics, translucent casings, chrome and white with lime, orange, or hot pink.
- **Done well.** Chrome on the frame and the primary button, data on flat white or pale silver (own). White on `#C0C5CC` reaches 1.74:1, `#111111` on it 10.88:1, so text on metal is dark.
- **Typefaces.** Michroma for display, Varela Round for body.
- **Same look.** Cybercore. Frutiger Aero, its successor, is nature and glass.
- **Risk.** No Apple product likeness.
- **Sources.** https://cari.institute/aesthetics/y2k-aesthetic and https://cari.institute/aesthetics/neo-y2k and https://en.wikipedia.org/wiki/Y2K_aesthetic (2nd)

### Glassmorphism

- **Defines it.** Translucent fill, background blur, a light stroke, a vivid backdrop. Values in use: white at 30%, `blur(20px)`, 1 px white border at 40%, `0 8px 32px rgba(0,0,0,.12)`, 16 px radius. Liquid Glass bends light instead of scattering it.
- **Done well.** Glass for the navigation layer, not for tables, and never glass on glass; long text on a solid fill. A solid form for reduced transparency.
- **Performance.** `backdrop-filter` can be slow: few glass surfaces at a time, tested on a phone. A parent with `opacity` below 1 stops the blur from reaching the page behind.
- **Typefaces.** Figtree at 500 to 600 (own): thin weights lose definition on glass.
- **Motion.** Glass flexes, lights from the touch point, and materialises instead of fading.
- **Sources.** https://developer.apple.com/videos/play/wwdc2025/219/ and https://www.nngroup.com/articles/glassmorphism/ and https://www.figma.com/resource-library/glassmorphism/ and https://learn.microsoft.com/en-us/windows/apps/design/style/acrylic and https://developer.mozilla.org/en-US/docs/Web/CSS/backdrop-filter and https://web.dev/articles/backdrop-filter

### Terminal

- **Defines it.** A grid of character cells, 80 by 24 on the VT100, light on dark, 16 colours, bold, underline, blink, and reverse as the only attributes, box-drawing lines.
- **Done well.** Reverse video for selection and colour by role (own). The old blue `#000080` on black reaches 1.31:1; Microsoft replaced it with `#0037DA`. Borders are drawn in CSS, because glyph boxes break when a font lacks them (own).
- **Typefaces.** JetBrains Mono or IBM Plex Mono, VT323 for display only.
- **Same look.** "Hacker", CLI, TUI (own).
- **Sources.** https://vt100.net/docs/vt100-ug/chapter1.html and https://devblogs.microsoft.com/commandline/updating-the-windows-console-colors/ and https://learn.microsoft.com/en-us/windows/console/console-virtual-terminal-sequences

### Blueprint

- **Defines it.** White lines on Prussian blue (2nd); blue on white is a different process. Line widths in the proportion 4:2:1 (x), a title block with set data fields (x).
- **Done well.** Lines of 4, 2, and 1 px, the title block as header or footer, hatching as chart fill (own). White on `#003153` reaches 13.43:1. The background grid is faint or absent behind tables (own).
- **Typefaces.** B612 for text and B612 Mono for figures and labels. Routed Gothic is closer to a drafting letter but is not on Google Fonts (`docs/PRD.md`, FR-23).
- **Risk.** No claim of ISO compliance: the standard's text was not read in full.
- **Sources.** https://en.wikipedia.org/wiki/Blueprint (2nd) and https://cdn.standards.iteh.ai/samples/1408/f62555427b87436eafe1e6abc5271860/ISO-128-20-1996.pdf and https://github.com/dse/routed-gothic

### Hardware

- **Defines it.** Metal panels lit from directly above, machined knobs, engraved labels, lamps; bevelled housings and recessed slots (2nd). One maker's rule: labels up to 16 characters.
- **Done well.** Room for a thumb between knobs, labels readable at 100% zoom, no ornament without a function. A knob is an ARIA `slider` with arrow keys, and [dragging has a click or typed alternative](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html). A table is a recessed display (own).
- **Typefaces.** Barlow Condensed for labels, Share Tech Mono for displays (2nd).
- **Same look.** Skeuomorphism, narrowed to devices.
- **Risk.** No likeness of a real product.
- **Sources.** https://vcvrack.com/manual/Panel and https://www.soundonsound.com/techniques/reason-creating-custom-guis and https://www.soundonsound.com/reviews/teenage-engineering-op-1-field and https://www.w3.org/WAI/ARIA/apg/patterns/slider/ and https://www.nngroup.com/articles/skeuomorphism/
