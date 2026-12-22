// The typefaces of every type option. The application serves them itself, and a file is
// fetched only when a token names its family.
import { Exo_2, Monoton, Orbitron, Outfit, Racing_Sans_One, Rajdhani } from "next/font/google";

const orbitron = Orbitron({ subsets: ["latin"], preload: false });
const outfit = Outfit({ subsets: ["latin"], preload: false });
const monoton = Monoton({ subsets: ["latin"], weight: "400", preload: false });
const exo = Exo_2({ subsets: ["latin"], preload: false });
const racing = Racing_Sans_One({ subsets: ["latin"], weight: "400", preload: false });
const rajdhani = Rajdhani({ subsets: ["latin"], weight: ["500", "700"], preload: false });

export const fonts = [orbitron, outfit, monoton, exo, racing, rajdhani];
