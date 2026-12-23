// The typefaces of every pair. The application serves them itself, and a file is fetched
// only when a token names its family and a letter needs it.
import { Fraunces, Instrument_Sans, Inter, Karla, Nunito, Nunito_Sans, Playfair_Display, Source_Sans_3, Space_Grotesk } from "next/font/google";

const instrument = Instrument_Sans({ subsets: ["latin"], preload: false });
const fraunces = Fraunces({ subsets: ["latin"], preload: false });
const source = Source_Sans_3({ subsets: ["latin"], preload: false });
const grotesk = Space_Grotesk({ subsets: ["latin"], preload: false });
const inter = Inter({ subsets: ["latin"], preload: false });
const playfair = Playfair_Display({ subsets: ["latin"], preload: false });
const karla = Karla({ subsets: ["latin"], preload: false });
const nunito = Nunito({ subsets: ["latin"], preload: false });
const nunitoSans = Nunito_Sans({ subsets: ["latin"], preload: false });

export const fonts = [instrument, fraunces, source, grotesk, inter, playfair, karla, nunito, nunitoSans];
