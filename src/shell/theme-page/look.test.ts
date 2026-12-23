import { describe, expect, it } from "vitest";
import { theme } from "../../../tests/fixtures/theme/theme";
import { addressOf, initialLook, stored } from "./look";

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
