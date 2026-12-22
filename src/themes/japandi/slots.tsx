// What this theme puts in the app screen's slots: decoration only, styled in recipes.css.
export const slots = {
  // The window light lies over the desk too.
  backdrop: <span className="window-light" />,
  // Two river stones beside the name.
  brand: <span className="stones" />,
  // An empty list is an empty bowl.
  empty: <span className="thing" data-thing="bowl" />,
  // The two series are drawn as two strokes of a brush, not as bars.
  chart: "lines" as const,
};
