import Link from "next/link";
import Image from "next/image";
import type { LucideIcon } from "lucide-react";
import { CategoryVisual, DeviceImage, MerchantAvatar, type VisualKind } from "@/components/visuals";

const heroArtwork = {
  repair: "/brand/onearbtech-hero-workbench.webp",
  sell: "/brand/onearbtech-hero-product.webp",
  device: "/demo/devices-collection.jpg",
  accessory: "/demo/accessories-collection.jpg",
  spare: "/demo/spares-collection.jpg",
  care: "/brand/onearbtech-hero-journey.webp",
} satisfies Record<VisualKind, string>;

export function PageHero({ eyebrow, title, description, visual, children }: {
  eyebrow: string;
  title: string;
  description: string;
  visual?: VisualKind;
  children?: React.ReactNode;
}) {
  return <section className={`overflow-hidden bg-ink text-white ${visual ? "py-6 sm:py-9" : "py-16 sm:py-20"}`}>
    <div className={`container-page relative ${visual ? "grid items-center gap-4 sm:grid-cols-[3fr_2fr] sm:gap-7" : ""}`}>
      {!visual && <div aria-hidden="true" className="absolute -right-16 -top-24 size-72 rounded-full border-[48px] border-green/10" />}
      <div className="relative">
        <span className="eyebrow">{eyebrow}</span>
        <h1 className={visual ? "text-3xl font-black leading-tight tracking-tight sm:text-4xl lg:text-5xl" : "display max-w-3xl"}>{title}</h1>
        <p className={`max-w-2xl text-slate-300 ${visual ? "mt-3 text-base leading-relaxed sm:text-lg" : "mt-5 text-lg leading-8"}`}>{description}</p>
        {children && <div className="mt-5 flex flex-wrap gap-3">{children}</div>}
      </div>
      {visual && <div className="relative aspect-[2/1] overflow-hidden rounded-xl bg-slate-900 sm:rounded-2xl">
        <Image src={heroArtwork[visual]} alt="" fill sizes="(min-width: 1200px) 440px, (min-width: 640px) 40vw, 100vw" className="object-cover" />
      </div>}
    </div>
  </section>;
}
export function SectionHeading({eyebrow,title,copy,center=false}:{eyebrow?:string;title:string;copy?:string;center?:boolean}){return <div className={center?"mx-auto max-w-2xl text-center":"max-w-2xl"}>{eyebrow&&<div className="mb-3 text-sm font-black uppercase tracking-[.16em] text-green">{eyebrow}</div>}<h2 className="section-title">{title}</h2>{copy&&<p className="mt-4 text-lg leading-8 text-slate-600">{copy}</p>}</div>}
export function FeatureCard({icon:Icon,title,copy,href,visual}:{icon:LucideIcon;title:string;copy:string;href?:string;visual?:VisualKind}){const body=<>{visual?<CategoryVisual kind={visual}/>:<span className="m-6 mb-0 grid size-11 place-items-center rounded-xl bg-mint text-navy"><Icon size={22}/></span>}<div className="p-6"><h3 className="text-xl font-black">{title}</h3><p className="mt-2 leading-7 text-slate-600">{copy}</p>{href&&<span className="mt-5 inline-block font-bold text-navy">Explore <span aria-hidden>→</span></span>}</div></>;return href?<Link href={href} className="group block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lift transition hover:-translate-y-1 hover:border-green">{body}</Link>:<article className="card">{body}</article>}
export function ProductCard({tag,title,meta,price,merchant,visual="device",availability="Available locally",warranty}:{tag:string;title:string;meta:string;price:string;merchant:string;visual?:VisualKind;availability?:string;warranty?:string}){return <article className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:border-green hover:shadow-lift"><DeviceImage title={title} kind={visual} className="aspect-[4/3]"/><div className="p-5"><div className="flex items-center justify-between gap-2"><span className="text-xs font-black uppercase tracking-wider text-green">{tag}</span><span className="text-xs font-bold text-slate-500">{availability}</span></div><h3 className="mt-2 text-lg font-black">{title}</h3><p className="mt-1 text-sm leading-6 text-slate-500">{meta}</p>{warranty&&<p className="mt-2 text-sm font-bold text-navy">{warranty}</p>}<div className="mt-5 flex items-end justify-between gap-3"><div><div className="text-xl font-black">{price}</div><div className="mt-2 flex items-center gap-2"><MerchantAvatar name={merchant}/><div className="text-xs font-bold text-slate-600">{merchant}<span className="block font-normal text-slate-400">Fictional demo merchant</span></div></div></div><button className="rounded-lg bg-ink px-3 py-2 text-sm font-bold text-white">View</button></div></div></article>}
