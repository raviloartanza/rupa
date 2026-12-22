import { Anybody, Antonio, Instrument_Sans, Martian_Mono } from "next/font/google";

// next/font downloads each face at build time, and the application serves it itself.

export const antonio = Antonio({ subsets: ["latin"], variable: "--face-antonio" });

export const anybody = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--face-anybody" });

export const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--face-instrument" });

// Only for what is measured or copied, so it is not fetched ahead of its first use.
export const martian = Martian_Mono({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--face-martian",
  preload: false,
});
