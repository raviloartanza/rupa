// What this theme puts in the app screen's slots: decoration only, styled in recipes.css.
export const slots = {
  brand: <span className="bloom-mark" />,
  navFoot: <span className="sprig" />,
  // One ornament a view: a tendril under the heading.
  header: <span className="tendril" />,
  // An empty list is a bud that has not opened.
  empty: <span className="bud-mark" />,
  dialog: <span className="tendril" />,
  // The two series are drawn as stems.
  chart: "lines" as const,
};
