// What this theme puts in the app screen's slots: decoration only, styled in recipes.css.
export const slots = {
  // A bead of chrome beside the name.
  brand: <span className="bead" />,
  navFoot: <span className="note-foot">Poured, not pressed</span>,
  // An empty list is one large bead with two small ones pulling away.
  empty: <span className="bead bead-big" />,
  // A run of metal across the head of a new order.
  dialog: <span className="run" />,
};
