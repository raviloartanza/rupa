import { describe, expect, it } from "vitest";
import type { Entry } from "./entries";
import { countsOf, firstOf, isOn, matching, NOTHING, readQuery, toggle, writeQuery } from "./find";

const preview = { video: "", still: "", width: 1, height: 1 };
const entry = (slug: string, more: Partial<Entry>): Entry => ({
  slug,
  name: slug,
  otherNames: [],
  traits: [],
  mood: "calm",
  kinds: ["shops"],
  tone: "light",
  accent: "red",
  ground: "white",
  desktop: preview,
  mobile: preview,
  ...more,
});

const entries = [
  entry("paper", { name: "Quire", traits: ["serif"], kinds: ["media", "portfolios"], mood: "refined" }),
  entry("toy", { name: "Bop Bank", otherNames: ["clay"], traits: ["3D", "rounded"], kinds: ["finance", "learning"], mood: "playful" }),
  entry("terminal", { name: "Relay", tone: "dark", kinds: ["developer-tools", "work-tools"], mood: "technical" }),
  entry("stage", { name: "Lumen One", tone: "dark", traits: ["3D"], kinds: ["shops", "portfolios"] }),
];
const slugs = (query: Parameters<typeof matching>[1]) => matching(entries, query).map(({ slug }) => slug);
const q = (text: string) => ({ ...NOTHING, q: text });

describe("search", () => {
  it("finds a theme by name, other name, mood, kind, trait, and tone, as it is typed", () => {
    expect(slugs(q("qui"))).toEqual(["paper"]);
    expect(slugs(q("CLAY"))).toEqual(["toy"]);
    expect(slugs(q("techn"))).toEqual(["terminal"]);
    expect(slugs(q("developer tools"))).toEqual(["terminal"]);
    expect(slugs(q("3d"))).toEqual(["toy", "stage"]);
    expect(slugs(q("serif"))).toEqual(["paper"]);
    expect(slugs(q("dark"))).toEqual(["terminal", "stage"]);
  });

  it("asks every word typed of the same theme", () => {
    expect(slugs(q("dark 3d"))).toEqual(["stage"]);
    expect(slugs(q("light relay"))).toEqual([]);
  });

  it("finds all of them for nothing typed, or only marks", () => {
    expect(slugs(q("   "))).toHaveLength(4);
    expect(slugs(q("--"))).toHaveLength(4);
  });

  it("flies first to a theme whose name it finds", () => {
    const found = matching([entry("a", { name: "Alpha", traits: ["serif"] }), entry("b", { name: "Serif City" })], q("serif"));
    expect(firstOf(found, "serif")?.slug).toBe("b");
    expect(firstOf(matching(entries, q("3d")), "3d")?.slug).toBe("toy");
    expect(firstOf([], "x")).toBeUndefined();
  });
});

describe("filters", () => {
  it("take any of a group's labels, and every group that has one", () => {
    expect(slugs({ ...NOTHING, kind: ["finance", "media"] })).toEqual(["paper", "toy"]);
    expect(slugs({ ...NOTHING, kind: ["portfolios"], tone: ["dark"] })).toEqual(["stage"]);
    expect(slugs({ ...NOTHING, q: "bop", mood: ["calm"] })).toEqual([]);
  });

  it("count what each label would find beside the search and the other groups", () => {
    const counts = countsOf(entries, { ...NOTHING, tone: ["dark"], kind: ["shops"] });
    expect(counts.kind.portfolios).toBe(1);
    expect(counts.kind["work-tools"]).toBe(1);
    expect(counts.kind.media).toBe(0);
    expect(counts.tone).toEqual({ light: 0, dark: 1 });
    expect(counts.mood.calm).toBe(1);
  });

  it("turn a label on and off, in the order the labels stand in", () => {
    const on = toggle(toggle(NOTHING, "mood", "technical"), "mood", "calm");
    expect(on.mood).toEqual(["calm", "technical"]);
    expect(toggle(on, "mood", "calm").mood).toEqual(["technical"]);
    expect(isOn(on)).toBe(true);
    expect(isOn(NOTHING)).toBe(false);
    expect(isOn(q(" "))).toBe(false);
  });
});

describe("the gallery's address", () => {
  const read = (search: string) => readQuery(new URLSearchParams(search));

  it("holds the search and the filters, and comes back to them", () => {
    const query = { q: "3d & more", kind: ["shops", "finance"], mood: ["bold"], tone: ["dark"] } as const;
    const address = writeQuery({ ...query, kind: [...query.kind], mood: [...query.mood], tone: [...query.tone] });
    expect(address).toBe("?q=3d+%26+more&kind=shops&kind=finance&mood=bold&tone=dark");
    expect(read(address)).toEqual(query);
    expect(writeQuery(NOTHING)).toBe("");
  });

  // docs/SECURITY.md, Input Validation: a value that fails becomes the default.
  it("takes nothing it does not know", () => {
    expect(read("?kind=<script>&mood=Calm&tone=blue&page=2")).toEqual(NOTHING);
    expect(read("?kind=shops&kind=shops&kind=nope&tone=dark&tone=dark")).toEqual({ ...NOTHING, kind: ["shops"], tone: ["dark"] });
    expect(read(`?q=${"x".repeat(200)}`).q).toBe("x".repeat(60));
    expect(read("?kind=__proto__&mood=constructor&tone=toString")).toEqual(NOTHING);
    expect(() => read("?q=%E0%A4%A&%=%")).not.toThrow();
  });
});
