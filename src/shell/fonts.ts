import { Antonio, Geist_Mono, Instrument_Sans } from "next/font/google";

// next/font downloads each face at build time, and the application serves it itself.

export const antonio = Antonio({ subsets: ["latin"], variable: "--face-antonio" });

export const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--face-instrument" });

// Only for what is counted or named by kind, so it is not fetched ahead of its first use.
export const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--face-geist-mono", preload: false });
