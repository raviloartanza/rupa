import type { NextConfig } from "next";

// Only `next dev`: React needs eval() there for its stack traces, never in a build.
const devOnly = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";

// docs/SECURITY.md, Dependencies. Inline scripts are allowed because the pages are static,
// with no server to give each one a nonce. The one foreign address is the script
// Cloudflare adds to count visits, which reports to our own.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com${devOnly}`,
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

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  transpilePackages: ["three"],
  // The standalone build is what the host runs.
  output: "standalone",
  // The agent files `next dev` would write are documents, which no build tool may change.
  agentRules: false,
  // With two root layouts, an unknown address has no layout to be composed in: it has a
  // page of its own (src/app/global-not-found.tsx).
  experimental: { agentUpgrade: false, globalNotFound: true },
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
