import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { DevUserSwitcher } from "@/components/dev-user-switcher";

export const metadata: Metadata = {
  metadataBase: new URL("https://norwichone.co.uk"),
  title: { default: "Norwich One | Norwich's local mobile marketplace", template: "%s | Norwich One" },
  description: "Compare local phone repair quotes, sell your phone, and discover devices, accessories and parts from Norwich businesses.",
  openGraph: { title: "Norwich One", description: "One place for Norwich mobile services.", type: "website", locale: "en_GB" },
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-GB"><body><DevUserSwitcher /><Header /><main>{children}</main><Footer /></body></html>;
}
