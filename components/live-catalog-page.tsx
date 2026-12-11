import { MarketplaceGuide } from "@/components/marketplace-guide";
import { hasLocalMarketplaceAccounts } from "@/lib/marketplace-availability";
import Link from "next/link";
import { reserveCatalogItemAction } from "@/app/actions";
import { DeviceImage } from "@/components/visuals";
import { PageHero } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import type { CatalogItemType } from "@prisma/client";
import type { VisualKind } from "@/components/visuals";


const catalogGuides: Partial<Record<CatalogItemType, { title: string; heading: string; points: string[] }>> = {
  DEVICE: { title: "Used and refurbished phones in Norwich", heading: "What to check before you buy", points: [
    "Ask about the phone’s condition grade, battery health and warranty coverage.",
    "Check whether the phone is unlocked and confirm the return policy with the seller.",
  ] },
  ACCESSORY: { title: "Phone accessories in Norwich", heading: "Find an accessory that fits", points: [
    "Match cases and screen protectors to the exact phone model.",
    "Check the connector and charging standard before buying a charger or cable.",
  ] },
  SPARE_PART: { title: "Phone spare parts in Norwich", heading: "Check compatibility before ordering", points: [
    "Confirm the model number and part revision, especially for displays and charging assemblies.",
    "Ask whether the part is original, refurbished or aftermarket and what warranty is included.",
  ] },
};

export async function LiveCatalogPage({type,eyebrow,title,description,visual,searchParams,path}:{type:CatalogItemType;eyebrow:string;title:string;description:string;visual:VisualKind;searchParams:Promise<{q?:string;category?:string;device?:string;reserved?:string;error?:string}>;path:string}){
  if (!hasLocalMarketplaceAccounts()) {
    const guide = catalogGuides[type];
    if (guide) return <MarketplaceGuide eyebrow={eyebrow} title={guide.title} visual={visual}
      description="Online stock and reservations are coming soon. Here’s what to check when shopping locally."
      heading={guide.heading} points={guide.points} />;
  }
  const query=await searchParams,q=query.q?.trim()||"",category=query.category||"",device=query.device||"";const[items,categories,devices]=await Promise.all([prisma.catalogItem.findMany({where:{type,status:"ACTIVE",...(category&&{category}),...(device&&{compatibility:{some:{deviceId:device}}}),...(q&&{OR:[{title:{contains:q}},{description:{contains:q}},{category:{contains:q}}]})},include:{merchant:true,location:true,compatibility:{include:{device:true}}},orderBy:[{stockQuantity:"desc"},{title:"asc"}]}),prisma.catalogItem.findMany({where:{type,status:"ACTIVE"},distinct:["category"],select:{category:true},orderBy:{category:"asc"}}),prisma.device.findMany({where:{active:true},orderBy:[{manufacturer:"asc"},{model:"asc"}]})]);return <><PageHero visual={visual} eyebrow={eyebrow} title={title} description={description}/><section className="py-12"><div className="container-page">{query.reserved&&<div role="status" className="mb-6 rounded-xl bg-mint p-4 font-bold">Reserved for collection. Your shop will confirm when it is ready.</div>}{query.error&&<div role="alert" className="mb-6 rounded-xl bg-rose-50 p-4 font-bold text-rose-800">{decodeURIComponent(query.error)}</div>}<form className="card grid gap-3 md:grid-cols-[1fr_220px_260px_auto]"><input name="q" defaultValue={q} className="field" placeholder="Search the local catalogue"/><select name="category" defaultValue={category} className="field"><option value="">All categories</option>{categories.map(x=><option key={x.category}>{x.category}</option>)}</select><select name="device" defaultValue={device} className="field"><option value="">All compatible devices</option>{devices.map(x=><option key={x.id} value={x.id}>{x.manufacturer} {x.model}</option>)}</select><button className="button-primary">Search</button></form><div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map(item=><article key={item.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><DeviceImage title={item.title} kind={visual} className="aspect-[4/3]"/><div className="p-5"><div className="flex justify-between gap-2"><span className="text-xs font-black uppercase tracking-wider text-green">{item.conditionLabel||item.category}</span><span className="text-xs font-bold text-slate-500">{item.stockQuantity>0?`${item.stockQuantity} available`:"Sold out"}</span></div><h2 className="mt-2 text-xl font-black">{item.title}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{item.description}</p>{item.compatibility.length>0&&<p className="mt-3 text-xs font-bold text-slate-500">Fits: {item.compatibility.map(x=>x.device.model).join(", ")}</p>}<div className="mt-4 font-bold">{item.warrantyMonths?`${item.warrantyMonths}-month warranty · `:""}{item.tradeOnly?"Trade only":"Retail & trade"}</div><div className="mt-5 flex items-end justify-between gap-3"><div><div className="text-2xl font-black">{item.pricePence==null?"Price on request":new Intl.NumberFormat("en-GB",{style:"currency",currency:"GBP"}).format(item.pricePence/100)}</div><div className="mt-1 text-xs text-slate-500">{item.merchant.name} · {item.location.label}</div></div>{item.stockQuantity>0&&!item.tradeOnly&&<form action={reserveCatalogItemAction}><input type="hidden" name="itemId" value={item.id}/><input type="hidden" name="returnTo" value={path}/><button className="button-primary">Reserve</button></form>}</div></div></article>)}{items.length===0&&<div className="card sm:col-span-2 lg:col-span-3">No matching local stock. Try clearing a filter.</div>}</div><div className="mt-10 rounded-2xl bg-mint p-5 text-sm font-bold">Reservations hold stock for 48 hours and are paid directly to the shop on collection. <Link href="/dashboard/customer" className="underline">View your reservations</Link>.</div></div></section></>}
