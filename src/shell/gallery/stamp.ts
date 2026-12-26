// Filled in by `git archive`, which a deploy builds from (.gitattributes, export-subst): the
// commit, and the last release at or before it. In any other build the placeholders stand as
// written.
import type { Stamp } from "./version";

export const STAMP: Stamp = { commit: "$Format:%h$", release: "$Format:%(describe:tags=true,match=v*)$" };
