// What each theme draws: its landing page, what it puts in the app screen's slots, and,
// by importing them, its typefaces. Read on the server only.
import type { ComponentType } from "react";
import type { Slots } from "../app-screen/app-screen";
import "./art-deco/fonts";
import { Landing as ArtDecoLanding } from "./art-deco/landing";
import { slots as artDecoSlots } from "./art-deco/slots";
import "./blueprint/fonts";
import { Landing as BlueprintLanding } from "./blueprint/landing";
import { slots as blueprintSlots } from "./blueprint/slots";
import "./claymorphism/fonts";
import { Landing as ClaymorphismLanding } from "./claymorphism/landing";
import { slots as claymorphismSlots } from "./claymorphism/slots";
import "./hardware/fonts";
import { Landing as HardwareLanding } from "./hardware/landing";
import { slots as hardwareSlots } from "./hardware/slots";
import "./japandi/fonts";
import { Landing as JapandiLanding } from "./japandi/landing";
import { slots as japandiSlots } from "./japandi/slots";
import "./retro-os/fonts";
import { Landing as RetroOsLanding } from "./retro-os/landing";
import { slots as retroOsSlots } from "./retro-os/slots";
import "./swiss/fonts";
import { Landing as SwissLanding } from "./swiss/landing";
import { slots as swissSlots } from "./swiss/slots";
import "./terminal/fonts";
import { Landing as TerminalLanding } from "./terminal/landing";
import { slots as terminalSlots } from "./terminal/slots";

export const views: Record<string, { Landing: ComponentType; slots: Slots }> = {
  claymorphism: { Landing: ClaymorphismLanding, slots: claymorphismSlots },
  "retro-os": { Landing: RetroOsLanding, slots: retroOsSlots },
  terminal: { Landing: TerminalLanding, slots: terminalSlots },
  swiss: { Landing: SwissLanding, slots: swissSlots },
  hardware: { Landing: HardwareLanding, slots: hardwareSlots },
  japandi: { Landing: JapandiLanding, slots: japandiSlots },
  blueprint: { Landing: BlueprintLanding, slots: blueprintSlots },
  "art-deco": { Landing: ArtDecoLanding, slots: artDecoSlots },
};
