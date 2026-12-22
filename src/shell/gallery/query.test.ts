import { describe, expect, it } from "vitest";
import { fixture } from "../../engine/fixture";
import { countOf, filtering, matches, NO_QUERY, panelOf, parseQuery, queryToParams, type Panel } from "./query";

const panel = (over: Partial<Panel>): Panel => ({
  slug: "a",
  name: "Japandi",
  mood: "calm",
  words: "japandi wabi sabi calm paper wood",
  tones: ["light"],
  goodFor: ["portfolio", "commerce"],
  ...over,
});

const synthwave = panel({ slug: "b", name: "Synthwave", mood: "retro", words: "synthwave outrun retro neon", tones: ["dark"], goodFor: ["events"] });
const panels = [panel({}), synthwave];

const parse = (query: string) => parseQuery(new URLSearchParams(query));

describe("what a panel is found by", () => {
  it("is its name, its other names, its mood, and its traits", () => {
    const found = panelOf(fixture);
    for (const word of [fixture.name, ...fixture.otherNames, fixture.mood, ...fixture.traits]) {
      expect(matches(found, { ...NO_QUERY, q: word })).toBe(true);
    }
    expect(found.tones).toEqual([...new Set(fixture.baseTones.map(({ tone }) => tone))]);
    expect(found.goodFor).toEqual(fixture.goodFor);
  });

  it.each(["japa", "JAPANDI", "wabi-sabi", "Wabi Sabi", "wabi paper", "  calm ", "wood"])("matches %j", (q) => {
    expect(matches(panel({}), { ...NO_QUERY, q })).toBe(true);
  });

  it.each(["neon", "japandi neon", "xyz"])("does not match %j", (q) => {
    expect(matches(panel({}), { ...NO_QUERY, q })).toBe(false);
  });

  it("matches everything when nothing is asked", () => {
    expect(matches(panel({}), NO_QUERY)).toBe(true);
    expect(filtering(NO_QUERY)).toBe(false);
    expect(matches(panel({}), { ...NO_QUERY, q: "  -  " })).toBe(true);
  });
});

describe("filters", () => {
  it("narrow by mood, tone, and use, together with the search", () => {
    expect(matches(panel({}), { ...NO_QUERY, mood: "calm", tone: "light", use: "commerce", q: "wood" })).toBe(true);
    expect(matches(panel({}), { ...NO_QUERY, mood: "calm", tone: "dark" })).toBe(false);
    expect(matches(panel({}), { ...NO_QUERY, mood: "retro" })).toBe(false);
    expect(matches(panel({}), { ...NO_QUERY, use: "events" })).toBe(false);
  });

  it("count what each label would show beside everything else that is chosen", () => {
    expect(countOf(panels, NO_QUERY, "mood", "calm")).toBe(1);
    expect(countOf(panels, { ...NO_QUERY, mood: "calm" }, "mood", "retro")).toBe(1);
    expect(countOf(panels, { ...NO_QUERY, mood: "calm" }, "tone", "dark")).toBe(0);
    expect(countOf(panels, { ...NO_QUERY, q: "outrun" }, "use", "events")).toBe(1);
    expect(countOf(panels, { ...NO_QUERY, q: "outrun" }, "use", "portfolio")).toBe(0);
  });
});

describe("the address", () => {
  it("holds the search and the filters and gives them back", () => {
    const query = { q: "wabi sabi", mood: "calm", tone: "light", use: "portfolio" } as const;
    expect(queryToParams(query).toString()).toBe("q=wabi+sabi&mood=calm&tone=light&for=portfolio");
    expect(parse(queryToParams(query).toString())).toEqual(query);
    expect(queryToParams(NO_QUERY).toString()).toBe("");
  });

  it("ignores what it does not know", () => {
    expect(parse("mood=angry&tone=__proto__&for=%3Cscript%3E&page=2")).toEqual(NO_QUERY);
    expect(parse("mood=calm&mood=retro").mood).toBe("calm");
  });

  it("cuts the search at 60 characters", () => {
    expect(parse(`q=${"a".repeat(200)}`).q).toHaveLength(60);
  });
});
