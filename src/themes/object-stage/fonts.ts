// The typefaces of every pair. The application serves them itself, and a file is fetched
// only when a token names its family and a letter needs it.
import { Bodoni_Moda, Cormorant_Garamond, Figtree, Hanken_Grotesk, Hedvig_Letters_Serif, Instrument_Sans, Instrument_Serif, Jost, Schibsted_Grotesk } from "next/font/google";

const hedvig = Hedvig_Letters_Serif({ subsets: ["latin"], preload: false });
const hanken = Hanken_Grotesk({ subsets: ["latin"], preload: false });
const cormorant = Cormorant_Garamond({ subsets: ["latin"], preload: false });
const jost = Jost({ subsets: ["latin"], preload: false });
const bodoni = Bodoni_Moda({ subsets: ["latin"], preload: false });
const figtree = Figtree({ subsets: ["latin"], preload: false });
const instrumentSerif = Instrument_Serif({ subsets: ["latin"], weight: "400", preload: false });
const instrumentSans = Instrument_Sans({ subsets: ["latin"], preload: false });
const schibsted = Schibsted_Grotesk({ subsets: ["latin"], preload: false });

export const fonts = [hedvig, hanken, cormorant, jost, bodoni, figtree, instrumentSerif, instrumentSans, schibsted];
