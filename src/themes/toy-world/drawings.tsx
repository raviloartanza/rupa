// The small drawings the toys are made with, as the examples of the guide set them.

/** A small worried face: what stands beside a field that is wrong. */
export const Worried = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" data-drawing="">
    <circle cx="12" cy="12" r="10" />
    <path d="M8.5 9v1M15.5 9v1M7.5 16.5q2.200-3 4.500-1t4.500-.500" />
  </svg>
);

/** A search field's loupe. */
export const Loupe = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" data-drawing="">
    <circle cx="10.5" cy="10.5" r="7" />
    <path d="M16 16l5 5" />
  </svg>
);

/** The figure who holds a note up: a round head over a coloured coat. */
export const Bearer = () => (
  <svg viewBox="0 0 40 48" aria-hidden="true" data-drawing="">
    <path className="cap" d="M7 46V34c0-7 6-11 13-11s13 4 13 11v12z" />
    <path className="face" d="M20 3a10 10 0 1 0 .01 0z" />
    <path d="M16.500 12v1M23.500 12v1M17 17q3 2.500 6 0M7 34 2 24M33 34l5-10" />
  </svg>
);

/** A small island with a bare pole: what an empty place shows. */
export const Isle = () => (
  <svg viewBox="0 0 144 112" aria-hidden="true" data-drawing="">
    <path className="water" d="M6 82q18-10 36 0t36 0 36 0 24 0v12q0 12-20 12H26q-20 0-20-12z" />
    <path className="isle" d="M28 82q6-26 44-26t44 26q-22 8-44 8t-44-8z" />
    <path className="green" d="M46 66q8-16 28-14t24 16q-12 4-26 4t-26-6z" />
    <path className="pole" d="M72 56V14" />
    <path className="cloth" d="M72 16h30l-8 9 8 9H72z" />
  </svg>
);

/** The little train that shows how far the work has come. */
export const Engine = () => (
  <span className="train" aria-hidden="true">
    <svg viewBox="0 0 48 28" data-drawing="">
      <path d="M3 8h14v12H3zM19 4h9v16h-9zM28 11h12a5 5 0 0 1 5 5v4H28z" />
      <path d="M34 11V5h5v6" />
      <circle cx="9" cy="22" r="4" />
      <circle cx="23" cy="22" r="4" />
      <circle cx="37" cy="22" r="4" />
    </svg>
  </span>
);
