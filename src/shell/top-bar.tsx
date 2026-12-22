import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "./brand";
import { ModeCord } from "./mode-cord";
import { Stitch } from "./stitch";

/** The name on the left, what the page needs in the middle, the mode cord on the right. */
export function TopBar({ home = false, children }: { home?: boolean; children?: ReactNode }) {
  return (
    <header className="top-bar">
      {home ? (
        <Brand />
      ) : (
        <Link href="/" className="brand-link">
          <Brand />
          <Stitch />
        </Link>
      )}
      <div className="top-middle">{children}</div>
      <ModeCord />
    </header>
  );
}
