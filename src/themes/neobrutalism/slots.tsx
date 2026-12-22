// What this theme puts in the app screen's slots: decoration only, styled in recipes.css.
export const slots = {
  // A star, sawn from a block, beside the name.
  brand: <span className="burr" />,
  navFoot: <span className="sign">Heavy stuff only</span>,
  // An empty list is one big star with nothing to do.
  empty: <span className="burr burr-big" />,
  // Hazard stripes across the head of a new order.
  dialog: <span className="hazard" />,
};
