import type { NextConfig } from "next";

const CANONICAL_HOST = "deshimaps.vercel.app";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Explicitly allow this site (and only it) to use the location API.
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "Permissions-Policy", value: "geolocation=(self)" }] }];
  },
  // Production only: if someone opens an old deployment address (e.g. damkhujai-xxxx-damkhujai.vercel.app),
  // send them to the main domain, keeping the path. Also catches deshimaps-<hash>-<team>.vercel.app deployment
  // addresses (but not deshimaps.vercel.app itself). Preview deployments are left alone.
  async redirects() {
    if (process.env.VERCEL_ENV !== "production") return [];
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "(?<host>(damkhujai(-.*)?|deshimaps-.+)\\.vercel\\.app)" }],
        destination: `https://${CANONICAL_HOST}/:path*`,
        permanent: false
      }
    ];
  }
};

export default nextConfig;
