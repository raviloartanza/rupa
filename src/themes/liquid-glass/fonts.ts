// The typefaces of every pair. The application serves them itself, and a file is fetched
// only when a token names its family and a letter needs it.
import { Albert_Sans, DM_Sans, Figtree, Fraunces, Instrument_Sans, Onest, Sora, Syne, Unbounded } from "next/font/google";

const instrumentSans = Instrument_Sans({ subsets: ["latin"], preload: false });
const fraunces = Fraunces({ subsets: ["latin"], preload: false });
const figtree = Figtree({ subsets: ["latin"], preload: false });
const unbounded = Unbounded({ subsets: ["latin"], preload: false });
const onest = Onest({ subsets: ["latin"], preload: false });
const syne = Syne({ subsets: ["latin"], preload: false });
const dmSans = DM_Sans({ subsets: ["latin"], preload: false });
const sora = Sora({ subsets: ["latin"], preload: false });
const albertSans = Albert_Sans({ subsets: ["latin"], preload: false });

export const fonts = [instrumentSans, fraunces, figtree, unbounded, onest, syne, dmSans, sora, albertSans];
