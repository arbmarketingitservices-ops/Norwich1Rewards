import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { createElement } from "react";
import { InstallApp } from "@/components/install-app";
import { isFixSnapAvailable } from "@/lib/fixsnap-availability";
import { hasLocalMarketplaceAccounts } from "@/lib/marketplace-availability";

export const metadata: Metadata = { title: "FixSnap phone diagnostics", description: "Run guided phone checks and share a reviewed FixSnap report with a local repair shop.", alternates: { canonical: "/device-care" } };
export const dynamic = "force-dynamic";
const steps = [
  { title: "Choose which phone to use", description: "Open FixSnap in the browser on the phone with the problem. If its screen or browser is unusable, open FixSnap on another phone and enter the model of the affected phone." },
  { title: "Describe the symptoms", description: "Say when the problem started, what triggers it and what still works. Leave out passwords, serial numbers and personal details." },
  { title: "Follow the available checks", description: "Follow the prompts for touch, sound, motion and camera. Allow access only for checks you choose to run. Skip any check you can’t complete. On a second phone, you can add photos of the affected device and describe its symptoms." },
  { title: "Review the suggested next steps", description: "When analysis is enabled, FixSnap uses your symptoms and any test observations to suggest possible causes and next steps. A technician can confirm the fault, and local shops can provide repair quotes." },
];

export default function DeviceCarePage() {
  const diagnosticsAvailable = isFixSnapAvailable();
  return <>
    <section className="bg-ink py-10 text-white sm:py-16">
      <div className="container-page grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
        <div>
          <div className="flex items-center gap-3 text-xl font-bold">
            <Image src="/brand/fixsnap-ai-emblem.png" width={48} height={48} alt=""/>
            <span>FixSnap <span className="text-emerald-300">AI</span><span className="block text-xs font-bold uppercase tracking-widest text-slate-300">Diagnostics</span></span>
          </div>
          <h1 className="mt-5 text-5xl font-black leading-[1.04] tracking-tight sm:text-6xl">What’s wrong with your phone?</h1>
          <p className="mt-5 max-w-lg text-lg leading-8 text-slate-200">Customer mode helps you choose relevant checks, understand the results and share a summary with a repair shop.</p>
          <a href="#how-fixsnap-works" className="button-primary mt-6">See how to run a check</a>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-teal-950">
          <Image src="/brand/fixsnap-hero-touch-check.webp" alt="A person tapping a grid during a guided touchscreen check" fill priority sizes="(min-width: 1200px) 540px, (min-width: 1024px) 50vw, 100vw" className="object-cover"/>
        </div>
      </div>
    </section>
    <section id="how-fixsnap-works" className="container-page scroll-mt-24 py-12 sm:py-16">
      <h2 className="section-title">How to check your phone</h2>
      <ol className="mt-7 grid list-decimal gap-6 pl-6 marker:font-bold marker:text-teal-800 md:grid-cols-2 md:gap-x-14">
        {steps.map(({ title, description }) => <li key={title} className="pl-2">
          <h3 className="text-lg font-bold">{title}</h3>
          <p className="mt-2 leading-7 text-slate-700">{description}</p>
        </li>)}
      </ol>
      <div className="mt-8 rounded-2xl bg-mint p-5 text-slate-800">
        <p>{diagnosticsAvailable ? "Try the guided checks below and choose a live or sample report." : "Guided checks are currently unavailable on this deployment."}</p>
        <Link href={hasLocalMarketplaceAccounts() ? "/repairs" : "/cities/norwich"} className="mt-2 inline-block font-bold underline">{hasLocalMarketplaceAccounts() ? "Get local repair quotes" : "Find a local repair shop"}</Link>
        <InstallApp />
      </div>
    </section>
    {diagnosticsAvailable && <section className="bg-cloud py-12">
      <div className="container-page">
        {createElement("fixsnap-diagnostic", {
          "aria-label": "FixSnap guided diagnostic",
          "data-local-enquiry": hasLocalMarketplaceAccounts() ? "true" : "false",
        })}
        <Script src="/fixsnap/fixsnap-widget.js" strategy="afterInteractive"/>
      </div>
    </section>}
  </>;
}
