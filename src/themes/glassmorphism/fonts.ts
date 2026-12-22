// The typefaces of every type option. The application serves them itself, and a file is
// fetched only when a token names its family.
import { Figtree, Sora, Urbanist } from "next/font/google";

const figtree = Figtree({ subsets: ["latin"], preload: false });
const sora = Sora({ subsets: ["latin"], preload: false });
const urbanist = Urbanist({ subsets: ["latin"], preload: false });

export const fonts = [figtree, sora, urbanist];
