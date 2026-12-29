// The frame's own root: nothing of the shell's styles or typefaces reaches a theme.
import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// A page of the theme that is built before it comes is laid out as it will be, seen by no one,
// and nothing in it moves yet: its own arrival begins as it comes.
// From one page to another (frame/movement.ts): the one in view slides aside and melts into the
// theme's ground while the next comes from the other side, about 700 ms on `travel`, after its
// first picture has stood a moment; turned back, it goes the same way back.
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
[data-page][data-unseen] { position: fixed; inset: 0; z-index: -1; overflow: hidden; opacity: 0; visibility: hidden; pointer-events: none; }
[data-page][data-unseen] *, [data-page][data-unseen] *::before, [data-page][data-unseen] *::after { animation: none !important; }
:root[data-moving] { --side: 1; --way: 700ms cubic-bezier(0.6, 0, 0.25, 1) 50ms both; }
:root[data-moving="back"] { --side: -1; }
:root[data-moving="calm"] { --side: 0; --way: 120ms linear 50ms both; }
:root[data-moving]::view-transition { background: var(--color-ground); }
:root[data-moving]::view-transition-group(root) { animation: none; }
:root[data-moving]::view-transition-old(root) { mix-blend-mode: plus-lighter; animation: page-goes var(--way); }
:root[data-moving]::view-transition-new(root) { mix-blend-mode: plus-lighter; mask-image: none; animation: page-comes var(--way); }
@keyframes page-goes { to { opacity: 0; translate: calc(var(--side) * -6vw) 0; } }
@keyframes page-comes { from { opacity: 0; translate: calc(var(--side) * 6vw) 0; } }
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
