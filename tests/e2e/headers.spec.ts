import { expect, test } from "@playwright/test";
import { readdirSync } from "node:fs";
import { themeAddress } from "../../src/engine/pages";
import { pagesOfTheme, themes } from "../../src/themes";

// docs/SECURITY.md, Dependencies.
const policy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "media-src 'self'",
  "connect-src 'self'",
  "frame-src 'self'",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

test("sends the security headers with a page, a theme, its frame, a file, and an unknown address", async ({ request }) => {
  for (const path of ["/", "/themes/fixture", "/frame/fixture", "/favicon.ico", "/no-such-page"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["content-security-policy"], path).toBe(policy);
    expect(headers["permissions-policy"], path).toBe("camera=(), microphone=(), geolocation=(), payment=()");
  }
});

// docs/ARCHITECTURE.md, Hosting: an address whose content never changes is kept for a year,
// and Safari plays no video that it cannot ask for in parts.
test("keeps a preview and a theme's file for a year, and gives a video in parts", async ({ request }) => {
  const video = `/previews/${readdirSync("tests/fixtures/theme/previews").find((name) => name.endsWith(".mp4"))}`;
  for (const path of [video, "/files/fixture/grain.webp"]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()["cache-control"], path).toBe("public, max-age=31536000, immutable");
  }
  const part = await request.get(video, { headers: { Range: "bytes=0-99" } });
  expect(part.status()).toBe(206);
  expect((await part.body()).length).toBe(100);
});

test("lists the gallery and every theme's pages for search engines, and nothing else", async ({ request }) => {
  const map = await (await request.get("/sitemap.xml")).text();
  const listed = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, address]) => new URL(address).pathname);
  expect(listed).toEqual(["/", ...themes.flatMap((theme) => pagesOfTheme(theme.slug).map((page) => themeAddress(theme.slug, page)))]);
});
