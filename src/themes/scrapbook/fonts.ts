// The typefaces of every type option. The application serves them itself, and a file is
// fetched only when a token names its family.
import { Caveat, Courier_Prime, DM_Sans, Karla, Nunito_Sans, Patrick_Hand, Permanent_Marker, Reenie_Beanie, Special_Elite } from "next/font/google";

const caveat = Caveat({ subsets: ["latin"], preload: false });
const dm = DM_Sans({ subsets: ["latin"], preload: false });
const elite = Special_Elite({ subsets: ["latin"], weight: "400", preload: false });
const karla = Karla({ subsets: ["latin"], preload: false });
const reenie = Reenie_Beanie({ subsets: ["latin"], weight: "400", preload: false });
const courier = Courier_Prime({ subsets: ["latin"], weight: ["400", "700"], preload: false });
const marker = Permanent_Marker({ subsets: ["latin"], weight: "400", preload: false });
const nunito = Nunito_Sans({ subsets: ["latin"], preload: false });
const patrick = Patrick_Hand({ subsets: ["latin"], weight: "400", preload: false });

export const fonts = [caveat, dm, elite, karla, reenie, courier, marker, nunito, patrick];
