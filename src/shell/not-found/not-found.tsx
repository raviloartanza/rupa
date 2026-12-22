// An address with nothing behind it (PRD, FR-26): a rail with one empty hanger, and the
// way back.

import Link from "next/link";
import { RailLine } from "../../rail/drawing";
import { EmptyHanger } from "../gallery/empty-hanger";
import { Stitch } from "../stitch";
import { TopBar } from "../top-bar";

export function NotFoundPage() {
  return (
    <div className="missing">
      <TopBar />
      <main className="missing-main">
        <div className="missing-rail">
          <RailLine />
          <div className="missing-hanger">
            <EmptyHanger />
          </div>
        </div>
        <h1 className="type-title">This page does not exist.</h1>
        <p className="text-ink-soft">Nothing hangs at this address.</p>
        <Link href="/" className="button">
          Back to the rail
          <Stitch />
        </Link>
      </main>
    </div>
  );
}
