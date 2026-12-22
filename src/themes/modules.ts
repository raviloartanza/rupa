// The code a theme runs in the browser, each module fetched only by its own frame.
import type { Tokens } from "../engine/types";

/** motion.js: moves the pieces under root; returns what stops it. */
type Motion = { start: (root: HTMLElement) => () => void };

export type LiveObject = { update: (tokens: Tokens) => void; start: () => void; stop: () => void; dispose: () => void };
/** object.js, as far as a frame uses it. */
type ObjectModule = { mount: (container: HTMLElement, tokens: Tokens) => LiveObject };

export const modules: Record<string, { motion: () => Promise<Motion>; object: () => Promise<ObjectModule> }> = {
  claymorphism: {
    motion: () => import("./claymorphism/motion.js"),
    object: () => import("./claymorphism/object.js"),
  },
  "retro-os": {
    motion: () => import("./retro-os/motion.js"),
    object: () => import("./retro-os/object.js"),
  },
  terminal: {
    motion: () => import("./terminal/motion.js"),
    object: () => import("./terminal/object.js"),
  },
  swiss: {
    motion: () => import("./swiss/motion.js"),
    object: () => import("./swiss/object.js"),
  },
  hardware: {
    motion: () => import("./hardware/motion.js"),
    object: () => import("./hardware/object.js"),
  },
  japandi: {
    motion: () => import("./japandi/motion.js"),
    object: () => import("./japandi/object.js"),
  },
  blueprint: {
    motion: () => import("./blueprint/motion.js"),
    object: () => import("./blueprint/object.js"),
  },
  "art-deco": {
    motion: () => import("./art-deco/motion.js"),
    object: () => import("./art-deco/object.js"),
  },
};
