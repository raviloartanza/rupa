"use client";

import { useEffect, useRef } from "react";
import { motion } from "../../motion";
import { Stitch } from "../stitch";
import { tapeMeasure } from "./tape";

/** The printed hundreds, counted from the hook at the tape's end, as on a real one. */
const HUNDREDS = Array.from({ length: 40 }, (_, i) => (i + 1) * 100);

export function TapeMeasure() {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => motion((conditions) => tapeMeasure(row.current!, conditions)), []);
  return (
    <div ref={row} className="tape">
      <span className="tape-case" aria-hidden="true" />
      <div className="tape-window">
        <div className="tape-clip" aria-hidden="true">
          <div className="tape-strip">
            {HUNDREDS.map((hundred) => (
              <span key={hundred} style={{ right: hundred }}>
                {hundred}
              </span>
            ))}
          </div>
        </div>
        <div className="tape-hook" role="slider" tabIndex={0} aria-label="Tape measure" aria-valuemin={0} aria-valuemax={1440} aria-valuenow={56}>
          <Stitch />
        </div>
        <span className="tape-reading type-measure" aria-hidden="true" />
      </div>
    </div>
  );
}
