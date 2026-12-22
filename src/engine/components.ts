/**
 * The interface parts every prompt gives a recipe for, with the class that names each in
 * the markup every theme shares. A part that is inside another one's class comes first,
 * so that each takes its own element.
 */
export const COMPONENTS = [
  ["navigation", "app-nav"],
  ["button", "button"],
  ["link", "link"],
  ["input", "field-input"],
  ["select", "field-select"],
  ["checkbox", "check"],
  ["switch", "switch"],
  ["tabs", "tabs"],
  ["figure", "figure"],
  ["card", "card"],
  ["chart", "chart"],
  ["table", "table"],
  ["status", "status"],
  ["dialog", "dialog"],
  ["toast", "toast"],
  ["empty state", "empty"],
  ["footer", "app-footer"],
] as const;

export type Component = (typeof COMPONENTS)[number][0];
