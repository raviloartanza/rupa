"use client";

// The footer of the gallery (PRD, FR-20; DESIGN.md, Footer): what the application is made of
// and where it is kept, on a slim capsule that lies over whatever is behind it.
import { useRef } from "react";
import { onStaging } from "../../meter";
import { CONTACT_URL, REPOSITORY_URL } from "../../site";
import { useClient } from "../use-client";
import { STAMP } from "./stamp";
import { useRoomDrag } from "./use-room-drag";
import { versionText } from "./version";

export function Footer({ away }: { away: boolean }) {
  // The pages are the same on every address: only the browser knows that it is on staging.
  const host = useClient(() => window.location.hostname, "");
  const own = useRef<HTMLElement>(null);
  useRoomDrag(own);
  return (
    <footer ref={own} className="foot" inert={away}>
      <span className="foot-version">{versionText(STAMP, onStaging(host))}</span>
      {/* A link that is dragged is not to be carried off: the drag is the room's. */}
      <a href={`${REPOSITORY_URL}/blob/main/LICENSE`} draggable={false}>
        MIT licence
      </a>
      <a href={REPOSITORY_URL} draggable={false}>
        GitHub
      </a>
      <a href={CONTACT_URL} draggable={false}>
        Contact
      </a>
    </footer>
  );
}
