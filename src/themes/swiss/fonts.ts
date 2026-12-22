// The typefaces of every type option. The application serves them itself, and a file is
// fetched only when a token names its family.
import { Hanken_Grotesk, Inter, Work_Sans } from "next/font/google";

const hanken = Hanken_Grotesk({ subsets: ["latin"], preload: false });
const inter = Inter({ subsets: ["latin"], preload: false });
const work = Work_Sans({ subsets: ["latin"], preload: false });

export const fonts = [hanken, inter, work];
