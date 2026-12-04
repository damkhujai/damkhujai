import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Explicitly allow this site (and only it) to use the location API.
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "Permissions-Policy", value: "geolocation=(self)" }] }];
  }
};

export default nextConfig;
