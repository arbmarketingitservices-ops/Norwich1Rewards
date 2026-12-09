import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "OneARBTech",
    short_name: "OneARBTech",
    description: "Device checks, repair quotes and refurbished phones.",
    start_url: "/device-care",
    scope: "/",
    display: "standalone",
    background_color: "#eefaf5",
    theme_color: "#0b2039",
    icons: [
      { src: "/brand/onearbtech-blue-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/onearbtech-blue-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
