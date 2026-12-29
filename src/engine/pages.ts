// The pages of a theme (PRD, FR-12): the landing page its own address opens on, its dashboard
// where it has one, and its docs, which are its guide. Listed in the dock's order, which is
// also the order they lie in for the movement from one to another.

export const PAGES = ["landing", "dashboard", "docs"] as const;
export type Page = (typeof PAGES)[number];

export const PAGE_WORDS: Record<Page, string> = { landing: "Landing", dashboard: "Dashboard", docs: "Docs" };

/** The pages a theme has, in order. */
export const pagesOf = ({ dashboard, docs }: { dashboard?: boolean; docs?: boolean }): Page[] =>
  PAGES.filter((page) => page === "landing" || (page === "dashboard" ? dashboard : docs));

/** A page the theme has: what comes from a message or an address is never passed on as it is. */
export const readPage = (value: unknown, has: readonly Page[]): Page | undefined => has.find((page) => page === value);

export const themeAddress = (slug: string, page: Page) => `/themes/${slug}${page === "landing" ? "" : `/${page}`}`;

/** The page an address is of; the landing page where it is of none this theme has. */
export function pageOfAddress(pathname: string, slug: string, has: readonly Page[]): Page {
  const path = pathname.replace(/\/$/, "");
  return has.find((page) => path === themeAddress(slug, page)) ?? "landing";
}

/** A link into a guide, as it was before the guide had a page of its own. */
export const intoGuide = (hash: string) => /^#guide(-[a-z0-9-]+)?$/.test(hash);
