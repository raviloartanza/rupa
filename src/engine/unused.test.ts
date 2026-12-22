import { describe, expect, it } from "vitest";
import { fixture } from "./fixture";
import { unreadTokens } from "./unused";

describe("the tokens a theme never reads", () => {
  const theme = { ...fixture, tokens: { ...fixture.tokens, "shadow-raised": "0 0 1px var(--color-shade)", "fixture-own": "1", "fixture-spare": "2" } };
  const files = 'a { box-shadow: var(--shadow-raised); color: var( --color-ink ); } token("--duration-quick"); tokens["color-accent"]; next[\'fixture-own\'];';
  const unread = unreadTokens(theme, files);

  it("counts a name its stylesheet, script, or object reads, and one another token stands on", () => {
    for (const name of ["shadow-raised", "color-shade", "color-ink", "duration-quick", "color-accent", "fixture-own"]) expect(unread).not.toContain(name);
  });

  it("names the rest, the theme's own among them, and never the scheme", () => {
    for (const name of ["color-scrim", "color-danger-soft", "color-ink-soft", "fixture-spare", "space-md"]) expect(unread).toContain(name);
    expect(unread).not.toContain("scheme");
  });
});
