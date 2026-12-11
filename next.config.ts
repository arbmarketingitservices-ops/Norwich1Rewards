import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      // Client navigation keeps the original document's policy when opening FixSnap.
      { source: "/:path*", headers: [{ key: "Permissions-Policy", value: "camera=(self), microphone=(self), accelerometer=(self), gyroscope=(self), battery=(self), geolocation=()" }] },
      ...["/dashboard/:path*", "/notifications", "/repairs/:id", "/sell/:id"].map(source => ({
        source,
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      })),
    ];
  },
};
export default nextConfig;
