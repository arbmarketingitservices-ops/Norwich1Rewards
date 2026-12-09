import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      { source: "/:path*", headers: [{ key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }] },
      { source: "/device-care", headers: [{ key: "Permissions-Policy", value: "camera=(self), microphone=(self), accelerometer=(self), gyroscope=(self), geolocation=()" }] },
    ];
  },
};
export default nextConfig;
