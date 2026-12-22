// The typefaces of every type option. The application serves them itself, and a file is
// fetched only when a token names its family.
import { Baloo_2, Fredoka, Nunito, Nunito_Sans, Quicksand } from "next/font/google";

const fredoka = Fredoka({ subsets: ["latin"], preload: false });
const nunito = Nunito({ subsets: ["latin"], preload: false });
const baloo = Baloo_2({ subsets: ["latin"], preload: false });
const nunitoSans = Nunito_Sans({ subsets: ["latin"], preload: false });
const quicksand = Quicksand({ subsets: ["latin"], preload: false });

export const fonts = [fredoka, nunito, baloo, nunitoSans, quicksand];
