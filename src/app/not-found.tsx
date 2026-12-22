// An address that matches no route. With two root layouts, this page has neither.
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Page not found | Rupa" };

export default function NotFound() {
  return (
    <main style={{ display: "grid", placeContent: "center", minHeight: "100vh", fontFamily: "system-ui, sans-serif" }}>
      <h1>This page does not exist.</h1>
    </main>
  );
}
