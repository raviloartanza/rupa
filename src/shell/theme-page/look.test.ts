import { describe, expect, it } from "vitest";
import { theme } from "../../../tests/fixtures/theme/theme";
import { addressOf, GROUND_SCRIPT, initialLook, readGround, stored } from "./look";

const night = { palette: "night", pair: "buoy" };
const plain = { palette: "chalk", pair: "plain" };

describe("the look a theme's page opens with", () => {
  it("is the address's when it names one, else the one kept, else the default", () => {
    expect(initialLook(theme, "?palette=night&pair=buoy", "palette=sand")).toEqual(night);
    expect(initialLook(theme, "", "palette=night&pair=buoy")).toEqual(night);
    expect(initialLook(theme, "?utm=x", "palette=night&pair=buoy")).toEqual(night);
    expect(initialLook(theme, "", null)).toEqual(plain);
  });

  it("takes an address that names a look whole, even where part of it is unknown", () => {
    expect(initialLook(theme, "?pair=buoy", "palette=night")).toEqual({ palette: "chalk", pair: "buoy" });
    expect(initialLook(theme, "?palette=</style>", "palette=night")).toEqual(plain);
  });

  it("never trusts what is kept", () => {
    expect(initialLook(theme, "", "palette=%3Cscript%3E&own=12&pair=__proto__")).toEqual(plain);
    expect(initialLook(theme, "", "{not a query}")).toEqual(plain);
  });
});

describe("the address and the storage of a look", () => {
  it("hold only what differs from the default", () => {
    expect(stored(theme, plain)).toBeNull();
    expect(stored(theme, night)).toBe("palette=night&pair=buoy");
    expect(addressOf(theme, plain)).toBe("/themes/fixture");
    expect(addressOf(theme, { ...plain, palette: "sand" })).toBe("/themes/fixture?palette=sand");
  });
});

describe("the ground kept beside a look", () => {
  it("is a colour in the form the engine writes, and nothing else", () => {
    expect(readGround("oklch(0.17 0.012 265)")).toBe("oklch(0.17 0.012 265)");
    for (const kept of [null, "", "red", "url(https://example.test/x)", "oklch(0.17 0.012 265);} body{display:none", "oklch(a b c)"]) expect(readGround(kept), String(kept)).toBeUndefined();
  });
});

describe("the first script's ground", () => {
  /** What the script sets on the root for an address, with this in storage. */
  const set = (pathname: string, kept: Record<string, string>) => {
    const properties: Record<string, string> = {};
    const document = { documentElement: { style: { setProperty: (name: string, value: string) => (properties[name] = value) } } };
    new Function("location", "localStorage", "document", GROUND_SCRIPT)({ pathname }, { getItem: (key: string) => kept[key] ?? null }, document);
    return properties;
  };

  it("is the one kept for the theme of the address, where it is a colour", () => {
    expect(set("/themes/toy-world", { "rupa.ground.toy-world": "oklch(0.2 0.03 290)" })).toEqual({ "--kept-ground": "oklch(0.2 0.03 290)" });
    expect(set("/themes/toy-world", {})).toEqual({});
    expect(set("/themes/toy-world", { "rupa.ground.toy-world": "red;}" })).toEqual({});
    expect(set("/", { "rupa.ground.toy-world": "oklch(0.2 0.03 290)" })).toEqual({});
  });
});
