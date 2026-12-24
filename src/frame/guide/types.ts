// What a theme gives the skeleton of its guide (docs/ARCHITECTURE.md, A theme): for each core
// component a specimen, and its own icons. The skeleton names them, orders them, reads the
// figures from the tokens in force, and plays the motion again.
import type { ReactNode } from "react";
import type { Part } from "../../engine/types";

export type State = "rest" | "hover" | "focus" | "active" | "disabled" | "selected" | "checked" | "invalid" | "open" | "empty" | "busy" | "current";

/** The states each component shows at least, in every theme (PRD, The theme). */
export const STATES: Record<Part, readonly State[]> = {
  button: ["rest", "hover", "focus", "active", "disabled", "busy"],
  link: ["rest", "hover", "focus", "active", "current"],
  segmented: ["rest", "hover", "focus", "active", "selected", "disabled"],
  menu: ["rest", "hover", "focus", "active", "open", "disabled"],
  input: ["rest", "hover", "focus", "invalid", "disabled"],
  textarea: ["rest", "hover", "focus", "invalid", "disabled"],
  search: ["rest", "hover", "focus", "empty", "busy", "disabled"],
  select: ["rest", "hover", "focus", "open", "disabled"],
  checkbox: ["rest", "hover", "focus", "active", "checked", "disabled"],
  radio: ["rest", "hover", "focus", "active", "checked", "disabled"],
  switch: ["rest", "hover", "focus", "active", "checked", "disabled"],
  slider: ["rest", "hover", "focus", "active", "disabled"],
  navigation: ["rest", "hover", "focus", "active", "current"],
  tabs: ["rest", "hover", "focus", "active", "selected", "disabled"],
  accordion: ["rest", "hover", "focus", "open", "disabled"],
  card: ["rest", "hover", "focus", "selected"],
  list: ["rest", "hover", "focus", "selected"],
  table: ["rest", "hover", "focus", "selected", "empty"],
  badge: ["rest"],
  avatar: ["rest", "empty"],
  tooltip: ["rest", "hover", "focus"],
  dialog: ["open", "busy"],
  message: ["rest", "busy"],
  progress: ["rest", "busy", "empty"],
  empty: ["empty"],
};

/** What the copy of a state is given, to put on the element the state belongs to. */
export type Pose = { "data-state"?: string; disabled?: true };

/** The pose the skeleton hands a specimen for a state: an attribute stands in for a pointer or a keyboard. */
export const poseOf = (state: State): Pose =>
  state === "disabled" ? { disabled: true } : state === "hover" || state === "focus" || state === "active" ? { "data-state": state } : {};

/** One movement, in figures; `duration` and `ease` are names of tokens. */
export type Motion = { when: string; what: string; duration?: string; ease?: string };

/** One thing "Play again" does, `at` this many milliseconds, to what `on` finds in the example. */
export type Act = { at: number; on?: string } & (
  | { state: string }
  | { press: true }
  | { attr: [name: string, value: string | null] }
  | { value: string }
);

/** The tokens a component is made of, by what they give it. */
export type Figures = Partial<Record<"colour" | "type" | "corners" | "spacing" | "shadow", string[]>>;

export type Specimen = {
  /** One line about what it is for. */
  about?: string;
  /** The large example, which works, marked `data-part`. */
  example: ReactNode;
  /** The states shown beside each other, and how each is drawn. */
  states: State[];
  show: (pose: Pose, state: State) => ReactNode;
  style: Figures;
  motion: Motion[];
  replay: Act[];
  /** How much room the example asks for. */
  size?: "low" | "wide" | "tall";
};

export type Specimens = {
  title: string;
  lead: string;
  /** A word of the application, set in every level of type. */
  sample: string;
  /** The theme's own icons, by name, each drawn on a square of 24. */
  icons: Record<string, ReactNode>;
  parts: Partial<Record<Part, Specimen>>;
};
