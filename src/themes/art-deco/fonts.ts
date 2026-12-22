// The typefaces of every type option. The application serves them itself, and a file is
// fetched only when a token names its family.
import { Figtree, Josefin_Sans, Limelight, Poiret_One } from "next/font/google";

const josefin = Josefin_Sans({ subsets: ["latin"], preload: false });
const limelight = Limelight({ subsets: ["latin"], weight: "400", preload: false });
const poiret = Poiret_One({ subsets: ["latin"], weight: "400", preload: false });
const plain = Figtree({ subsets: ["latin"], preload: false });

export const fonts = [josefin, limelight, poiret, plain];
