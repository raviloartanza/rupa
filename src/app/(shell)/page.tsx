import type { Metadata } from "next";
import { entriesOf } from "@/shell/gallery/entries";
import { Gallery } from "@/shell/gallery/gallery";
import { previewsOf, shown } from "@/themes";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** The gallery: served as the grid, with every theme a link with its still (PRD, FR-03). */
export default function Home() {
  return <Gallery entries={entriesOf(shown, previewsOf)} />;
}
