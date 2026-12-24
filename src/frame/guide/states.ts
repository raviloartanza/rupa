// The guide shows each state of a component beside the others (docs/ARCHITECTURE.md, A theme).
// A pointer and a keyboard cannot be in five places at once, so the frame's copy of a theme's
// styles answers an attribute as it answers them. `:is()` weighs what its heaviest argument
// weighs, and both arguments weigh the same, so no rule wins that did not win before, and a
// prompt carries the styles as they were written.

const NAMES: Record<string, string> = { hover: "hover", "focus-visible": "focus", active: "active", "focus-within": "focus-within" };

// Not the media feature `hover`, which may be written without its space.
const STATE = /(?<!\(hover):(hover|focus-visible|focus-within|active)(?![\w-])/g;

export const withStates = (css: string): string => css.replace(STATE, (written, state: string) => `:is(${written}, [data-state~="${NAMES[state]}"])`);
