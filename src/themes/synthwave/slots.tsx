// What this theme puts in the app screen's slots: decoration only, styled in recipes.css. The
// chart is drawn as two lines of light.
export const slots = {
  chart: "lines" as const,
  // An empty list is a road with nothing on it, running to where the sun was.
  empty: (
    <svg className="vista" data-drawing="" viewBox="0 0 120 64" aria-hidden="true">
      <path d="M4 34h112M42 34a18 18 0 0 1 36 0M52 36 14 62M68 36l38 26M60 40v4M60 49v5M60 59v5" />
    </svg>
  ),
};
