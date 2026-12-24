import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { theme } from "../../../tests/fixtures/theme/theme";
import { defaultLook } from "../../engine/look";
import { COLOUR_NAMES, DERIVED_NAMES } from "../../engine/types";
import { curve } from "./curve";
import { resolve } from "../../engine/resolve";
import { Guide } from "./guide";
import type { Specimen, Specimens } from "./types";

const specimen = (name: string): Specimen => ({
  about: `A ${name} to sail by.`,
  example: <button type="button" className={name} data-part={name}>Sail</button>,
  states: ["rest", "hover", "disabled"],
  show: (pose, state) => <button type="button" className={name} data-shows={state} {...pose}>Sail</button>,
  replay: [{ at: 0, on: `.${name}`, state: "active" }, { at: 300, on: `.${name}`, state: "" }],
});

const resting: Specimen = { ...specimen("badge"), states: ["rest"], replay: [] };

const specimens: Specimens = {
  title: "What it is made of",
  lead: "Every part.",
  sample: "Tide",
  icons: { Anchor: <path d="M0 0h1" /> },
  // Given out of order: the guide keeps its own.
  parts: { badge: resting, link: specimen("link"), button: specimen("button") },
};

const markup = renderToStaticMarkup(createElement(Guide, { theme, specimens }));
const tokens = resolve(theme, defaultLook(theme));
const ids = [...markup.matchAll(/\sid="(guide[\w-]*)"/g)].map(([, id]) => id);

/** The markup from the element of one id to the element of the next. */
const between = (from: string, to: string) => markup.slice(markup.indexOf(`id="${from}"`), markup.indexOf(`id="${to}"`));
const hrefs = (part: string) => [...part.matchAll(/<a href="#(guide-[\w-]+)"/g)].map(([, id]) => id);
const anchors = ids.filter((id) => !id.endsWith("-name")).slice(1);
/** Each figure in some markup: the token it names, and what it says. */
const figures = (part: string) => [...part.matchAll(/data-token="([\w-]+)"[^>]*>([^<]*)</g)].map(([, token, said]) => [token, said]);

describe("the skeleton of a guide", () => {
  it("keeps the order of the contents, with an anchor for its start and for each part", () => {
    expect(ids.filter((id) => !id.endsWith("-name"))).toEqual([
      "guide",
      ...["colours", "typography", "spacing", "corners", "shadows", "motion", "icons"].map((name) => `guide-${name}`),
      "guide-button",
      "guide-link",
      "guide-badge",
    ]);
    const nav = markup.slice(markup.indexOf("<nav class=\"guide-contents\""), markup.indexOf("</nav>", markup.indexOf("<nav class=\"guide-contents\"")));
    const [names, lists] = [nav.slice(0, nav.indexOf("guide-lists")), nav.slice(nav.indexOf("guide-lists"))];
    expect(hrefs(lists)).toEqual(anchors);
    // The row of groups, for a narrow screen: each goes to its first room.
    expect(hrefs(names)).toEqual(["guide-colours", "guide-button", "guide-badge"]);
    expect([...names.matchAll(/>([^<]+)<\/a>/g)].map(([, name]) => name)).toEqual(["Foundations", "Actions", "Content"]);
  });

  it("gives each part a room: its name, one sentence, the example, the states, and a way to play its motion", () => {
    const room = between("guide-button", "guide-link");
    expect(room).toContain(">Button</h3>");
    expect(room).toContain("<p>A button to sail by.</p>");
    expect(room).toContain('data-part="button"');
    // The states are pictures: out of reach, each named beside it.
    expect(room.match(/ inert=""/g)).toHaveLength(3);
    expect(room).toContain('data-shows="hover" data-state="hover"');
    expect(room).toContain('data-shows="disabled" disabled=""');
    expect(room).toContain("Pointed at");
    expect(room).toMatch(/data-replay="\[\{&quot;at&quot;:0/);
    expect(room).toContain("Play again");
    // What it is made of is in the prompt, not on the page.
    expect(figures(room)).toEqual([]);
    expect(room).not.toContain("oklch(");
    // A part that rests has nothing to play.
    expect(markup.slice(markup.indexOf('id="guide-badge"'))).not.toContain("data-replay");
  });

  it("shows the foundations at the default look, each with at most one short figure", () => {
    const shown = new Map(figures(markup).map(([token, said]) => [token, said]));
    for (const name of ["color-ground", "color-accent", "font-display", "text-title", "space-lg", "radius-card", "duration-move"]) {
      expect(shown.has(name), name).toBe(true);
    }
    const own = Object.keys(theme.palettes[0].own ?? {});
    for (const [token, said] of shown) {
      if (!/^(color|font)-/.test(token) && !own.includes(token)) expect(said, token).toMatch(/^\d+(px|ms)$/);
    }
    // Weights, leadings, shadows, and curves are seen on the examples, not read.
    for (const token of shown.keys()) expect(token).not.toMatch(/^(weight|leading|shadow|ease)-/);
    expect(figures(markup)).toHaveLength(shown.size);
    expect(markup).toContain(">raised</span>");
    expect(markup).toContain(">spring</span>");
    expect(markup).toContain("Anchor");
    expect(markup).toContain("Tide");
  });

  it("shows every colour of a look, the theme's own too, and a colour's value under Colours alone", () => {
    const colours = between("guide-colours", "guide-typography");
    for (const name of [...COLOUR_NAMES, ...DERIVED_NAMES].map((colour) => `color-${colour}`).concat(Object.keys(theme.palettes[0].own ?? {}))) {
      expect(colours, name).toContain(`data-token="${name}"`);
    }
    expect(markup.replace(colours, "")).not.toContain("oklch(");
  });

  it("draws an easing as its curve", () => {
    expect(curve("cubic-bezier(0.22, 1, 0.36, 1)")).toBe("M0 100C22 0 36 0 100 0");
    expect(markup).toContain(`d="${curve(tokens["ease-out"])}"`);
  });

  it("is silent about no code and leaves out a part that has no specimen", () => {
    expect(markup).not.toContain("guide-switch");
    expect(markup).not.toMatch(/<pre|<code/);
  });
});
