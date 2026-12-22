// Which themes the visitor has a fitting of (PRD, FR-14).
import { useEffect, useState } from "react";
import { fittingKey, isAltered, recall } from "../storage";
import { useClient } from "../use-client";
import type { Panel } from "./query";

const BETWEEN = "\u0000";

export function useAltered(panels: Panel[]): ReadonlySet<string> {
  const stored = useClient(() => panels.map(({ slug }) => recall(fittingKey(slug)) ?? "").join(BETWEEN), "");
  const [altered, setAltered] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    const values = stored.split(BETWEEN);
    if (!values.some(Boolean)) return;
    // The themes' own data is fetched only for a visitor who has a fitting.
    void import("../../themes").then(({ themeBySlug }) => {
      const marked = panels.filter(({ slug }, i) => {
        const theme = themeBySlug(slug);
        return theme && isAltered(theme, values[i] || null);
      });
      setAltered(new Set(marked.map(({ slug }) => slug)));
    });
  }, [stored, panels]);
  return altered;
}
