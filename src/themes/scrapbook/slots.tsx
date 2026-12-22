// What this theme puts in the app screen's slots: decoration only, styled in recipes.css.
export const slots = {
  // An empty list is an envelope with nothing in it, cut from paper.
  empty: (
    <svg className="cut" data-drawing="" viewBox="0 0 120 74" aria-hidden="true">
      <path className="p" d="M14 14h92v52H14z" />
      <path className="y" d="M14 66l46-32 46 32z" />
      <path className="w" d="M14 14h92l-46 32z" />
    </svg>
  ),
};
