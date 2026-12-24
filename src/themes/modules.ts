// The code a theme runs in the browser, each module fetched only by its own frame.
import type { Tokens } from "../engine/types";
import { found } from "./modules.gen";

/** A theme's `motion.js` and `scene.js`, once mounted: what a frame does with either. */
export type Moving = { start: () => void; stop: () => void; seek: (seconds: number) => void; dispose: () => void };

/** The scene also follows the look, and names what it can give up (NFR-03). */
export type Scene = Moving & { update: (tokens: Tokens) => void; steps?: (() => void)[] };

export type MotionModule = { mount: (root: HTMLElement) => Moving };
export type SceneModule = {
  /** Every custom property `mount` reads, by its name without the dashes. */
  tokenNames: string[];
  mount: (container: HTMLElement, tokens: Tokens, options: { files?: string }) => Promise<Scene>;
};

export type ThemeModules = { motion: () => Promise<MotionModule>; scene?: () => Promise<SceneModule> };

export const modules: Record<string, ThemeModules> = found;
