import type { MetadataRoute } from "next";
import { repairCities } from "@/lib/repair-cities";
import { publicPages, siteOrigin } from "@/lib/public-seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = Object.entries(publicPages).filter(([, page]) => !("index" in page) || page.index).map(([path]) => path);
  return [...paths, ...repairCities.map(city => `/cities/${city.slug}`)]
    .map(path => ({ url: new URL(path, siteOrigin).href }));
}
