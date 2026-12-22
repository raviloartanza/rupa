// The typefaces of every type option: its face, and the face of its readouts. The application
// serves them itself, and a file is fetched only when a token names its family.
import { B612, B612_Mono, Barlow_Condensed, DM_Sans, IBM_Plex_Mono, Share_Tech_Mono } from "next/font/google";

const barlow = Barlow_Condensed({ subsets: ["latin"], weight: ["400", "600"], preload: false });
const shareTech = Share_Tech_Mono({ subsets: ["latin"], weight: "400", preload: false });
const b612 = B612({ subsets: ["latin"], weight: ["400", "700"], preload: false });
const b612Mono = B612_Mono({ subsets: ["latin"], weight: ["400", "700"], preload: false });
const dm = DM_Sans({ subsets: ["latin"], preload: false });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "700"], preload: false });

export const fonts = [barlow, shareTech, b612, b612Mono, dm, plexMono];
