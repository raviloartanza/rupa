// Which rows are measured, from what was found in the running scene. Each row changes one
// thing about the shipped scene, from outside it. No page, no three.

/** What the running scene turned out to be made of. */
export type Found = {
  /** The pixel ratio it draws at, at step 0, and the screen's own. */
  ratio: number;
  screen: number;
  /** Whether its renderer was reached: three's WebGPU renderer, on WebGPU or WebGL 2. */
  renderer: boolean;
  /** Whether it draws through passes of its own, and which of them can be switched off. */
  passes: boolean;
  dof: boolean;
  bloom: boolean;
  /** Samples of multisampling on the renderer itself. */
  samples: number;
  shadows: boolean;
  /** Whether it turns when its container says so (`data-turn`). */
  turns: boolean;
  /** Reduced motion, under which a scene also draws by itself at each change. */
  calm: boolean;
  /** How many steps the scene can give up. */
  steps: number;
  /** The screens of the story it follows, the hero the first of them: one where it follows none. */
  stations?: number;
  /** Whether the graphics card can be timed. */
  timer: boolean;
  /** Whether the theme names what is pressed on its page (Theme.run), which also scrolls its guide. */
  pressed?: boolean;
  /** False where the guide is not on the page in view, as beside a dashboard. */
  guided?: boolean;
};

export type Config = {
  id: string;
  name: string;
  ratio?: number;
  off?: "dof" | "bloom";
  /** Draw the scene straight to the screen, past every pass. */
  direct?: boolean;
  turning?: boolean;
  /** At rest at this screen of the story. */
  station?: number;
  /** Leave the shadow map as it is while the lamp turns. */
  oldShadow?: boolean;
  /** Drawings a frame. */
  draws?: number;
  /** Take every step of the judge. */
  steps?: boolean;
  /** Press what the theme names, one after another, while it is timed. */
  press?: boolean;
  /** Scroll down through the guide while it is timed. */
  guide?: boolean;
  /** Build the scene anew with this many samples: on its passes where it has them, else on the screen. */
  fresh?: { samples: number };
  /** Why the figure is not the shipped scene's own. */
  standIn?: string;
};

export function plan(found: Found): Config[] {
  const { renderer, passes } = found;
  const turns = found.turns && !found.calm;
  const ratios = [1, 1.5, Math.min(found.screen, 2), Math.min(found.screen, 2.5)].filter((ratio, i, all) => Math.abs(ratio - found.ratio) > 0.01 && all.indexOf(ratio) === i).sort((a, b) => a - b);
  const rows: (Config | false)[] = [
    { id: "shipped", name: "As shipped, step 0" },
    ...Array.from({ length: Math.max(0, (found.stations ?? 1) - 1) }, (_, i) => ({ id: `station-${i + 1}`, name: `At rest at station ${i + 1}`, station: i + 1 })),
    ...(renderer ? ratios.map((ratio) => ({ id: `ratio-${ratio}`, name: `Pixel ratio ${ratio}`, ratio })) : []),
    found.dof && { id: "no-dof", name: "Without depth of field", off: "dof" },
    found.bloom && { id: "no-bloom", name: "Without bloom", off: "bloom" },
    passes && { id: "scene-only", name: "The scene alone, no passes", direct: true, standIn: "three draws the scene straight to the screen with a tone mapping of its own, so without any of the passes and what they give: glow, depth of field, smoothed edges" },
    turns && { id: "turning", name: "Turning, shadow redrawn", turning: true },
    turns && found.shadows && { id: "turning-old-shadow", name: "Turning, shadow not redrawn", turning: true, oldShadow: true, standIn: "the scene redraws the shadow whenever it turns. At rest it redraws none, in any row" },
    found.timer && { id: "four", name: "As shipped, 4 drawings a frame", draws: 4 },
    { id: "again", name: "As shipped, again" },
    !!found.pressed && { id: "pressed", name: "While the page is pressed, as the theme says", press: true },
    // Only where the guide stands on the page that is measured.
    !!found.pressed && found.guided !== false && { id: "guide", name: "The guide scrolled, a window a second", guide: true },
    found.steps > 0 && { id: "steps", name: "After all the judge's steps", steps: true },
    // Last, because each of these builds the scene anew.
    renderer && passes && !found.samples && { id: "msaa", name: "4 samples of multisampling", fresh: { samples: 4 }, standIn: "the shipped passes, built with multisampling on the scene's own, which the scene does not ask for" },
    renderer && found.samples > 0 && { id: "no-msaa", name: "Without multisampling", fresh: { samples: 0 }, standIn: "the scene built without the multisampling it asks for" },
  ];
  return rows.filter((row): row is Config => !!row);
}
