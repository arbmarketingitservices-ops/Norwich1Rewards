import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  reactStrictMode: true,
  async headers() {
    return [
      { source: "/:path((?!device-care(?:/|$)).*)", headers: [{ key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }] },
      { source: "/device-care", headers: [{ key: "Permissions-Policy", value: "camera=(self), microphone=(self), accelerometer=(self), gyroscope=(self), battery=(self), geolocation=()" }] },
    ];
  },
};
export default nextConfig;
