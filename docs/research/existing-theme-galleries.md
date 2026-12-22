# Existing theme galleries and prompt libraries

Checked 22 December 2026. The question: what do products that let a visitor browse interface styles, preview them, customise them, and copy something for a coding agent already do?

The pages were read as served HTML with `curl`, without a browser. "Not shown" means absent from that HTML, so a control drawn by a script may be missed. Three sources are weaker than the rest: Superdesign's page body is drawn by a script, so its row rests on page metadata; tweakcn's row rests on its public GitHub source, which may differ from the live site; typeui.sh answered HTTP 429 and was not read.

| Product | What is browsed | Preview | Customisation | What is copied | Search and filter | Price or sign-in |
| --- | --- | --- | --- | --- | --- | --- |
| [Superdesign](https://superdesign.dev/library) | Landing pages, dashboards, components, animations, styles; 250 listed | Screenshot in metadata for some items; on-page preview not shown | Not shown | A design prompt; contents not shown | Not shown | Described as free and open |
| [SheCodes Design Gallery](https://www.shecodes.io/design-gallery) | 215 website styles | Static card; each style has its own HTML pages (landing, pricing, blog, sign-up); some styles are a dashboard or show product UI, but there is no standard app screen for every style | None shown | Short prompt plus DESIGN.md, `tokens.css`, `components.css`, and example HTML; exact values and component rules; motion is one line; no checklist | Feature, light or dark, mood, site type, industry, with counts; text search not shown | Free, no login |
| [DesignPrompts](https://www.designprompts.dev/) | 12 page templates in 48 looks; 17 paid systems | One shared wireframe re-skinned per look; desktop and mobile; landing pages only | The most controls for page structure: colour, type, corners, spacing, imagery, blocks | One prompt; exact values and section rules; no dedicated motion section shown; no formal checklist shown | Light, dark, or all; block search | Prompt free without sign-up; Pro is paid |
| [getdesign.md](https://getdesign.md/) | Analyses of brand sites: 135 free, over 750 in total | Live specification sheet per brand; neither a landing page nor an app screen | None shown | DESIGN.md with exact values and component rules; the file read says motion is out of scope; no checklist | Search and category tabs | Free set; the rest is paid |
| [tweakcn](https://github.com/jnsahaj/tweakcn) | About 42 shadcn/ui presets, plus community themes | Shared demo screens re-skinned live, marketing and application both | Colour pickers, font, tracking, radius, spacing, shadow; no motion control seen | CSS variables, Tailwind configuration, or a `shadcn` command; no component rules, motion, or checklist | Preset search, random; community sort and tags | Export free; Pro is paid |
| [daisyUI Trends](https://trends.daisyui.com/ui-design-prompts/) | 101 styles in 8 categories; 8 sample prompts | Screenshot, moodboard, and a live admin panel per style; app screen only | None shown | A one-line prompt that relies on a paid tool; no exact values | Categories; search not shown | Prompts readable free; the tool is paid |

## What follows from it

These are conclusions drawn from the table, not facts from the pages.

- Among the products read, a preview is either shared (tweakcn, DesignPrompts), which makes themes easy to compare and similar in composition, or made per theme (SheCodes), which gives each one character and offers no customisation.
- None of the products read was seen to combine a complete theme on both a landing page and an app screen, live customisation, and a prompt with exact values, component rules, full motion rules, and a final checklist.
- Motion is the thinnest part of every prompt read.

## The DESIGN.md format

[DESIGN.md](https://github.com/google-labs-code/design.md) is an open format by Google Labs for describing a visual identity to coding agents, marked `alpha`. [Its specification](https://raw.githubusercontent.com/google-labs-code/design.md/main/docs/spec.md) pairs YAML tokens (colours, typography, radius, spacing, motion, components), which are the normative values, with prose that says how to apply them. Its section order: Overview, Colors, Typography, Layout, Elevation and Depth, Shapes, Motion and Micro-interaction, Voice and Content Strategy, Components, Do's and Don'ts. It accepts `oklch()` colours and separate `light` and `dark` colour groups.
