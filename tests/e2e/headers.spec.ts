import { expect, test } from "@playwright/test";

// docs/SECURITY.md, Dependencies.
const policy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-src 'self'",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

test("sends the security headers with a page, a file, and an unknown address", async ({ request }) => {
  for (const path of ["/", "/themes/claymorphism", "/favicon.ico", "/no-such-page", "/frame/claymorphism/landing", "/frame/claymorphism/app", "/frame-boot.js"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["content-security-policy"], path).toBe(policy);
    expect(headers["permissions-policy"], path).toBe("camera=(), microphone=(), geolocation=(), payment=()");
  }
});
