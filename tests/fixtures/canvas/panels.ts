// The lab's fifteen sample panels. Their previews are drawn by make-samples.mjs.

import type { CanvasPanel } from "../../../src/canvas/types";

const samples: [slug: string, name: string, accent: string, kinds: string[]][] = [
  ["aurora", "Northlight", "#4b6bff", ["Work tools", "Finance"]],
  ["paper", "Quire", "#c8452b", ["Media", "Portfolios"]],
  ["toy", "Bop Bank", "#ffb703", ["Finance", "Learning"]],
  ["terminal", "Relay", "#2fe47c", ["Developer tools", "Work tools"]],
  ["motorsport", "Apex GP", "#e5251f", ["Events", "Media"]],
  ["comic", "Inkwell", "#ff3d7f", ["Media", "Events"]],
  ["brutal", "Blockwork", "#8fe000", ["Work tools", "Portfolios"]],
  ["glass", "Prism", "#d25a86", ["Work tools", "Events"]],
  ["nature", "Mossfield", "#5fbf74", ["Stays", "Shops"]],
  ["luxury", "Maison Ore", "#b89155", ["Shops", "Stays"]],
  ["precision", "Vector", "#7aa2ff", ["Work tools", "Developer tools"]],
  ["desktop", "Scope 95", "#17a2a8", ["Portfolios", "Learning"]],
  ["hardware", "OP-4", "#ff5a1f", ["Shops", "Media"]],
  ["playground", "Huddle", "#8338ec", ["Learning", "Events"]],
  ["stage", "Lumen One", "#ff8a3a", ["Shops", "Portfolios"]],
];

const preview = (slug: string, view: "desktop" | "mobile") => ({
  video: `/lab-canvas/${slug}-${view}.mp4`,
  still: `/lab-canvas/${slug}-${view}.avif`,
  width: view === "desktop" ? 1280 : 360,
  height: view === "desktop" ? 800 : 778,
});

export const SAMPLES: CanvasPanel[] = samples.map(([slug, name, accent, kinds]) => ({
  slug,
  name,
  accent,
  kinds,
  desktop: preview(slug, "desktop"),
  mobile: preview(slug, "mobile"),
}));
