import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BadgePoundSterling, BatteryCharging, Headphones, MapPin, PackageSearch, ScanLine, ShieldCheck, Smartphone, Store, Wrench } from "lucide-react";
import { FeatureCard, SectionHeading } from "@/components/ui";
import { CityPicker } from "@/components/city-picker";
import { JourneySteps } from "@/components/journey-steps";
import { HomepageChat } from "@/components/homepage-chat";
import { InstallApp } from "@/components/install-app";
import { brand } from "@/lib/brand";
import { publicMetadata, safeJsonLd, siteOrigin } from "@/lib/public-seo";

export const metadata = publicMetadata("/");

const services=[
  {icon:Wrench,title:"Repairs",copy:"Describe the fault once and compare considered quotes from local repairers.",href:"/repairs",visual:"repair"},
  {icon:BadgePoundSterling,title:"Sell My Phone",copy:"Share your device details and choose between offers from participating shops.",href:"/sell",visual:"sell"},
  {icon:Smartphone,title:"Used & refurbished",copy:"Discover inspected local devices with clear condition and warranty details.",href:"/devices",visual:"device"},
  {icon:Headphones,title:"Accessories",copy:"Find useful accessories nearby, with future reserve and fitting options.",href:"/accessories",visual:"accessory"},
  {icon:BatteryCharging,title:"Spare parts",copy:"Search compatible parts for retail and trade needs without guesswork.",href:"/spares",visual:"spare"},
  {icon:ShieldCheck,title:"Membership",copy:"Practical phone care and selected benefits from trusted local businesses.",href:"/membership",visual:"care"},
] as const;
export default function Home(){return <>
  <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd({
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": `${siteOrigin}/#organization`, name: brand.name, url: `${siteOrigin}/`, logo: `${siteOrigin}/brand/onearbtech-green-512.png` },
      { "@type": "WebSite", "@id": `${siteOrigin}/#website`, name: brand.name, url: `${siteOrigin}/`, publisher: { "@id": `${siteOrigin}/#organization` } },
    ],
  }) }} />
  <section className="bg-[#eefaf5] py-4 sm:py-7">
    <div className="container-page">
      <div className="relative isolate overflow-hidden rounded-[1.5rem] bg-[#08251f] text-white sm:rounded-[2rem]">
        <div className="relative z-10 px-5 pb-2 pt-7 sm:px-10 sm:pt-10 lg:max-w-[56%] lg:py-12">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-200">Norwich’s local phone marketplace</p>
          <h1 className="mt-3 text-[clamp(2rem,6vw,3.75rem)] font-black leading-[1.02] tracking-tight">
            Check it. Fix it.<br/><span className="text-emerald-300">Sell it or upgrade.</span>
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-emerald-50/90 sm:text-base">Check your phone with FixSnap, find local repair shops, or shop refurbished phones and accessories in Norwich.</p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link href="/device-care" className="button-primary">Check my phone <ArrowRight size={17} aria-hidden="true"/></Link>
            <Link href="/cities/norwich" className="inline-flex min-h-11 items-center rounded-xl border border-white/40 px-4 text-sm font-bold hover:bg-white/10">Find a repair shop</Link>
          </div>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-emerald-100">
            <Link href="/sell" className="underline underline-offset-4">Sell my phone</Link>
            <Link href="/devices" className="underline underline-offset-4">Shop refurbished phones</Link>
          </div>
        </div>
        <div aria-hidden="true" className="relative mx-auto aspect-[4/3] w-full max-w-md lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[56%] lg:max-w-none">
          <Image src="/brand/onearbtech-hero-journey.webp" alt="" fill priority sizes="(min-width: 1024px) 56vw, (min-width: 480px) 448px, 100vw" className="object-contain lg:object-right"/>
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#08251f,transparent_18%)] lg:bg-[linear-gradient(to_right,#08251f,transparent_30%)]" />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-start gap-x-5 gap-y-2">
        <HomepageChat />
        <CityPicker />
        <InstallApp />
      </div>
    </div>
  </section>
  <section className="py-6 sm:py-9"><div className="container-page"><SectionHeading title="Start with what you need" copy="Repair, sell, shop or care for your phone through independent businesses in Norwich."/><div className="mt-4 grid gap-3 sm:mt-5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">{services.map(s=><FeatureCard key={s.title} {...s}/>)}</div></div></section>
  <section className="bg-cloud py-6 sm:py-8">
    <div className="container-page">
      <h2 className="section-title mb-3 sm:mb-4">How {brand.name} works</h2>
      <JourneySteps steps={[
        { icon: ScanLine, title: "Check your phone", description: "Use FixSnap to check a fault or decide what to do next." },
        { icon: MapPin, title: "Find local shops", description: "Search Norwich by postcode for repairs and device services." },
        { icon: ShieldCheck, title: "Choose your next step", description: "Compare repair options or explore selling and upgrading." },
      ]} />
    </div>
  </section>
  <section className="py-6 sm:py-9"><div className="container-page"><div className="grid items-center gap-5 rounded-[1.5rem] bg-navy p-5 text-white sm:gap-7 sm:p-8 lg:grid-cols-2"><div><span className="eyebrow">For Norwich mobile shops</span><h2 className="section-title">Meet customers already looking for your services.</h2><p className="mt-4 leading-7 text-slate-300">Build a trusted local profile, respond to qualified repair and purchase leads, and bring your products into one connected marketplace.</p><Link href="/for-shops" className="button-primary mt-4">Register your interest <ArrowRight size={18}/></Link></div><div className="grid grid-cols-2 gap-3">{[[Store,"Shop profile"],[Wrench,"Repair leads"],[PackageSearch,"Local inventory"],[ShieldCheck,"Trusted presence"]].map(([Icon,label])=>{const I=Icon as typeof Store;return <div key={label as string} className="rounded-2xl border border-white/10 bg-white/5 p-3 sm:p-4"><I className="text-green"/><div className="mt-2 font-bold">{label as string}</div></div>})}</div></div></div></section>
</>}
