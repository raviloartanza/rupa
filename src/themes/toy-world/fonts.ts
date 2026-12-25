// The typefaces of every pair. The application serves them itself, and a file is fetched
// only when a token names its family and a letter needs it.
import { Bagel_Fat_One, DM_Sans, Dela_Gothic_One, Figtree, Grandstander, Lilita_One, Nunito, Outfit, Rubik, Young_Serif } from "next/font/google";

const bagel = Bagel_Fat_One({ subsets: ["latin"], weight: "400", preload: false });
const figtree = Figtree({ subsets: ["latin"], preload: false });
const lilita = Lilita_One({ subsets: ["latin"], weight: "400", preload: false });
const nunito = Nunito({ subsets: ["latin"], preload: false });
const dela = Dela_Gothic_One({ subsets: ["latin"], weight: "400", preload: false });
const outfit = Outfit({ subsets: ["latin"], preload: false });
const young = Young_Serif({ subsets: ["latin"], weight: "400", preload: false });
const rubik = Rubik({ subsets: ["latin"], preload: false });
const grandstander = Grandstander({ subsets: ["latin"], preload: false });
const dmSans = DM_Sans({ subsets: ["latin"], preload: false });

export const fonts = [bagel, figtree, lilita, nunito, dela, outfit, young, rubik, grandstander, dmSans];
