import { expect, test } from "@playwright/test";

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

test("sends the security headers with a page, a file, and an unknown address", async ({ request }) => {
  for (const path of ["/", "/favicon.ico", "/no-such-page"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["content-security-policy"], path).toBe(policy);
    expect(headers["permissions-policy"], path).toBe("camera=(), microphone=(), geolocation=(), payment=()");
  }
});
