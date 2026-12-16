import type { NextConfig } from "next";

// The CareConnect API. Its routes are served from this site's own /api/v1, so the
// refresh-token cookie is first-party and no CORS preflight is needed.
const BACKEND_ORIGIN = (
  process.env.BACKEND_ORIGIN ||
  (process.env.NODE_ENV === "production"
    ? "https://doctor-webapp-backend-zxn3.onrender.com"
    : "http://localhost:5001")
)
  // An origin, not an API path: tolerate a trailing "/" or "/api/v1" in the setting.
  .replace(/\/+$/, "")
  .replace(/\/api\/v1$/, "");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Say It moved to its own site: links people already shared keep working.
  async redirects() {
    const sayIt = (process.env.NEXT_PUBLIC_SAYIT_URL || "https://careconnect-say-it.netlify.app").replace(/\/$/, "");
    return [
      { source: "/say-it", destination: `${sayIt}/`, permanent: true },
      { source: "/say-it/:path*", destination: `${sayIt}/:path*`, permanent: true },
    ];
  },
  async rewrites() {
    return [{ source: "/api/v1/:path*", destination: `${BACKEND_ORIGIN}/api/v1/:path*` }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Google's sign-in popup talks back to this page.
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        ],
      },
    ];
  },
};

export default nextConfig;
