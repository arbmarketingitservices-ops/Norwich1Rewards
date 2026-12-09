import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { createElement } from "react";
import { hasHostedPreviewPassword } from "@/lib/fixsnap-preview";

export const metadata: Metadata = { title: "Device diagnostic", description: "Use FixSnap AI to understand a device problem before comparing local repair options." };
export const dynamic = "force-dynamic";
const steps = [
  { title: "Choose which phone to use", description: "Open FixSnap in the browser on the phone with the problem. If its screen or browser is unusable, open FixSnap on another phone and enter the model of the affected phone." },
  { title: "Describe the symptoms", description: "Say when the problem started, what triggers it and what still works. Leave out passwords, serial numbers and personal details." },
  { title: "Follow the available checks", description: "Follow the prompts for touch, sound, motion and camera. Allow access only for checks you choose to run. Skip any check you can’t complete. On a second phone, you can add photos of the affected device and describe its symptoms." },
  { title: "Review the suggested next steps", description: "When analysis is enabled, FixSnap uses your symptoms and any test observations to suggest possible causes and next steps. A technician can confirm the fault, and local shops can provide repair quotes." },
];

export default function DeviceCarePage() {
  const localPreview = process.env.NODE_ENV === "development" || hasHostedPreviewPassword();
  return <>
    <section className="bg-ink py-10 text-white sm:py-16">
      <div className="container-page grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
        <div>
          <div className="flex items-center gap-3 text-xl font-bold">
            <Image src="/brand/fixsnap-ai-emblem.png" width={48} height={48} alt=""/>
            <span>FixSnap <span className="text-emerald-300">AI</span><span className="block text-xs font-bold uppercase tracking-widest text-slate-300">Diagnostics</span></span>
          </div>
          <h1 className="mt-5 text-5xl font-black leading-[1.04] tracking-tight sm:text-6xl">What’s wrong with your phone?</h1>
          <p className="mt-5 max-w-lg text-lg leading-8 text-slate-200">Start with the symptoms. FixSnap helps you work out what to check and when to ask a repair shop for help.</p>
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
        <p>{localPreview ? "Try the guided checks below. You can view a clearly labelled sample report or generate a live report with a configured Gemini key." : "Guided checks are currently available in development and protected previews."}</p>
        <Link href="/repairs" className="mt-2 inline-block font-bold underline">Get local repair quotes</Link>
      </div>
    </section>
    {localPreview && <section className="bg-cloud py-12">
      <div className="container-page">
        {createElement("fixsnap-diagnostic", { "aria-label": "FixSnap guided diagnostic" })}
        <Script src="/fixsnap/fixsnap-widget.js" strategy="afterInteractive"/>
      </div>
    </section>}
  </>;
}
