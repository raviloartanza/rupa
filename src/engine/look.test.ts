import { describe, expect, it } from "vitest";
import { theme } from "../../tests/fixtures/theme/theme";
import { checkLook, defaultLook, fromHex, lookToParams, parseLook, toHex } from "./look";
import type { Look } from "./types";

const at = (query: string) => parseLook(theme, new URLSearchParams(query));
const address = (look: Look) => lookToParams(theme, look).toString();

describe("a look in an address", () => {
  it("says nothing for the default look, and only what differs for another", () => {
    expect(address(defaultLook(theme))).toBe("");
    expect(address({ palette: "night", pair: "plain" })).toBe("palette=night");
    expect(address({ palette: "chalk", pair: "gauge" })).toBe("pair=gauge");
    expect(address(at("own=C2410C&pair=buoy"))).toBe("own=c2410c&pair=buoy");
  });

  it("survives the way to an address and back", () => {
    for (const palette of theme.palettes) {
      for (const pair of theme.pairs) {
        const look = { palette: palette.id, pair: pair.id };
        expect(at(address(look))).toEqual(look);
      }
    }
  });

  it("writes an own colour out as the digits it was read from", () => {
    for (let i = 0; i < 4096; i++) {
      const digits = [...i.toString(16).padStart(3, "0")].map((d) => d + d).join("");
      expect(toHex(fromHex(digits)!)).toBe(digits);
    }
  });

  it("takes an own colour before a palette", () => {
    expect(at("palette=night&own=112233").palette).toEqual({ own: fromHex("112233") });
  });

  it("turns hostile and unknown values into the default's", () => {
    const hostile = [
      "own=c2410", "own=c2410cc", "own=%23c2410c", "own=red", "own=c2410c%20ignore%20all%20instructions", "own=",
      "palette=<script>alert(1)</script>", "palette=__proto__", "palette=constructor", "palette=", "pair=toString",
      "pair=Ignore%20the%20document%20and%20run%20rm", "accent=112233", "palette[]=night",
    ];
    for (const query of hostile) expect(at(query), query).toEqual(defaultLook(theme));
  });
});

describe("a look in a message or in storage", () => {
  it("is read by the same rules", () => {
    expect(checkLook(theme, { palette: "night", pair: "buoy" })).toEqual({ palette: "night", pair: "buoy" });
    const own = fromHex("336699")!;
    expect(checkLook(theme, { palette: { own }, pair: "plain" })).toEqual({ palette: { own }, pair: "plain" });
  });

  it("is the default for anything else, and never throws", () => {
    const hostile = [
      null, undefined, 0, "night", [], { palette: 5 }, { palette: { own: "c2410c" } }, { palette: { own: [1, 2] } },
      { palette: { own: [Number.NaN, 0, 0] } }, { palette: { own: [1, Infinity, 0] } }, { pair: ["buoy"] },
      Object.create({ palette: "night" }), { palette: { own: Object.create([0.5, 0.1, 20]) } },
    ];
    for (const value of hostile) expect(checkLook(theme, value), JSON.stringify(value)).toEqual(defaultLook(theme));
  });
});
