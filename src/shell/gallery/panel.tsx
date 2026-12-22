// One theme as it hangs: its hanger, its cloth, and the link to its fitting room.
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Hanger } from "../../rail/drawing";
import { Stitch } from "../stitch";
import type { Panel } from "./query";

const titled = (mood: string) => mood[0].toUpperCase() + mood.slice(1);

/**
 * The parts that move apart from each other: the breath before the first touch, the
 * swing about the hook, and the cloth that lags behind its hanger. The hanger is last,
 * so that its clips grip over the cloth.
 */
function Hung({ slug, hidden, order, children }: { slug: string; hidden: boolean; order: number; children: ReactNode }) {
  return (
    <li className="hung" data-slug={slug} data-off={hidden || undefined} style={{ "--order": order } as React.CSSProperties}>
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
  // Its fitting room is fetched when the visitor comes near it, by pointer, finger, or
  // key. Fetching each panel's in sight brought every theme's typefaces with the gallery.
  const [wanted, setWanted] = useState(false);
  const want = () => setWanted(true);
  return (
    <Hung slug={panel.slug} hidden={hidden} order={order}>
      <Link
        href={`/themes/${panel.slug}`}
        className="cloth cloth-theme"
        draggable={false}
        prefetch={wanted ? null : false}
        onPointerEnter={want}
        onFocus={want}
        onClick={onOpen}
      >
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
          {/* A long name is taken in, so that it keeps to the line its mood is on. */}
          <span className="type-heading" data-long={panel.name.length > 11 || undefined}>
            {panel.name}
          </span>{" "}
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
