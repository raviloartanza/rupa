# PRD — Rupa

<!-- The PRD owns the "what" and the "why". Technology choices live in ARCHITECTURE.md; look and brand live in DESIGN.md. -->

Terms follow [GLOSSARY.md](../GLOSSARY.md).

## Background

A person who builds an application with a coding agent has to describe how it should look. Most cannot: they write "modern" or "elegant", the agent reads those words differently each time, and the result looks like every other generated page. Choosing a look first needs a place to see complete looks, and carrying it over needs exact values and rules, which few people can write.

Products that come close show stills, or re-skin one shared page so that every look feels alike ([research/existing-theme-galleries.md](research/existing-theme-galleries.md), [research/gallery-and-previews.md](research/gallery-and-previews.md)). None lets a visitor walk among complete, moving applications and step into one.

Rupa does. A visitor explores the themes, finds the one that suits their application, opens it, changes its palette and typography or keeps them, and takes a prompt away. **The prompt carries design, never content:** what the application says and does is its owner's.

## Goals

1. A visitor finds a theme that suits the application they want to build, among ten that are clearly different from one another.
2. Every theme feels like a real application with a personality of its own, which no other theme's look comes near, and not like a template: its hero works, moves from the moment it opens, and stays smooth.
3. A visitor makes a theme their own with a palette and a pair of typefaces, and cannot break it.
4. A visitor takes the look away in one press, without writing a word about visual direction.
5. A coding agent given the prompt designs a wholly different application so that it is plainly of the same theme, with that application's own content.
6. Exploring Rupa is itself memorable: modern, in three dimensions, and answering every movement.

## Non-Goals

- Accounts, sign-in, or anything stored on a server.
- Themes made or uploaded by visitors, voting, or comments.
- Content for the visitor's application: texts, page structures, features.
- Native mobile applications, slides, or print.
- A promise of the same result in AI builders such as v0 or Lovable. The prompt may be pasted there.
- Generating anything with AI inside Rupa.
- Settings beyond palette and typography, single components, free CSS, or a free choice of typeface.
- Interface languages other than English.

## User Personas

### Dimas, who builds alone with an agent

Has a product idea and Claude Code, Cursor, or Codex, and no designer. Wants an application that does not look generated. Held back because he cannot name what he likes, and each new session drifts from the look of the last.

### Mara, who delivers for clients

A freelance developer. Wants to show a client three directions within an hour and build the chosen one faithfully. Held back by the days it takes to turn a reference into tokens, components, and motion.

### Kenji, who knows what he wants

A designer who codes. Wants a solid base for a known style, in a brand's colour. Held back by galleries that only offer colour swaps.

## Functional Requirements

| ID | Requirement | Persona | Priority |
| --- | --- | --- | --- |
| FR-01 | The gallery is an endless canvas in three dimensions: large panels, each playing the preview of a theme, that the visitor drags, swipes, scrolls, or moves with the arrow keys in every direction. It never ends, and the same theme is never next to itself once the gallery holds more than a few | All | Must |
| FR-02 | A preview is a video of the theme's hero at the default look, about 8 seconds long, that plays by itself and repeats without a visible seam: its last frame leads into its first. The hero moves in its own manner, slowly, and enough to be seen at the size of a panel; no pointer, no press, and no scroll is shown, because the visitor sees the rest inside the theme. On a phone it has the shape of a phone's screen, 9:16. Only panels in view play. On a device that saves data the panels show stills until the visitor presses play | All | Must |
| FR-03 | Where the canvas cannot run (no WebGL, WebGL drawn in software, a device that saves data), and until it has loaded, the same panels stand as a flat page of columns. That comes by itself; there is no switch for it | All | Must |
| FR-04 | Search finds themes as the visitor types: by name, by the other names of a style, by mood, by the kind of application it suits, and by trait (such as "3D", "serif", "dark") | All | Must |
| FR-05 | Filters narrow the gallery by the kind of application a theme suits (two or three per theme), by mood, and by tone (light or dark, at the default look). No label matches every theme. They combine with each other and with search, show how many themes match, clear in one press, and stand in the address | All | Must |
| FR-06 | Search and filters move the canvas: the panels that match gather, the camera flies to them, and the others lose their light | All | Must |
| FR-07 | "Pick for me" flies the camera to one random theme among those that match | Dimas | Must |
| FR-08 | When nothing matches, the gallery says so and offers to clear the search and filters | All | Must |
| FR-09 | One floating navbar holds what acts on the gallery, in four groups: the logo and name; search; the filters; and the icons, which are "Pick for me", "How it works", the switch that pauses the previews, and the mode. On a laptop every icon stands without words and says its name when it is pointed at or focused. Each filter and the mode is a button that opens a small menu of its own, on a laptop, a tablet, and a phone; a filter's menu stays open while several labels are chosen, the mode's closes with the choice. "How it works" opens the same way. Each grows out of the button that was pressed and goes back into it. At rest the navbar shrinks to the logo and the search icon, so that the canvas has the screen; it opens on hover, on keyboard focus, and on a tap. While a search or a filter is on, the small form shows the number found | All | Must |
| FR-10 | On the first visit the panels light up one after another, in about 1.5 seconds, around one large sentence that says what Rupa is. The sentence dissolves once the canvas is moved | Dimas | Must |
| FR-11 | Pressing a panel takes the visitor into the theme in one gesture: the gallery moves towards the panel, wherever in the window it stands, the light goes down evenly to a dark tone of the theme's own, and the theme comes up out of the dark with its own opening movement, already whole. Its loading and building lie behind the dark, so nothing half made is seen; the dark lasts as long as that takes and no longer. Should it last more than a second the theme's name is shown, and after ten seconds a way back to the gallery. Going back is the same in reverse, to the place on the canvas that was left, and from there every theme can be entered again, any number of times. The visitor can turn back at any moment. Opened by its own address, a theme begins at once with its opening movement, without the dark | All | Must |
| FR-12 | Every theme has three pages, each at an address of its own, on which it fills the screen like a real application: its **landing page**, which opens first, its **dashboard**, and its **docs** (The theme, below). From one to another there is one movement, the same in every theme: the page in view slides a little aside and melts into the theme's ground, while the new one, already built, comes from the other side; then its contents appear in the theme's own manner. Nothing blinks, and each page is found where it was left | All | Must |
| FR-13 | The shell and every theme fit every screen by themselves, from 320 to 2560 px wide, upright and lying, by touch and by mouse, up to a zoom of 200%. There is no switch between views: who wants to see another size opens the page on that device or narrows the window. What a prompt builds is held to the same | All | Must |
| FR-14 | One floating dock on the theme's pages holds everything else: back, the theme's name, "Landing", "Dashboard", and "Docs", always in sight with the one in view marked, palette, typography, the default look, pause, "Copy prompt", and a button that closes the dock into a small capsule in the same place, from which it opens again | All | Must |
| FR-15 | Palette: five palettes designed for the theme, and one colour of the visitor's own, from which a full palette is made. The theme has one native tone; one of the five has the opposite tone only where the style bears it | All | Must |
| FR-16 | Typography: five pairs of typefaces, for headings and for text, chosen for the theme | All | Must |
| FR-17 | A changed palette or pair shows in the theme at once, its 3D included, without a reload and without losing the place on the page. One press returns to the default look | All | Must |
| FR-18 | Whatever colour is chosen, text and controls in the theme keep the contrast of NFR-04 without the visitor doing anything | Dimas | Must |
| FR-19 | The browser keeps the last look per theme and restores it on return | Mara | Must |
| FR-20 | The gallery's footer names the version of the application, the MIT licence, the repository on GitHub, and "Contact", in one row with a divider between each: in the lower right corner on a laptop, in the middle of the lower edge on a tablet and a phone. The last three are links. The colours behind it come through blurred; no word or name behind it can be read through it, and its own words are clear over any panel. The version is written after the application's name: the release, before the first release the commit, on staging both | All | Must |
| FR-21 | "Copy prompt" is the one main action of the theme's page, reachable at any time. Once the prompt is on the clipboard the button says "Copied", and one sentence stands above the dock for a few seconds and goes softly: paste it into the coding agent, which fetches the rest from Rupa. When the browser refuses the clipboard, the text is shown selected, for copying by hand | All | Must |
| FR-23 | Every prompt follows one standard (The prompt, below) | All | Must |
| FR-24 | The gallery opens with ten themes, those [research/theme-styles.md](research/theme-styles.md) names for `v1.0.0`, each in the direction given there. It shows no theme that cannot be opened yet: one that is still to come is seen only once it is done. A theme has 3D where its style carries it, and then in full; where it does not, something else carries the hero as far | All | Must |
| FR-25 | A theme's files are its code (the stylesheet, the motion, the scene and what starts it, the script that takes its still), its textures or models, and its pictures. The prompt has the agent download them into the user's project. Each stands at an address of its own under Rupa, with its size and SHA-256 in the prompt. What an address gives never changes: a new version gets a new address, and the files of every release stay reachable, so a prompt copied earlier still works. They are free of any claim (CC0) or our own, and may be used in any application, sold ones too, without a condition and without naming Rupa. The theme still works, plainer, when a texture or a model is missing | All | Must |
| FR-26 | The shell has the modes Light, Dark, and System; System is the default, and the browser remembers a choice | All | Must |
| FR-27 | "How it works" explains in three steps: explore; look it over and make it yours, which says that every theme has a dashboard to try and a guide to its components; hand it to your agent. Each step shows what it says in a small moving drawing | Dimas | Must |
| FR-28 | "Contact" leads to the contact section of the main application, `https://piloo.site/#contacts`, to report a problem (the workspace's `STACK.md`, Public use) | All | Must |
| FR-29 | An unknown address shows a page of its own that leads back to the gallery | All | Must |

### The theme

A theme is one invented application of its own kind, made as if that application were real: the page that wins people for it, the place where the work in it is done, and the documentation of what it is made of. All three are held to the same quality, motion, and speed.

1. **The landing page** is one page of at most four windows' height, its hero and its close included, and tells the whole of its story in them.
   - **The hero** fills the first screen and is used, not only looked at: at least one task of the application can be done in it (choose a finish, open a place, move a window). It moves from the moment it opens and answers the pointer, the touch, and the scroll.
   - **The story** follows where the hero's scene or type can carry it: one or two screens on which the scroll moves the scene to another view, with one thought each, and a close that leads to the dashboard.
2. **The dashboard** is where the people who run that application work. At a glance it reads as a dashboard, and it is unlike any other.
   - **One object of the theme's own does part of the work,** in 3D where the style carries it, else in what carries the theme: it shows the data, is pressed, turned, or filled to change it, and answers what is changed in the table or the form beside it. Taken away, a task would be harder. It need not be the object of the landing page.
   - **It is simple.** At most three entries in its menu, or none; a sidebar only where it suits the theme. Who has never seen it knows in five seconds what to do first.
   - **All 25 core components have a place where such an application would have them,** some only while they are used: a dialog, a message, a tooltip, an empty state. None is put there to be shown.
   - **It works.** Search, filter, sort, choose, add, change, and remove do what they say, by keyboard too, with content that is believable; everything stands as before after a reload.
   - **What a visitor does on the landing page is found in the dashboard:** a flag planted there flies on its planet, a lamp ordered there stands first among the orders, marked as just come in. So the three pages are one application and not three demonstrations. It holds until the page is loaded anew, and a dashboard opened first is whole without it.
   - **Each theme has a way of working of its own,** not one frame with other colours: the wall of a race's pit, windows on a desktop, a planet that is the map of the work.
   - **On a phone** the object stands above, large, and draws together to a low strip while the content is scrolled, so it stays in sight and in use; the menu is a row of tabs.
3. **The docs** hold **the guide**, which shows what the theme is made of, as documentation that is a pleasure to look at, in the theme's own material. It has the same contents in the same order in every theme, so that a visitor can compare them; its look, its materials, and its motion are each theme's own. Its entries are parted by a thick divider and the rows and groups within one by a thin one, and an entry that is chosen in the contents has its heading at the top, at the same distance in every theme, with no divider in sight.
   - **Foundations:** colours, typography, spacing, corners, shadows, motion, and icons, as they are at the look now chosen. Each is an example, its name, and at most one short figure (16px, 280ms); the value of a colour in `oklch()` stands under Colours and nowhere else.
   - **The 25 core components,** in five groups. Actions: button, link, segmented control, dropdown menu. Forms: input, textarea, search, select, checkbox, radio, switch, slider. Navigation: navigation, tabs, accordion. Content: card, list, table, badge, avatar, tooltip. Feedback: dialog, message, progress and loading, empty state.
   - **Each component has a room of its own,** so that none stands in another's way: its name and one sentence; one large example that works; all its states; and, where the component moves, a button that plays its motion again. What it is made of, in figures, and its code are not shown: they are in the prompt. On a laptop and a tablet the states stand beside the example, and a room takes about half the window, so that two are seen at once, or what its example needs where that is taller (a menu, a table, a card); on a phone they stand under it. There is air between things, and no empty stretch.
   - **Every component is made for its theme,** its form and its answer to a press included. A common control with other colours does not pass.
   - The examples carry the words of the invented application.
   - The list of its contents stays in sight and marks where the visitor is: at the side on a laptop; on a tablet and a phone as two rows that slide, the groups above and the entries of the group in force under them. A press in it changes only what stands beside or below it: the old melts into the new in its place, and nothing is seen to move.

**No text is ever covered by a scene.** In no theme does an object stand in front of a letter; depth comes from light, shadow, and the camera.

**Nothing blinks,** in a theme as in the shell. Nothing appears, goes, or changes its place from one frame to the next: the mark of a choice travels to the new choice, what opens closes the same way, a list that is sorted slides into its order, and a value runs to the new one. A movement is soft: it starts at once, can be followed by the eye all the way, and comes to rest gently; a large one takes longer than a small one, and none makes the visitor wait for the next press. Only where the visitor's system asks for less movement does a change come at once.

### The prompt

A package: one short document, written in English, which the visitor copies, and the theme's files, which it has the agent download (FR-25). The PO chose this form over one long text that carried all the code: both built the same application equally well, but the long text left a specification of 112,000 characters in the user's project, would be written out again by an agent it is pasted to, and forced a rich theme to be cut.

The document has this order. The parts from Overview to Do's and Don'ts are the design document and follow the section order of the [DESIGN.md format](https://github.com/google-labs-code/design.md). Its front matter holds the name and the description only, so that each value is stated once.

1. **Task.** Read the project first, its stack and its content, or, where the project is still empty, what its owner asked for; save the design document as `DESIGN.md` at the root of the project, so later sessions keep the look; download the files and compare each SHA-256; keep the code files as they are, never retyped or shortened, with only what stands in the scene changed; look at the pictures before beginning; design the project's own screens; hold them beside the pictures at the end, at the same sizes, and correct what differs; ask nothing the document answers. An agent that cannot reach the files stops, names the address, and asks for access: it never writes the code from memory. No framework is imposed. Names, texts, and figures of the preview are never carried over.
2. **Tokens.** The exact values of the look: colours, type, spacing, corners, borders, shadows, motion. Every name that the styles, the motion, and the scene ask for is there, with the weights and the stand-in faces of the typefaces.
3. **Overview.** The character of the theme, what it is, and what it is not.
4. **Colors, Typography, Layout, Elevation, Shapes.** How the tokens are applied; how a hero of this theme is composed, and how any other screen follows from it, in measures, at laptop, tablet, and phone width; an outline of the theme's landing page and one of its dashboard, a table with its form and the place of the theme's object. The prompt serves a project that needs either or both, and says how the one follows from the other.
5. **Motion.** Every movement: its trigger, what moves, distance, duration, easing, order, and its reduced form.
6. **Voice.** How the interface speaks, briefly.
7. **Components.** For each of the 25 core components what it is, its outline, its states, and its motion, made by the files, and the rule by which a component that is not listed is made. How the guide arranges them is not part of the look, and the prompt does not carry it.
8. **The scene.** Where the theme has one: how it is started, rested, and made lighter by its files; how its still is photographed from the scene itself; how to choose, for the project at hand, what stands in it; and which of its controls go along: one that belongs to the scene (its light) always does, one that belonged to the preview's application only where the project has a choice of that kind. Where the scene is meant to look real, also the techniques that make it so: what each one shows, its form on a large screen, and its lighter form on a phone.
9. **Files.** Every file with its address, size, SHA-256, and use.
10. **Do's and Don'ts.** What keeps the theme itself, and the mistakes agents make with it.
11. **Build order and checklist.** The order to build in, and at least 20 checks with a yes or no answer that the agent runs before it says it is done. Two of them: the code files stand in the project as downloaded; each screen, held beside the pictures, reads as the same look.

**The pictures** are five for each of the five palettes: the landing page's first screen and the dashboard, each on a laptop (1440 by 900) and on a phone (390 by 844), and all components on one sheet. The prompt names those of the palette in force. With a colour of the visitor's own it names those of the palette nearest to it, light or dark first, then the hue. They show the theme's own typefaces; colours and typefaces are taken from Tokens, and the prompt says so. They are to look at and are never shipped.

## Non-Functional Requirements

| ID | Requirement | Measure |
| --- | --- | --- |
| NFR-01 | Performance | The Quality bar of the workspace's `STACK.md`, on the gallery and on every theme's three pages |
| NFR-02 | A change feels immediate | A changed palette or pair is painted within 100 ms on a laptop and 200 ms on a phone |
| NFR-03 | Motion is smooth | Moving the canvas, each theme's hero, its dashboard, and the way between its pages hold 60 frames per second on the PO's laptop and phone. A device that cannot hold 45 gets a lighter form by itself, and the full one back once it can. It gives up first what is noticed least: what a theme is about, such as the lamp of Object Stage, stays as sharp as the screen shows it for as long as possible. The utmost is tried on every device, and a limit that remains is told to the PO with what was tried. The gallery is built for 100 themes: with 100 in it, it moves as smoothly and holds no more in memory than with ten |
| NFR-04 | Accessibility | WCAG 2.2 level AA for the shell and for every theme at its default look; no serious or critical finding by axe in `test:e2e`; every action works by keyboard; the previews can be paused |
| NFR-05 | The prompt carries the theme | For every theme, a fresh agent that has never seen it builds an application of another kind from the prompt; at least 90% of the prompt's checklist holds, and the PO, shown pictures of the result beside the theme, finds it plainly of the same theme |
| NFR-06 | Prompt size | At most 30,000 characters, about 8,000 tokens, and no part an agent has no use for. The code files have no limit of length beyond NFR-08 |
| NFR-07 | Browsers | The latest two versions of Chrome, Edge, Firefox, and Safari. On a phone and a tablet, of any size from 320 px wide and held upright or lying, that means every browser people use there: Safari and Chrome on an iPhone and an iPad; Chrome, Samsung Internet, Edge, and Firefox on Android; and the browsers inside apps such as WhatsApp, Instagram, and TikTok. What is promised for the phone holds in all of them; where one cannot do something, such as a download inside an app, the feature still works in a plainer form. Without WebGL every feature works, with the flat page in place of the canvas and stills in place of live 3D |
| NFR-08 | Weight | A preview at most 2.5 MB in its wide form and 1.5 MB in its upright form; the files of one theme that its application loads at most 3 MB together, and 1 MB of them on a phone; the pictures of the package do not count |
| NFR-09 | Privacy | No account, no cookie, no advertisement. Visits are counted by Cloudflare Web Analytics, which sets no cookie and tells no one person from another; nothing else is requested from another party |
| NFR-10 | Language and money | The interface is in English. The application earns nothing |

## Success Metrics

- Impression: the PO says "wah" to each of the three pilot themes at staging, and would show Rupa to a stranger unprompted.
- The prompt: NFR-05 holds at the first release, and a result a user reports as unlike its preview is treated as a bug of its prompt.
- Speed to value: someone who has never seen Rupa copies the prompt of a changed theme within two minutes, without help.
- Difference: shown the heroes without their names, a person tells every pair apart.
- Use: the visits Cloudflare counts.

## Release Scope

`v1.0.0` holds every requirement above, FR-01 to FR-29, with ten themes. It is built in this order: the gallery and the theme page; the three pilot themes, Object Stage, Toy World, and Kinetic Type, whose standard the PO approved at staging; then, to that standard, Liquid Glass, Motorsport, Terminal, Quiet Luxury, Flowing Light, Living Painting, and Desktop OS. The dashboard and the three pages were decided on 29 December 2026, when the first four themes stood: Toy World gets its dashboard first, then the other three get theirs, and the PO reviews all four at staging before Motorsport is begun, which is built with all three pages from the start. Each theme goes to staging as soon as it is done, where the PO looks at it while the next is built.

After it, one at a time and each a release of its own: Precision Dark, Ink Comic, Color Playground, Hardware, Nature from Code.

Deferred, without a date: a link preview picture per theme, several saved looks per theme.
