"use client";

// The canvas as a React component, and all of React the canvas knows.

import { Pencil } from "lucide-react";
import { useEffect, useRef } from "react";
import { createCanvas } from "./canvas";
import { canvasRefusal, type Refusal } from "./support";
import type { CanvasEvents, CanvasHandle, CanvasOptions } from "./types";

type Props = CanvasOptions & {
  className?: string;
  /** The canvas once it is built, and null when it is gone. */
  onHandle?(handle: CanvasHandle | null): void;
  /** It cannot run here: the grid stays. */
  onUnsupported?(reason: Refusal | "failed"): void;
};

const EVENTS: (keyof CanvasEvents)[] = [
  "onReady",
  "onFront",
  "onPress",
  "onMove",
  "onDrag",
  "onLeft",
  "onPlayRefused",
  "onQuality",
  "onTooSlow",
  "onLost",
];

/**
 * Builds the canvas once, from the props it is mounted with; later changes go through the
 * handle. Callbacks are always the latest ones. Give the element a size with `className`.
 */
export function CanvasView({ className, onHandle, onUnsupported, ...options }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const pencil = useRef<HTMLSpanElement>(null);
  const latest = useRef({ options, onHandle, onUnsupported });

  useEffect(() => {
    latest.current = { options, onHandle, onUnsupported };
  });

  useEffect(() => {
    const events = Object.fromEntries(
      EVENTS.map((name) => [
        name,
        (...args: unknown[]) => (latest.current.options[name] as ((...all: unknown[]) => void) | undefined)?.(...args),
      ]),
    ) as CanvasEvents;
    const handle = createCanvas(container.current!, { ...latest.current.options, ...events }, pencil.current!.firstElementChild!);
    if (!handle) {
      latest.current.onUnsupported?.(canvasRefusal() ?? "failed");
      return;
    }
    latest.current.onHandle?.(handle);
    return () => {
      latest.current.onHandle?.(null);
      handle.dispose();
    };
  }, []);

  return (
    <>
      <div ref={container} className={className} />
      {/* The canvas writes its labels by hand: this is the drawing of the pencil it copies. */}
      <span ref={pencil} hidden>
        <Pencil size={14} />
      </span>
    </>
  );
}
