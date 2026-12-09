import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BadgePoundSterling, BatteryCharging, Headphones, PackageSearch, ShieldCheck, Smartphone, Store, Wrench } from "lucide-react";
import { FeatureCard, SectionHeading } from "@/components/ui";

const services=[
  {icon:Wrench,title:"Repairs",copy:"Describe the fault once and compare considered quotes from local repairers.",href:"/repairs",visual:"repair"},
  {icon:BadgePoundSterling,title:"Sell My Phone",copy:"Share your device details and choose between offers from participating shops.",href:"/sell",visual:"sell"},
  {icon:Smartphone,title:"Used & refurbished",copy:"Discover inspected local devices with clear condition and warranty details.",href:"/devices",visual:"device"},
  {icon:Headphones,title:"Accessories",copy:"Find useful accessories nearby, with future reserve and fitting options.",href:"/accessories",visual:"accessory"},
  {icon:BatteryCharging,title:"Spare parts",copy:"Search compatible parts for retail and trade needs without guesswork.",href:"/spares",visual:"spare"},
  {icon:ShieldCheck,title:"Membership",copy:"Practical phone care and selected benefits from trusted local businesses.",href:"/membership",visual:"care"},
] as const;
export default function Home(){return <>
  <section className="bg-[#eefaf5] py-10 sm:py-16">
    <div className="container-page grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
      <div>
        <p className="text-sm font-bold text-teal-800">Norwich’s local phone marketplace</p>
        <h1 className="mt-4 text-5xl font-black leading-[1.04] tracking-tight sm:text-6xl">From your first device check to your next phone.</h1>
        <p className="mt-5 max-w-lg text-lg leading-8 text-slate-700">Start with FixSnap, compare local repair quotes, sell a phone you no longer use, or shop refurbished devices and accessories from Norwich businesses.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/device-care" className="button-dark">Explore FixSnap <ArrowRight size={18}/></Link>
          <Link href="/repairs" className="button-outline">Get repair quotes</Link>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold text-teal-800">
          <Link href="/sell" className="underline underline-offset-4">Sell my phone</Link>
          <Link href="/devices" className="underline underline-offset-4">Shop refurbished phones</Link>
        </div>
      </div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] bg-mint">
        <Image src="/brand/onearbtech-hero-journey.webp" alt="Illustration of device checks, phone comparison, and refurbished phones and accessories" fill priority sizes="(min-width: 1200px) 540px, (min-width: 1024px) 50vw, 100vw" className="object-cover"/>
      </div>
    </div>
  </section>
  <section className="py-20"><div className="container-page"><SectionHeading eyebrow="Everything mobile, locally" title="Start with what you need" copy="Repair, sell, shop or care for your phone through independent businesses in Norwich."/><div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{services.map(s=><FeatureCard key={s.title} {...s}/>)}</div></div></section>
  <section className="bg-cloud py-20"><div className="container-page"><SectionHeading center eyebrow="How OneARBTech works" title="A clearer route to the right local shop"/><div className="mt-12 grid gap-5 md:grid-cols-4">{["Tell us what you need","Local shops respond","Compare your options","Choose the right business"].map((x,i)=><article key={x} className="relative rounded-2xl bg-white p-6"><span className="text-4xl font-black text-green">0{i+1}</span><h3 className="mt-5 text-lg font-black">{x}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{["Share the useful details in a few simple steps.","Relevant Norwich businesses can review your request.","Consider quality, timing, warranty, reputation and price.","You stay in control of the decision."][i]}</p></article>)}</div></div></section>
  <section className="py-20"><div className="container-page grid items-center gap-10 rounded-[2rem] bg-navy p-8 text-white sm:p-12 lg:grid-cols-2"><div><span className="eyebrow">For Norwich mobile shops</span><h2 className="section-title">Meet customers already looking for your services.</h2><p className="mt-4 leading-7 text-slate-300">Build a trusted local profile, respond to qualified repair and purchase leads, and bring your products into one connected marketplace.</p><Link href="/for-shops" className="button-primary mt-7">Register your interest <ArrowRight size={18}/></Link></div><div className="grid grid-cols-2 gap-3">{[[Store,"Shop profile"],[Wrench,"Repair leads"],[PackageSearch,"Local inventory"],[ShieldCheck,"Trusted presence"]].map(([Icon,label])=>{const I=Icon as typeof Store;return <div key={label as string} className="rounded-2xl border border-white/10 bg-white/5 p-5"><I className="text-green"/><div className="mt-4 font-bold">{label as string}</div></div>})}</div></div></section>
</>}
