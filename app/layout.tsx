import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { DevUserSwitcher } from "@/components/dev-user-switcher";
import { CookieNotice } from "@/components/cookie-notice";
import { brand } from "@/lib/brand";

export const metadata: Metadata = {
  metadataBase: new URL(`https://${brand.domain}`),
  title: { default: `${brand.name} | Norwich's local mobile marketplace`, template: `%s | ${brand.name}` },
  description: "Compare local phone repair quotes, sell your phone, and discover devices, accessories and parts from Norwich businesses.",
  openGraph: { title: brand.name, description: brand.tagline, type: "website", locale: "en_GB" },
  icons: { icon: "/brand/onearbtech-green-96.png", apple: "/brand/onearbtech-green-192.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-GB"><body><DevUserSwitcher /><Header /><main>{children}</main><Footer /><CookieNotice /></body></html>;
}
