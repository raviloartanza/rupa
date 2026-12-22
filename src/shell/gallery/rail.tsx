"use client";

// The gallery's list, hung on the rail or laid out as the wall. It is a list of links
// in reading order; everything that moves it is added by rail-control.ts.

import { useEffect, useImperativeHandle, useLayoutEffect, useRef, type Ref } from "react";
import { motion } from "../../motion";
import { RailLine } from "../../rail/drawing";
import { liveRail } from "../../rail/live";
import type { Coming } from "../coming";
import type { Arrangement } from "../storage";
import { ComingPanel, ThemePanel } from "./panel";
import type { Panel } from "./query";
import { railControl, type RailControl } from "./rail-control";

export type RailHandle = Pick<RailControl, "capture" | "pick">;

type Props = {
  panels: Panel[];
  coming: Coming[];
  /** The slugs of the themes that pass the search and filters. */
  shown: ReadonlySet<string>;
  comingShown: boolean;
  arrangement: Arrangement;
  altered: ReadonlySet<string>;
  ref: Ref<RailHandle>;
};

export function Rail({ panels, coming, shown, comingShown, arrangement, altered, ref }: Props) {
  const view = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const control = useRef<RailControl>(null);

  useEffect(
    () =>
      motion(({ reduced }) => {
        const made = railControl(view.current!, track.current!, { reduced });
        control.current = made;
        const scene = reduced ? undefined : liveRail(view.current!.closest<HTMLElement>(".gallery")!, { push: made.push });
        return () => {
          scene?.();
          made.destroy();
          control.current = null;
        };
      }, view.current!),
    [],
  );

  const listed = `${arrangement} ${comingShown} ${[...shown].join(" ")}`;
  useLayoutEffect(() => control.current?.arranged(), [listed]);

  useImperativeHandle(
    ref,
    () => ({
      capture: () => control.current?.capture(),
      pick: (slug, onStop) => control.current?.pick(slug, onStop),
    }),
    [],
  );

  return (
    <div ref={view} className="rail-view" data-arrangement={arrangement}>
      <RailLine />
      <ul ref={track} className="track" aria-label="Themes">
        {panels.map((panel, i) => (
          <ThemePanel key={panel.slug} panel={panel} order={i} hidden={!shown.has(panel.slug)} altered={altered.has(panel.slug)} />
        ))}
        {coming.map((theme, i) => (
          <ComingPanel key={theme.slug} coming={theme} order={panels.length + i} hidden={!comingShown} />
        ))}
      </ul>
    </div>
  );
}
