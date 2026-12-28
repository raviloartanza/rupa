// What the footer says the application is made of (PRD, FR-20).
import { NAME } from "../../site";

/** Two facts of the commit a build was made from, as `git archive` writes them (stamp.ts). */
export type Stamp = { commit: string; release: string };

/** A placeholder that no archive filled in still begins with its sign. */
const filled = (value: string) => (value.startsWith("$") ? "" : value);

/**
 * The application, and the release the build was made from, on staging with its commit too.
 * Before a first release the commit is all there is; a build that no archive made says "dev".
 */
export function versionText({ commit, release }: Stamp, staging: boolean) {
  // Past a release, the description goes on with how far: only the release is said.
  const tag = /^v\d+\.\d+\.\d+/.exec(filled(release))?.[0];
  return `${NAME} ${[tag, (staging || !tag) && filled(commit)].filter(Boolean).join(" · ") || "dev"}`;
}
