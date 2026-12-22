// What a frame shows for a theme there is not. The shell's pages have their own, and so has
// an unknown address (global-not-found.tsx); a frame takes nothing from the shell.
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Page not found | Rupa" };

export default function NotFound() {
  return (
    <main style={{ display: "grid", placeContent: "center", minHeight: "100vh", fontFamily: "system-ui, sans-serif" }}>
      <h1>This page does not exist.</h1>
    </main>
  );
}
