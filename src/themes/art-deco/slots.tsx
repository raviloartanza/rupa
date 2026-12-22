// What this theme puts in the app screen's slots: decoration only, styled in recipes.css.
import { Sunburst } from "./fan";

export const slots = {
  brand: <Sunburst className="brand-fan" />,
  // The floor's number, set opposite the person signed in, so that the two sides weigh alike.
  navFoot: <span className="floor-mark">XXI</span>,
  // An empty list is a folded fan.
  empty: <Sunburst className="shut-fan" />,
  dialog: <Sunburst className="crown-fan" />,
};
