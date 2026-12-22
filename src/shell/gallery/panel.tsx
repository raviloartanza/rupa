// One theme as it hangs: its hanger, its cloth, and, when it is finished, the link to
// its fitting room.
import Link from "next/link";
import type { ReactNode } from "react";
import { Hanger } from "../../rail/drawing";
import type { Coming } from "../coming";
import { Stitch } from "../stitch";
import type { Panel } from "./query";

const titled = (mood: string) => mood[0].toUpperCase() + mood.slice(1);

/**
 * The parts that move apart from each other: the breath before the first touch, the
 * swing about the hook, and the cloth that lags behind its hanger. The hanger is last,
 * so that its clips grip over the cloth.
 */
function Hung({ slug, hidden, order, focusable, children }: { slug: string; hidden: boolean; order: number; focusable?: boolean; children: ReactNode }) {
  return (
    <li className="hung" data-slug={slug} data-off={hidden || undefined} tabIndex={focusable ? -1 : undefined} style={{ "--order": order } as React.CSSProperties}>
      <span className="rail-segment" aria-hidden="true" />
      <div className="breath">
        <div className="sway">
          <div className="hem">
            <span className="cloth-shadow" aria-hidden="true" />
            {children}
          </div>
          <Hanger />
        </div>
      </div>
    </li>
  );
}

type PanelProps = {
  panel: Panel;
  hidden: boolean;
  order: number;
  altered: boolean;
  /** A press on the panel, before the link is followed. */
  onOpen: (event: React.MouseEvent<HTMLAnchorElement>) => void;
};

export function ThemePanel({ panel, hidden, order, altered, onOpen }: PanelProps) {
  const still = (width: number) => `/stills/${panel.slug}/landing-${width}.avif`;
  return (
    <Hung slug={panel.slug} hidden={hidden} order={order}>
      <Link href={`/themes/${panel.slug}`} className="cloth cloth-theme" draggable={false} onClick={onOpen}>
        <span className="cloth-still">
          {/* The frame's own picture, made by npm run stills at the two widths used here. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={still(600)}
            srcSet={`${still(300)} 300w, ${still(600)} 600w`}
            sizes="(min-width: 1024px) 300px, (min-width: 768px) 240px, 68vw"
            alt=""
            width={600}
            height={800}
            draggable={false}
            loading={order < 5 ? "eager" : "lazy"}
            fetchPriority={order === 0 ? "high" : "auto"}
          />
        </span>
        <span className="cloth-label">
          <span className="type-heading">{panel.name}</span>{" "}
          <span className="type-interface text-ink-soft">{titled(panel.mood)}</span>
        </span>
        {altered && (
          <span className="altered type-interface">
            {/* A tailor's cross in two strokes, before the word: after it, it would read as a
                button that dismisses. */}
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path pathLength={1} d="M3 3.5 13 12.5" />
              <path pathLength={1} d="M12.5 3 3.5 13" />
            </svg>
            Altered
          </span>
        )}
        <Stitch />
      </Link>
    </Hung>
  );
}

/** A theme not yet cut: plain calico marked out in chalk. It leads nowhere. */
export function ComingPanel({ coming, hidden, order }: { coming: Coming; hidden: boolean; order: number }) {
  // The name is let out or taken in until it fits the cloth.
  const stretch = Math.round(Math.min(150, Math.max(50, 760 / coming.name.length)));
  return (
    <Hung slug={coming.slug} hidden={hidden} order={order} focusable>
      <div className="cloth cloth-plain">
        <svg className="pattern-marks" viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true">
          <path d="M26 30h96l14 16h28l14-16h96v300l-30 40H56l-30-40Z" />
          <path d="M150 92v124M141 104l9-12 9 12M141 204l9 12 9-12" />
        </svg>
        <p className="cloth-name" style={{ fontStretch: `${stretch}%` }}>
          {coming.name}
        </p>
        <p className="type-interface">{titled(coming.mood)}</p>
        <p className="cloth-state type-measure">On the cutting table</p>
        <Stitch />
      </div>
    </Hung>
  );
}
