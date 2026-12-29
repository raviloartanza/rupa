// The small drawings the controls are made with, as the examples of the guide set them.

/** The switch's plate, nut, pilot lamp, and lever. */
export const Lever = () => (
  <svg className="lever" viewBox="0 0 68 44" aria-hidden="true" data-drawing="">
    <rect className="plate" x="2" y="19" width="64" height="22" rx="11" />
    <circle className="screw" cx="12" cy="30" r="2.5" />
    <circle className="pilot" cx="56" cy="30" r="3.5" />
    <path className="nut" d="M44 30l-5 8.5H29L24 30l5-8.5h10z" />
    <circle className="socket" cx="34" cy="30" r="4.5" />
    <g className="arm">
      <path className="rod" d="M34 30V10" />
      <circle className="ball" cx="34" cy="9" r="6" />
      <circle className="glint" cx="32" cy="7" r="1.6" />
    </g>
  </svg>
);

/** The tick punched into a rivet's head. */
export const Tick = () => (
  <svg className="tick" viewBox="0 0 24 24" aria-hidden="true" data-drawing="">
    <path d="M7 12.5l3.5 3.5L17 8.5" />
  </svg>
);

/** A search field's loupe. */
export const Loupe = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" data-drawing="">
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="M15.5 15.5 21 21" />
  </svg>
);

/** A bare plinth, the place of what is missing drawn over it, with its measure: what an empty place shows. */
export const Plinth = () => (
  <svg className="sketch" viewBox="0 0 120 150" aria-hidden="true" data-drawing="">
    <path d="M24 112c0-6 16-11 36-11s36 5 36 11-16 11-36 11-36-5-36-11zM24 112v14c0 6 16 11 36 11s36-5 36-11v-14" />
    <path className="measure" d="M40 112V52c0-11 9-20 20-20s20 9 20 20v60" />
    <path className="measure" d="M12 32v105M6 32h12M6 137h12" />
  </svg>
);
