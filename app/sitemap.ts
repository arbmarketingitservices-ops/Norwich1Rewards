import type { MetadataRoute } from "next";
import { repairCities } from "@/lib/repair-cities";
import { brand } from "@/lib/brand";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/device-care", "/for-shops", ...repairCities.map(city => `/cities/${city.slug}`)]
    .map(path => ({ url: new URL(path, `https://${brand.domain}`).href }));
}
