import type { Metadata } from "next";
import { brand } from "@/lib/brand";

export const publicPages = {
  "/": { title: "Phone diagnostics, repairs and refurbished phones in Norwich", description: "Run a FixSnap phone check, find repair shops around Norwich, sell your phone, and explore refurbished phones and accessories from local businesses." },
  "/device-care": { title: "FixSnap phone diagnostics", description: "Check your phone’s touch, sound, camera and charging with FixSnap. Get a report you can share with a repair shop." },
  "/device-care/guides": { title: "Phone safety, backups and data recovery guide", description: "Protect your iPhone or Android phone with backup, security and liquid damage advice. Learn what to do when a phone will not start and request FixSnap recovery guidance." },
  "/repairs": { title: "Phone repairs and local repair options in Norwich", description: "Find a Norwich-area phone repair shop and prepare for a screen, battery or charging repair with a FixSnap technician summary." },
  "/sell": { title: "Sell your phone in Norwich", description: "Find out what to prepare when selling a used iPhone or Android phone and how local purchase offers work on OneARB Tech." },
  "/devices": { title: "Used and refurbished phones in Norwich", description: "Explore the Norwich phone marketplace and learn what to check on refurbished phones, including condition, warranty and local availability." },
  "/accessories": { title: "Phone accessories in Norwich", description: "Explore accessories for your phone and check what fits before shopping for cases, chargers, cables and screen protectors locally." },
  "/spares": { title: "Phone spare parts in Norwich", description: "Explore replacement screens, batteries and other phone spares. Check exact device compatibility before ordering a part." },
  "/for-shops": { title: "Join the OneARB Tech repair network in Norwich", description: "Find out how independent phone repair shops and mobile businesses can join the OneARB Tech marketplace in Norwich." },
  "/membership": { title: "OneARB Tech membership", description: "Learn about planned customer membership and explore the phone checks and repair directory available now.", index: false },
  "/offers": { title: "Local mobile shop offers in Norwich", description: "Find out how offers from participating mobile shops will work and explore the Norwich directory.", index: false },
} as const;

export type PublicPage = keyof typeof publicPages;
export const siteOrigin = `https://${brand.domain}`;

export function pageMetadata(path: string, title: string, description: string, index = true): Metadata {
  const canonical = new URL(path, siteOrigin).href;
  return {
    title: path === "/" ? `${title} | ${brand.name}` : title,
    description,
    alternates: { canonical },
    robots: index && (!process.env.CONTEXT || process.env.CONTEXT === "production") ? undefined : { index: false },
    openGraph: { title, description, url: canonical, siteName: brand.name, type: "website", locale: "en_GB", images: [{ url: "/brand/onearbtech-hero-journey.webp", width: 1280, height: 960, alt: "Phones and accessories in the OneARB Tech marketplace" }] },
  };
}

export function publicMetadata(path: PublicPage): Metadata {
  const page = publicPages[path];
  return pageMetadata(path, page.title, page.description, !("index" in page) || page.index);
}

export function safeJsonLd(data: object) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
