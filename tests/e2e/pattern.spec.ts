import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { themes } from "../../src/themes";

// The pattern of each theme is a file of the build, for the fitting room to fetch.
for (const { slug } of themes) {
  test(`serves the pattern of ${slug}, with the theme's files as they are`, async ({ request }) => {
    const response = await request.get(`/patterns/${slug}.json`);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/json");
    const pattern = await response.json();
    expect(pattern.slug).toBe(slug);
    expect(pattern.recipes).toBe(readFileSync(`src/themes/${slug}/recipes.css`, "utf8"));
  });
}
