// The shell's document: its typefaces, and the chosen mode in place before the first
// paint. Its two roots are its pages' layout and the page for an unknown address.

import type { ReactNode } from "react";
import { antonio, geistMono, instrument } from "./fonts";
import { comingScript } from "./gallery/coming";
import { MODE_SCRIPT } from "./mode";
import { GROUND_SCRIPT } from "./theme-page/look";

const faces = [antonio, instrument, geistMono].map((face) => face.variable).join(" ");

export function ShellDocument({ children }: { children: ReactNode }) {
  return (
    // The script below may set data-mode before React runs.
    <html lang="en" className={faces} suppressHydrationWarning>
      {/* The root of the App Router's document, which next/head has nothing to do with. */}
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        {/* A chosen mode has to be in place before the first paint. The script is a constant of our own. */}
        {/* nosemgrep: typescript.react.security.audit.react-dangerouslysetinnerhtml.react-dangerouslysetinnerhtml */}
        <script dangerouslySetInnerHTML={{ __html: MODE_SCRIPT }} />
        {/* The served grid waits where the canvas is about to take over. A constant of our own too. */}
        {/* nosemgrep: typescript.react.security.audit.react-dangerouslysetinnerhtml.react-dangerouslysetinnerhtml */}
        <script dangerouslySetInnerHTML={{ __html: comingScript }} />
        {/* A theme's address begins on the ground it was last seen in. A constant of our own too. */}
        {/* nosemgrep: typescript.react.security.audit.react-dangerouslysetinnerhtml.react-dangerouslysetinnerhtml */}
        <script dangerouslySetInnerHTML={{ __html: GROUND_SCRIPT }} />
      </head>
      <body className="type-body bg-ground text-ink antialiased">{children}</body>
    </html>
  );
}
