// The shell's document: its typefaces, and the chosen mode in place before the first
// paint. Its two roots are its pages' layout and the page for an unknown address.

import type { ReactNode } from "react";
import { anybody, antonio, instrument, martian } from "./fonts";
import { MODE_SCRIPT } from "./mode";

const faces = [antonio, anybody, instrument, martian].map((face) => face.variable).join(" ");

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
      </head>
      <body className="type-body bg-ground text-ink antialiased">{children}</body>
    </html>
  );
}
