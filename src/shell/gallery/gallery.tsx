"use client";

// The gallery. The address holds the search and the filters and the browser holds the
// arrangement; both are read from there, and the page follows them.

import { useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { isReduced } from "../../motion";
import type { Coming } from "../coming";
import { ARRANGEMENT_KEY, keep, readArrangement, recall, type Arrangement } from "../storage";
import { TopBar } from "../top-bar";
import { announce, useClient } from "../use-client";
import { DisplayLine } from "./display-line";
import { EmptyRail } from "./empty-rail";
import { FilterBar } from "./filters";
import { filtering, matches, NO_QUERY, parseQuery, queryToParams, type Panel, type Query } from "./query";
import { Rail, type RailHandle } from "./rail";
import { SearchField } from "./search-field";
import { TapeMeasure } from "./tape-measure";
import { useAltered } from "./use-altered";

const anyOf = <Item,>(list: Item[]): Item | undefined => list[Math.floor(Math.random() * list.length)];

export function Gallery({ panels, coming }: { panels: Panel[]; coming: Coming[] }) {
  const search = useClient(() => window.location.search, "");
  const query = useMemo(() => parseQuery(new URLSearchParams(search)), [search]);
  const stored = useClient<Arrangement>(() => readArrangement(recall(ARRANGEMENT_KEY)), "rail");
  // "Pick for me" takes a wall to the rail without changing what was chosen.
  const [instead, setInstead] = useState<Arrangement | null>(null);
  const arrangement = instead ?? stored;
  const altered = useAltered(panels);
  const rail = useRef<RailHandle>(null);
  const [said, setSaid] = useState("");

  const results = panels.filter((panel) => matches(panel, query));
  const count = results.length === 1 ? "1 theme" : `${results.length} themes`;

  function ask(next: Query) {
    rail.current?.capture();
    const params = queryToParams(next);
    window.history.replaceState(null, "", params.size ? `?${params}` : window.location.pathname);
    setSaid("");
    announce();
  }

  function arrange(next: Arrangement) {
    rail.current?.capture();
    keep(ARRANGEMENT_KEY, next);
    setInstead(null);
    announce();
  }

  function pick() {
    const choice = anyOf(results);
    if (!choice) return;
    if (arrangement === "wall") {
      rail.current?.capture();
      flushSync(() => setInstead("rail"));
    }
    window.scrollTo({ top: 0, behavior: isReduced() ? "auto" : "smooth" });
    setSaid("");
    rail.current?.pick(choice.slug, () => setSaid(`Picked ${choice.name}.`));
  }

  const clear = () => ask(NO_QUERY);
  const field = (className: string, placeholder?: string) => (
    <SearchField className={className} placeholder={placeholder} value={query.q} reading={count} onChange={(q) => ask({ ...query, q })} />
  );

  return (
    <div className="gallery" data-arrangement={arrangement}>
      <TopBar home>{field("search-top")}</TopBar>
      <main className="gallery-main">
        <div className="lede">
          <DisplayLine />
          <TapeMeasure />
        </div>
        <Rail
          ref={rail}
          panels={panels}
          coming={coming}
          shown={new Set(results.map(({ slug }) => slug))}
          comingShown={!filtering(query)}
          arrangement={arrangement}
          altered={altered}
        />
        {!results.length && <EmptyRail onClear={clear} />}
      </main>
      <FilterBar
        panels={panels}
        query={query}
        onQuery={ask}
        count={count}
        none={!results.length}
        arrangement={arrangement}
        onArrangement={arrange}
        onPick={pick}
        onClear={() => ask({ ...NO_QUERY, q: query.q })}
      >
        {field("search-bar", "Search")}
      </FilterBar>
      <p className="sr-only" aria-live="polite">
        {said}
      </p>
    </div>
  );
}
