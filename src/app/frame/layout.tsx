// The frame's own root: nothing of the shell's styles or typefaces reaches a theme.
import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// A frame whose address carries a look stays unpainted until it is applied, and is shown
// after four seconds whatever happens. Paused, nothing moves by itself. A new look comes in
// from the lower edge with a soft front, over the shell's `light` (900 ms) on its `settle`.
// With a new typeface the front is narrow: two faces seen through each other are a blur.
// Under the dock, `--room-below` is what it covers of the lower edge (theme-page.css) and a
// little more, for a theme to keep clear of, as a page does a safe area. A theme declares it 0.
const FRAME = `html[data-pending] body { visibility: hidden; animation: frame-show 0s 4s forwards !important; }
@keyframes frame-show { to { visibility: visible; } }
[data-paused] *, [data-paused] *::before, [data-paused] *::after { animation-play-state: paused !important; }
::view-transition { pointer-events: none; }
::view-transition-old(root) { animation: none; mix-blend-mode: normal; }
::view-transition-new(root) { mix-blend-mode: normal; mask-image: linear-gradient(to top, #000 34%, #0000 66%); mask-size: 100% 300%; animation: look-spread 900ms cubic-bezier(0.35, 0.3, 0.1, 1) both; }
@keyframes look-spread { from { mask-position: 0 0; } to { mask-position: 0 100%; } }
:root[data-retyped]::view-transition-new(root) { mask-image: linear-gradient(to top, #000 47%, #0000 53%); }
:root[data-docked] { --room-below: 88px; }
@media (max-width: 1179px) { :root[data-docked] { --room-below: 140px; } }
@media (orientation: landscape) and (max-height: 500px) and (min-width: 600px) { :root[data-docked] { --room-below: 80px; } }`;

export default function FrameLayout({ children }: LayoutProps<"/frame">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <style>{FRAME}</style>
        {/* It has to run before the first paint, so it is neither async nor deferred. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/frame-boot.js" />
      </head>
      <body>{children}</body>
    </html>
  );
}
