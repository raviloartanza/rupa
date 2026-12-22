// The typefaces of every type option. The application serves them itself, and a file is
// fetched only when a token names its family.
import { Bricolage_Grotesque, Oswald, Work_Sans, Young_Serif } from "next/font/google";

const work = Work_Sans({ subsets: ["latin"], preload: false });
const grotesk = Bricolage_Grotesque({ subsets: ["latin"], preload: false });
const condensed = Oswald({ subsets: ["latin"], preload: false });
const serif = Young_Serif({ subsets: ["latin"], weight: "400", preload: false });

export const fonts = [work, grotesk, condensed, serif];
