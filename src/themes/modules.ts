// The code a theme runs in the browser, each module fetched only by its own frame.
import type { ComponentType } from "react";
import type { Tokens } from "../engine/types";
import { found } from "./modules.gen";

/** A theme's `motion.js` and `scene.js`, once mounted: what a frame does with either. */
export type Moving = { start: () => void; stop: () => void; seek: (seconds: number) => void; dispose: () => void };

/** One thing a scene can give up to draw faster, and take back again. */
export type Step = { take: () => void; undo: () => void };

/** The scene also follows the look, and names what it can give up, what is missed least first (NFR-03). */
export type Scene = Moving & { update: (tokens: Tokens) => void; steps?: Step[] };

export type MotionModule = { mount: (root: HTMLElement) => Moving };
export type SceneModule = {
  /** Every custom property `mount` reads, by its name without the dashes. */
  tokenNames: string[];
  mount: (container: HTMLElement, tokens: Tokens, options: { files?: string }) => Promise<Scene>;
};

/** `pages`: a theme with a dashboard gives each of its two pages apart, to be drawn when it is asked for. */
export type ThemeModules = { motion: () => Promise<MotionModule>; scene?: () => Promise<SceneModule>; pages?: Partial<Record<"landing" | "dashboard", () => Promise<ComponentType>>> };

export const modules: Record<string, ThemeModules> = found;
