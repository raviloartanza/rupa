// What each theme draws: its landing page, what it puts in the app screen's slots, and,
// by importing them, its typefaces. Read on the server only.
import type { ComponentType } from "react";
import type { Slots } from "../app-screen/app-screen";
import "./claymorphism/fonts";
import { Landing as ClaymorphismLanding } from "./claymorphism/landing";
import { slots as claymorphismSlots } from "./claymorphism/slots";

export const views: Record<string, { Landing: ComponentType; slots: Slots }> = {
  claymorphism: { Landing: ClaymorphismLanding, slots: claymorphismSlots },
};
