"use client";

import { useEffect, useRef } from "react";
import { motion } from "../../motion";
import { letOutHeadline } from "./headline";

/**
 * Two lines on the laptop, one a phrase on the tablet, four on the phone. From the
 * tablet up the letters are taken in a little, so a line fits its width.
 */
export function DisplayLine() {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(
    () => motion(({ reduced, fine }) => (reduced ? undefined : letOutHeadline(heading.current!, { fine }))),
    [],
  );
  // The gap between the phrases keeps the descender of "Try" clear of the line under it,
  // and the negative margin lines the letters up with the logo.
  return (
    <h1 ref={heading} className="display-line type-display">
      <span className="phrase block lg:inline">Try it on.</span> <span className="phrase mt-[0.06em] block lg:inline">Alter it.</span>{" "}
      <span className="phrase mt-[0.06em] block">
        <span className="block md:inline">Take the</span> <span className="block md:inline">pattern.</span>
      </span>
    </h1>
  );
}
