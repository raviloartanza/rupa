"use client";

// The band along the lower edge of the gallery (PRD, FR-20; DESIGN.md, Footer): what the
// application is made of and where it is kept. It lies over whatever is behind it.
import { onStaging } from "../../meter";
import { CONTACT_URL, REPOSITORY_URL } from "../../site";
import { useClient } from "../use-client";
import { STAMP } from "./stamp";
import { versionText } from "./version";

export function Footer({ away }: { away: boolean }) {
  // The pages are the same on every address: only the browser knows that it is on staging.
  const host = useClient(() => window.location.hostname, "");
  return (
    <footer className="foot" inert={away}>
      <span className="foot-version">{versionText(STAMP, onStaging(host))}</span>
      <a href={`${REPOSITORY_URL}/blob/main/LICENSE`}>MIT licence</a>
      <a href={REPOSITORY_URL}>GitHub</a>
      <a href={CONTACT_URL}>Contact</a>
    </footer>
  );
}
