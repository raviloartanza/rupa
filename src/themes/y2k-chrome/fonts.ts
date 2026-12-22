// The typefaces of every type option. The application serves them itself, and a file is
// fetched only when a token names its family.
import { Audiowide, Krona_One, Michroma, Nunito, Quicksand, Varela_Round } from "next/font/google";

const michroma = Michroma({ subsets: ["latin"], weight: "400", preload: false });
const varela = Varela_Round({ subsets: ["latin"], weight: "400", preload: false });
const audiowide = Audiowide({ subsets: ["latin"], weight: "400", preload: false });
const nunito = Nunito({ subsets: ["latin"], preload: false });
const krona = Krona_One({ subsets: ["latin"], weight: "400", preload: false });
const quicksand = Quicksand({ subsets: ["latin"], preload: false });

export const fonts = [michroma, varela, audiowide, nunito, krona, quicksand];
