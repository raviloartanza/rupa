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
  example: <button type="button" className={name} data-part={name}>Sail</button>,
  states: ["rest", "hover", "disabled"],
  show: (pose, state) => <button type="button" className={name} data-shows={state} {...pose}>Sail</button>,
  style: { colour: ["color-accent"], corners: ["radius-control"] },
  motion: [{ when: "Pressed", what: "It sinks a pixel", duration: "duration-press", ease: "ease-out" }],
  replay: [{ at: 0, on: `.${name}`, state: "active" }, { at: 300, on: `.${name}`, state: "" }],
});

const specimens: Specimens = {
  title: "What it is made of",
  lead: "Every part.",
  sample: "Tide",
  icons: { Anchor: <path d="M0 0h1" /> },
  // Given out of order: the guide keeps its own.
  parts: { link: specimen("link"), button: specimen("button") },
};

const markup = renderToStaticMarkup(createElement(Guide, { theme, specimens }));
const tokens = resolve(theme, defaultLook(theme));
const ids = [...markup.matchAll(/\sid="(guide[\w-]*)"/g)].map(([, id]) => id);

describe("the skeleton of a guide", () => {
  it("keeps the order of the contents, with an anchor for its start and for each part", () => {
    expect(ids.filter((id) => !id.endsWith("-name"))).toEqual([
      "guide",
      ...["colours", "typography", "spacing", "corners", "shadows", "motion", "icons"].map((name) => `guide-${name}`),
      "guide-button",
      "guide-link",
    ]);
    const listed = [...markup.matchAll(/<a href="#(guide-[\w-]+)"/g)].map(([, id]) => id);
    expect(listed).toEqual(ids.filter((id) => !id.endsWith("-name")).slice(1));
  });

  it("gives each part a room: its name, the example, the states beside it, the figures, and a way to play its motion", () => {
    const room = markup.slice(markup.indexOf('id="guide-button"'), markup.indexOf('id="guide-link"'));
    expect(room).toContain(">Button</h3>");
    expect(room).toContain('data-part="button"');
    // The states are pictures: out of reach, each named beside it.
    expect(room.match(/ inert=""/g)).toHaveLength(3);
    expect(room).toContain('data-shows="hover" data-state="hover"');
    expect(room).toContain('data-shows="disabled" disabled=""');
    expect(room).toContain("Pointed at");
    expect(room).toContain(`data-token="color-accent">${tokens["color-accent"]}<`);
    expect(room).toContain(`data-token="radius-control">${tokens["radius-control"]}<`);
    expect(room).toContain(`data-token="duration-press">${tokens["duration-press"]}<`);
    expect(room).toContain("It sinks a pixel");
    expect(room).toMatch(/data-replay="\[\{&quot;at&quot;:0/);
  });

  it("shows the foundations at the default look, each figure naming its token", () => {
    for (const name of ["color-ground", "color-accent", "font-display", "text-title", "space-lg", "radius-card", "shadow-raised", "duration-move", "ease-spring"]) {
      expect(markup, name).toContain(`data-token="${name}"`);
    }
    expect(markup).toContain("Anchor");
    expect(markup).toContain("Tide");
  });

  it("shows every colour of a look, the theme's own too, and draws an easing as its curve", () => {
    for (const name of [...COLOUR_NAMES, ...DERIVED_NAMES].map((colour) => `color-${colour}`).concat(Object.keys(theme.palettes[0].own ?? {}))) {
      expect(markup, name).toContain(`data-token="${name}"`);
    }
    expect(curve("cubic-bezier(0.22, 1, 0.36, 1)")).toBe("M0 100C22 0 36 0 100 0");
    expect(markup).toContain(`d="${curve(tokens["ease-out"])}"`);
  });

  it("is silent about no code and leaves out a part that has no specimen", () => {
    expect(markup).not.toContain("guide-switch");
    expect(markup).not.toMatch(/<pre|<code/);
  });
});
