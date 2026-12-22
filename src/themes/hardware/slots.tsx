// What this theme puts in the app screen's slots: decoration only, styled in recipes.css.
export const slots = {
  // A power lamp beside the name.
  brand: <span className="lamp" data-on />,
  // Slots cut into the panel to let the heat out, at the foot of the menu and in the dialog.
  navFoot: <span className="vents" />,
  dialog: <span className="vents" />,
  // An empty list is a meter at rest.
  empty: <span className="blank-meter" />,
};
