// An address with nothing behind it (PRD, FR-29; DESIGN.md, Interface Components): one dark
// panel standing in the room, which lights up when it is pointed at or tapped.

import Link from "next/link";
import { Brand } from "./brand";
import "./not-found.css";

export function NotFoundPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="px-6 py-5">
        <Brand />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 pb-24 text-center">
        {/* Nothing to read or to press: it only answers. A tap gives it the focus. */}
        <div className="lost" aria-hidden="true">
          <div className="lost-slab" tabIndex={-1} />
          <div className="lost-floor" />
        </div>
        <h1 className="type-title">This page does not exist.</h1>
        <Link
          href="/"
          className="type-interface inline-flex min-h-11 items-center rounded-full bg-ink px-6 text-ground transition-colors duration-press hover:bg-ink-hover active:bg-ink-active"
        >
          Back to the gallery
        </Link>
      </main>
    </div>
  );
}
