"use client";

// The frame of a theme, with the switch between its two views. On the laptop and the
// tablet it is a true 1440 px page scaled to fit; on the phone it is the phone's view.

import { useEffect, useRef, useState } from "react";
import { Stitch } from "./stitch";

const VIEWS = { landing: "Landing", app: "App screen" } as const;
const LAPTOP = 1440;

export function ThemeFrame({ slug, name }: { slug: string; name: string }) {
  const [view, setView] = useState<keyof typeof VIEWS>("landing");
  const box = useRef<HTMLDivElement>(null);
  // The frame is opened once its scale is known: resized after, everything in it jumps.
  const [scaled, setScaled] = useState(false);

  useEffect(() => {
    const element = box.current!;
    const fit = new ResizeObserver(() => {
      const scale = window.matchMedia("(min-width: 768px)").matches ? element.clientWidth / LAPTOP : 1;
      element.style.setProperty("--scale", String(scale));
      setScaled(true);
    });
    fit.observe(element);
    return () => fit.disconnect();
  }, []);

  return (
    <>
      <div role="group" aria-label="View" className="switch theme-views">
        {Object.entries(VIEWS).map(([value, label]) => (
          <button
            key={value}
            type="button"
            className="switch-option type-interface"
            aria-pressed={view === value}
            onClick={() => setView(value as keyof typeof VIEWS)}
          >
            {label}
            <Stitch />
            <Stitch under />
          </button>
        ))}
      </div>
      <div ref={box} className="theme-frame">
        {scaled && <iframe key={view} src={`/frame/${slug}/${view}`} title={`${name}, ${VIEWS[view].toLowerCase()}`} />}
      </div>
    </>
  );
}
