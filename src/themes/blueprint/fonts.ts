// The typefaces of every type option. The application serves them itself, and a file is
// fetched only when a token names its family.
import { Architects_Daughter, B612, B612_Mono, Overpass, Overpass_Mono } from "next/font/google";

const b612 = B612({ subsets: ["latin"], weight: ["400", "700"], preload: false });
const figures = B612_Mono({ subsets: ["latin"], weight: ["400", "700"], preload: false });
const hand = Architects_Daughter({ subsets: ["latin"], weight: "400", preload: false });
const overpass = Overpass({ subsets: ["latin"], preload: false });
const overpassMono = Overpass_Mono({ subsets: ["latin"], preload: false });

export const fonts = [b612, figures, hand, overpass, overpassMono];
