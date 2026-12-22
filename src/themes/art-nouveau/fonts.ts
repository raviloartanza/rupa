// The typefaces of every type option. The application serves them itself, and a file is
// fetched only when a token names its family.
import { Alegreya, Alegreya_Sans, Amarante, Berkshire_Swash, Federant, Karla } from "next/font/google";

const federant = Federant({ subsets: ["latin"], weight: "400", preload: false });
const alegreya = Alegreya({ subsets: ["latin"], preload: false });
const amarante = Amarante({ subsets: ["latin"], weight: "400", preload: false });
const sans = Alegreya_Sans({ subsets: ["latin"], weight: ["400", "700"], preload: false });
const swash = Berkshire_Swash({ subsets: ["latin"], weight: "400", preload: false });
const karla = Karla({ subsets: ["latin"], preload: false });

export const fonts = [federant, alegreya, amarante, sans, swash, karla];
