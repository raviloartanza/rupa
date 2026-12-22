// The typefaces of every type option. The application serves them itself, and a file is
// fetched only when a token names its family.
import { IBM_Plex_Mono, JetBrains_Mono, VT323 } from "next/font/google";

const jetbrains = JetBrains_Mono({ subsets: ["latin"], preload: false });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "700"], preload: false });
const vt323 = VT323({ subsets: ["latin"], weight: "400", preload: false });

export const fonts = [jetbrains, plexMono, vt323];
