import type { Metadata } from "next";
import { anybody, antonio, instrument, martian } from "@/shell/fonts";
import { SITE_URL } from "@/site";
import "../globals.css";

const description =
  "A free gallery of complete app themes: alter one to fit, then give your coding agent the prompt that builds it.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Rupa",
  description,
  openGraph: { type: "website", siteName: "Rupa", title: "Rupa", description, url: "/" },
};

const faces = [antonio, anybody, instrument, martian].map((face) => face.variable).join(" ");

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={faces}>
      <body className="type-body bg-ground text-ink antialiased">{children}</body>
    </html>
  );
}
