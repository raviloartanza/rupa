// What this theme puts in the app screen's slots: decoration only, styled in recipes.css.
export const slots = {
  // A centre mark, as on every sheet, beside the name.
  brand: <span className="centre-mark" />,
  // The sheet's title block at the foot of the navigation.
  navFoot: (
    <span className="block-mini">
      <span>Dwg. 0042</span>
      <span>Scale 1:1</span>
      <span>Rev C</span>
    </span>
  ),
  header: <span className="stamp">Rev C</span>,
  // An empty list is a view with nothing drawn in it yet: its centre lines only.
  empty: (
    <svg className="blank" data-drawing="" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="38" />
      <path d="M60 6v108M6 60h108" />
    </svg>
  ),
  dialog: <span className="block-mini"><span>Form A4</span><span>Sheet 1 of 1</span></span>,
};
