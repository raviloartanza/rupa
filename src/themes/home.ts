// Where a theme's parts stand in the project, by its slug. The scripts and the tests read
// them as files.
export function homeOf(slug: string) {
  return slug === "fixture"
    ? { code: "tests/fixtures/theme", prose: "content/themes/fixture.md", files: "tests/fixtures/theme/files", previews: "tests/fixtures/theme/previews" }
    : { code: `src/themes/${slug}`, prose: `content/themes/${slug}.md`, files: `public/files/${slug}`, previews: "public/previews" };
}
