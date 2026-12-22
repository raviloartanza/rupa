import type { Metadata } from "next";
import { anybody, antonio, instrument, martian } from "@/shell/fonts";
import { MODE_SCRIPT } from "@/shell/mode";
import { SITE_URL } from "@/site";
import "../globals.css";

const description =
  "A free gallery of complete app themes: alter one to fit, then give your coding agent the prompt that builds it.";
/** The name and what it is; every page under this one puts its own name before the name. */
const title = "Rupa | Theme Gallery";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: "%s | Rupa" },
  description,
  openGraph: { type: "website", siteName: "Rupa", title, description, url: "/" },
};

const faces = [antonio, anybody, instrument, martian].map((face) => face.variable).join(" ");

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script below may set data-mode before React runs.
    <html lang="en" className={faces} suppressHydrationWarning>
      <head>
        {/* A chosen mode has to be in place before the first paint. The script is a constant of our own. */}
        {/* nosemgrep: typescript.react.security.audit.react-dangerouslysetinnerhtml.react-dangerouslysetinnerhtml */}
        <script dangerouslySetInnerHTML={{ __html: MODE_SCRIPT }} />
      </head>
      <body className="type-body bg-ground text-ink antialiased">{children}</body>
    </html>
  );
}
