"use client";

// The seam (DESIGN.md, Effects): a thread that runs down through the three steps as the
// page is scrolled, the needle 24 px ahead of the stitches, sewing each drawing together.

import { useEffect, useRef } from "react";
import { motion } from "../../motion";
import { sewSeam } from "./sew";

export function Seam() {
  const seam = useRef<SVGSVGElement>(null);
  useEffect(() => motion(({ reduced }) => sewSeam(seam.current!, { reduced })), []);
  return (
    <svg ref={seam} className="seam" aria-hidden="true" focusable="false">
      <mask id="seam-sewn" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
        <path className="seam-reveal" />
      </mask>
      <path className="seam-thread" mask="url(#seam-sewn)" />
      <path className="seam-lead" />
      <g className="seam-needle">
        {/* Point forward along the thread, its eye behind, where the thread goes in. */}
        <path d="M-2 0 C6 -2.6 18 -1.6 30 0 C18 1.6 6 2.6 -2 0 Z" />
        <path className="eye" d="M2 0 h6" />
      </g>
    </svg>
  );
}
