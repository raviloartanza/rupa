import { describe, expect, it } from "vitest";
import { withStates } from "./states";

describe("the styles of the guide's copies", () => {
  it("answer an attribute as they answer the pointer and the keyboard, with the same weight", () => {
    expect(withStates(".button:hover { color: var(--color-ink); }")).toBe('.button:is(:hover, [data-state~="hover"]) { color: var(--color-ink); }');
    expect(withStates(":focus-visible { outline: 0; } a:active, .dim:active::-webkit-slider-thumb {}")).toBe(
      ':is(:focus-visible, [data-state~="focus"]) { outline: 0; } a:is(:active, [data-state~="active"]), .dim:is(:active, [data-state~="active"])::-webkit-slider-thumb {}',
    );
    expect(withStates(".field:focus-within {} .step:not(:has(:focus-visible)) {}")).toBe(
      '.field:is(:focus-within, [data-state~="focus-within"]) {} .step:not(:has(:is(:focus-visible, [data-state~="focus"]))) {}',
    );
  });

  it("leave a media query and every other word as it was", () => {
    const css = "@media (hover: hover) and (pointer: fine) {} @media (hover:hover) {} .x:disabled, .x:focus-visible-ring {} /* focus */";
    expect(withStates(css)).toBe(css);
  });
});
