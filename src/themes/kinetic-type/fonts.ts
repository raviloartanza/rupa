// The typefaces of every pair. The application serves them itself, and a file is fetched only
// when a token names its family and a letter needs it. Each display face brings the axis that
// moves: width, and for the two Roboto faces the optical size that gives the width its range.
import { Anybody, Georama, Inconsolata, Instrument_Sans, Roboto_Flex, Roboto_Serif, Work_Sans } from "next/font/google";

const flex = Roboto_Flex({ subsets: ["latin"], axes: ["opsz", "wdth"], preload: false });
const georama = Georama({ subsets: ["latin"], axes: ["wdth"], preload: false });
const instrument = Instrument_Sans({ subsets: ["latin"], preload: false });
const anybody = Anybody({ subsets: ["latin"], axes: ["wdth"], preload: false });
const work = Work_Sans({ subsets: ["latin"], preload: false });
const serif = Roboto_Serif({ subsets: ["latin"], axes: ["wdth"], preload: false });
const mono = Inconsolata({ subsets: ["latin"], axes: ["wdth"], preload: false });

export const fonts = [flex, anybody, work, serif, georama, instrument, mono];
