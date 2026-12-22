// The typefaces of every type option. The application serves them itself, and a file is
// fetched only when a token names its family and a letter needs it.
import { DM_Sans, Figtree, Shippori_Mincho, Zen_Kaku_Gothic_New } from "next/font/google";

const zen = Zen_Kaku_Gothic_New({ subsets: ["latin"], weight: ["400", "700"], preload: false });
const mincho = Shippori_Mincho({ subsets: ["latin"], weight: "500", preload: false });
const figtree = Figtree({ subsets: ["latin"], preload: false });
const dm = DM_Sans({ subsets: ["latin"], preload: false });

export const fonts = [zen, mincho, figtree, dm];
