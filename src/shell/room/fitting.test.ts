import { describe, expect, it } from "vitest";
import { oklchToHex } from "../../engine/colour";
import { defaultSettings, settingsToParams } from "../../engine/settings";
import { themes } from "../../themes";
import { NO_QUERY, panelOf } from "../gallery/query";
import { alter, change, changedSettings, fittingSearch, neighbours, openFitting, reset, SETTINGS, storedFitting } from "./fitting";

/** A theme with nothing locked, and one with a lock, whatever the list holds. */
const open = themes.find((theme) => !Object.keys(theme.locks).length)!;
const locked = themes.find((theme) => theme.locks.corners)!;

describe("opening a fitting room", () => {
  it("takes the default cut when neither the address nor the browser holds anything", () => {
    for (const theme of themes) expect(openFitting(theme, "", null)).toEqual(defaultSettings(theme));
  });

  it("restores what the browser kept", () => {
    const kept = JSON.stringify({ base: open.baseTones[1].id });
    expect(openFitting(open, "", kept).base).toBe(open.baseTones[1].id);
  });

  it("lets an address win over what is stored, as a whole", () => {
    const kept = JSON.stringify({ base: open.baseTones[1].id, corners: open.corners[1].id });
    const settings = openFitting(open, `?type=${open.types[1].id}`, kept);
    expect(settings).toEqual({ ...defaultSettings(open), type: open.types[1].id });
  });

  it("keeps the stored fitting when the address carries nothing of a fitting", () => {
    const kept = JSON.stringify({ base: open.baseTones[1].id });
    expect(openFitting(open, "?utm_source=x", kept).base).toBe(open.baseTones[1].id);
  });

  it("falls back in silence for hostile values from either place", () => {
    const hostile = "<img src=x onerror=alert(1)>";
    for (const stored of [hostile, "{", "null", "42", JSON.stringify({ base: hostile, accent: "x", motion: ["a"] })]) {
      expect(openFitting(open, "", stored), stored).toEqual(defaultSettings(open));
    }
    const search = `?${new URLSearchParams({ base: hostile, accent: "javascript:1", corners: "__proto__" })}`;
    expect(openFitting(open, search, null)).toEqual(defaultSettings(open));
  });
});

describe("keeping a fitting", () => {
  it("stores only what differs from the default cut, and nothing for the default cut", () => {
    expect(storedFitting(open, defaultSettings(open))).toBeNull();
    const settings = alter(open, defaultSettings(open), { corners: open.corners[1].id });
    expect(JSON.parse(storedFitting(open, settings)!)).toEqual({ corners: open.corners[1].id });
    expect(openFitting(open, "", storedFitting(open, settings))).toEqual(settings);
  });

  it("survives the way through the address, accent and all", () => {
    for (const theme of themes) {
      const settings = alter(theme, defaultSettings(theme), {
        accent: [0.6, 0.15, 250],
        base: theme.baseTones[1].id,
        type: theme.types[1].id,
        motion: theme.motions[2].id,
      });
      expect(openFitting(theme, fittingSearch(theme, settings), null), theme.slug).toEqual(settings);
      expect(openFitting(theme, "", storedFitting(theme, settings)), theme.slug).toEqual(settings);
    }
  });

  it("writes an empty search for the default cut", () => {
    expect(fittingSearch(open, defaultSettings(open))).toBe("");
  });
});

describe("altering", () => {
  it("gives the same settings the frame reads from the message", () => {
    const settings = alter(open, defaultSettings(open), { accent: [0.6123456, 0.151234, 250.987] });
    expect(alter(open, defaultSettings(open), settings)).toEqual(settings);
    expect(settingsToParams(open, settings).get("accent")).toMatch(/^[0-9a-f]{6}$/);
  });

  it("takes what a control gives: an id, or an accent as hex", () => {
    const worn = alter(open, alter(open, defaultSettings(open), change("accent", "#2266cc")), change("corners", open.corners[1].id));
    expect(oklchToHex(worn.accent)).toBe("#2266cc");
    expect(worn.corners).toBe(open.corners[1].id);
  });

  it("leaves a locked setting as it is", () => {
    const settings = alter(locked, defaultSettings(locked), { corners: locked.corners[1].id });
    expect(settings).toEqual(defaultSettings(locked));
  });

  it("names what differs from the default cut, in the order the settings stand", () => {
    const settings = alter(open, defaultSettings(open), { motion: open.motions[1].id, accent: [0.5, 0.1, 100] });
    expect(changedSettings(open, settings)).toEqual(["accent", "motion"]);
    expect(SETTINGS).toEqual(["accent", "base", "type", "corners", "density", "motion"]);
  });

  it("returns one setting, or all of them, to the default cut", () => {
    const settings = alter(open, defaultSettings(open), { base: open.baseTones[1].id, density: open.densities[1].id });
    expect(changedSettings(open, reset(open, settings, "base"))).toEqual(["density"]);
    expect(reset(open, settings)).toEqual(defaultSettings(open));
  });
});

describe("the previous and the next theme", () => {
  const panels = themes.map(panelOf);

  it("goes round all of them without a search or a filter", () => {
    panels.forEach((panel, i) => {
      const { previous, next } = neighbours(panels, NO_QUERY, panel.slug);
      expect(previous?.slug).toBe(panels[(i - 1 + panels.length) % panels.length].slug);
      expect(next?.slug).toBe(panels[(i + 1) % panels.length].slug);
    });
  });

  it("stays within the current search and filters", () => {
    const mood = panels[0].mood;
    const same = panels.filter((panel) => panel.mood === mood);
    const { next } = neighbours(panels, { ...NO_QUERY, mood }, panels[0].slug);
    expect(next?.slug ?? panels[0].slug).toBe(same[1 % same.length].slug);
  });

  it("goes round all of them for a theme the filters leave out, and leads nowhere when it is alone", () => {
    const other = panels.find((panel) => panel.mood !== panels[0].mood)!;
    expect(neighbours(panels, { ...NO_QUERY, mood: other.mood }, panels[0].slug).next?.slug).toBe(panels[1].slug);
    expect(neighbours(panels.slice(0, 1), NO_QUERY, panels[0].slug)).toEqual({});
  });
});
