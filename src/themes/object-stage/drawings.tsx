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

/** An unlit bulb with its measures: what an empty place shows. */
export const Bulb = () => (
  <svg className="sketch" viewBox="0 0 120 150" aria-hidden="true" data-drawing="">
    <path d="M45 96c-4-12-19-20-19-42a34 34 0 0 1 68 0c0 22-15 30-19 42zM45 96h30v24H45zM45 104h30M45 112h30M52 120v6h16v-6" />
    <path d="M50 96l-4-36 8 10 6-12 6 12 8-10-4 36" />
    <path className="measure" d="M12 20v108M6 20h12M6 128h12M26 142h68M26 136v12M94 136v12" />
  </svg>
);
