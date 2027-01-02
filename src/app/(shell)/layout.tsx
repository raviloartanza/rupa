import { LucideProvider } from "lucide-react";
import type { Metadata } from "next";
import { ShellDocument } from "@/shell/document";
import { RoomProvider } from "@/shell/room";
import { SITE_URL } from "@/site";
import "../globals.css";

const description =
  "A free gallery of living app themes: open one, make it yours, and give your coding agent the prompt that builds it.";
/** The name and what it is; every page under this one puts its own name before the name. */
const title = "Rupa | Theme Gallery";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: "%s | Rupa" },
  description,
  openGraph: { type: "website", siteName: "Rupa", title, description, url: "/" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // The room stands behind every page of the shell, so that the canvas outlives the trip
  // into a theme's page.
  // Every icon of the shell has one size and a stroke that stays 2 px at any size (DESIGN.md,
  // Icons); the pencil alone asks for less.
  return (
    <ShellDocument>
      <LucideProvider size={20} nonScalingStroke>
        <RoomProvider>{children}</RoomProvider>
      </LucideProvider>
    </ShellDocument>
  );
}
