// The typefaces of every type option. The application serves them itself, and a file is
// fetched only when a token names its family.
import { Archivo_Black, Bungee, DM_Sans, Lexend, Lexend_Mega, Rubik } from "next/font/google";

const archivo = Archivo_Black({ subsets: ["latin"], weight: "400", preload: false });
const dm = DM_Sans({ subsets: ["latin"], preload: false });
const bungee = Bungee({ subsets: ["latin"], weight: "400", preload: false });
const rubik = Rubik({ subsets: ["latin"], preload: false });
const mega = Lexend_Mega({ subsets: ["latin"], preload: false });
const lexend = Lexend({ subsets: ["latin"], preload: false });

export const fonts = [archivo, dm, bungee, rubik, mega, lexend];
