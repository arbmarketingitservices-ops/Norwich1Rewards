import { publicMetadata } from "@/lib/public-seo";
import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { createElement } from "react";
import { ArrowRight, ClipboardCheck, ScanLine, Smartphone } from "lucide-react";
import { InstallApp } from "@/components/install-app";
import { FixSnapPdfDownload } from "@/components/fixsnap-pdf-download";
import { JourneySteps } from "@/components/journey-steps";
import { isFixSnapAvailable } from "@/lib/fixsnap-availability";
import { hasLocalMarketplaceAccounts } from "@/lib/marketplace-availability";
import { getFixSnapPartner } from "@/lib/fixsnap-partners";

export const metadata = publicMetadata("/device-care");
export const dynamic = "force-dynamic";
export const viewport = { viewportFit: "cover" } as const;
const steps = [
  { icon: Smartphone, title: "Describe the issue", description: "Choose your phone model and tell us what you noticed." },
  { icon: ScanLine, title: "Run guided checks", description: "Test the affected phone or use another device to add photos." },
  { icon: ClipboardCheck, title: "Get your report", description: "See what was observed and share a summary with a shop." },
];

export default async function DeviceCarePage({ searchParams }: {
  searchParams: Promise<{ partner?: string | string[] }>;
}) {
  const { partner: partnerKey } = await searchParams;
  const partner = getFixSnapPartner(partnerKey);
  const localEnquiry = !partner && hasLocalMarketplaceAccounts();
  const recoveryHref = partner
    ? `/device-care?partner=${encodeURIComponent(String(partnerKey))}&intent=recovery#fixsnap-check`
    : "/device-care?intent=recovery#fixsnap-check";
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
          {partner && <p className="mt-4 font-bold text-emerald-300">Phone check for {partner.name}</p>}
          <p className="mt-5 max-w-lg text-lg leading-8 text-slate-200">Run guided phone checks, understand the results and share a summary with a repair shop.</p>
          <a href={diagnosticsAvailable ? "#fixsnap-check" : "#how-fixsnap-works"} className="button-primary mt-6">{diagnosticsAvailable ? "Start my phone check" : "See how FixSnap works"} <ArrowRight size={18} aria-hidden="true" /></a>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-teal-950">
          <Image src="/brand/fixsnap-hero-touch-check.webp" alt="A person tapping a grid during a guided touchscreen check" fill priority sizes="(min-width: 1200px) 540px, (min-width: 1024px) 50vw, 100vw" className="object-cover"/>
        </div>
      </div>
    </section>
    <section id="how-fixsnap-works" className="container-page scroll-mt-24 py-12 sm:py-16">
      <h2 className="section-title mb-5">How FixSnap works</h2>
      <JourneySteps steps={steps} />
      <div className="mt-4 text-sm text-slate-800">
        {!diagnosticsAvailable && <p>Guided checks are currently unavailable on this deployment.</p>}
        {partner
          ? <a href={partner.repairUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-bold underline">Open {partner.name} repairs (new tab)</a>
          : <Link href={localEnquiry ? "/repairs" : "/cities/norwich"} className="mt-2 inline-block font-bold underline">{localEnquiry ? "Get local repair quotes" : "Find a local repair shop"}</Link>}
        <div className="mt-4 flex flex-wrap gap-3"><Link href="/device-care/guides" className="button-outline">Phone safety, backups &amp; liquid damage tips</Link><Link href={recoveryHref} className="button-dark">Data recovery guidance</Link></div>
        <InstallApp />
      </div>
    </section>
    {diagnosticsAvailable && <section id="fixsnap-check" className="scroll-mt-24 bg-cloud py-8">
      <div className="container-page">
        {createElement("fixsnap-diagnostic", {
          "aria-label": "FixSnap guided diagnostic",
          "data-local-enquiry": localEnquiry ? "true" : "false",
          "data-partner-name": partner?.name,
          "data-partner-repair-url": partner?.repairUrl,
        })}
        <Script src="/fixsnap/fixsnap-widget.js" strategy="afterInteractive"/>
        <FixSnapPdfDownload />
      </div>
    </section>}
  </>;
}
