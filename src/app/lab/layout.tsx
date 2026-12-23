// The root of the lab: pages for trying a part by hand, linked from nowhere.
// Temporary: it leaves when the gallery takes the canvas over.

import type { Metadata, Viewport } from "next";
import { Geist_Mono, Instrument_Sans } from "next/font/google";
import type { ReactNode } from "react";

const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--face-instrument" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--face-geist-mono" });

export const metadata: Metadata = { title: "Lab | Rupa", robots: { index: false, follow: false } };

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function LabLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${instrument.variable} ${geistMono.variable}`}>
      <body style={{ margin: 0, background: "oklch(0.17 0.008 50)", fontFamily: "var(--face-instrument)" }}>{children}</body>
    </html>
  );
}
