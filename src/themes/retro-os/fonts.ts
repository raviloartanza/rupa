// The typefaces of every type option. The application serves them itself, and a file is
// fetched only when a token names its family.
import { Arimo, IBM_Plex_Mono, Pixelify_Sans, Silkscreen, VT323 } from "next/font/google";

const arimo = Arimo({ subsets: ["latin"], preload: false });
const pixelify = Pixelify_Sans({ subsets: ["latin"], preload: false });
const silkscreen = Silkscreen({ subsets: ["latin"], weight: ["400", "700"], preload: false });
const vt323 = VT323({ subsets: ["latin"], weight: "400", preload: false });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "700"], preload: false });

export const fonts = [arimo, pixelify, silkscreen, vt323, plexMono];
