// The frame's own root: nothing of the shell's styles or typefaces reaches a theme.
import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// A frame whose address carries settings stays unpainted until they are applied, and is
// shown after four seconds whatever happens.
const PENDING = `html[data-pending] body { visibility: hidden; animation: frame-show 0s 4s forwards !important; }
@keyframes frame-show { to { visibility: visible; } }`;

export default function FrameLayout({ children }: LayoutProps<"/frame">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <style>{PENDING}</style>
        {/* It has to run before the first paint, so it is neither async nor deferred. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/frame-boot.js" />
      </head>
      <body>{children}</body>
    </html>
  );
}
