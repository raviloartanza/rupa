// Where a theme's parts stand in the project, by its slug. The scripts and the tests read
// them as files.
/** The fixture, or one of the samples of it that fill the gallery in a build that asked. */
export const isFixture = (slug: string) => slug === "fixture" || slug.startsWith("sample-");

export function homeOf(slug: string) {
  return isFixture(slug)
    ? { code: "tests/fixtures/theme", prose: "content/themes/fixture.md", files: "tests/fixtures/theme/files", previews: "tests/fixtures/theme/previews" }
    : { code: `src/themes/${slug}`, prose: `content/themes/${slug}.md`, files: `public/files/${slug}`, previews: "public/previews" };
}
