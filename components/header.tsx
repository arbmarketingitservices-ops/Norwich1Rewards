"use client";
import Link from "next/link";
import { Bell, Menu, X } from "lucide-react";
import { useState } from "react";
import { BrandLogo } from "@/components/visuals";

const links = [["Device Care","/device-care"],["Repairs","/repairs"],["Sell My Phone","/sell"],["Devices","/devices"],["Accessories","/accessories"],["Spares","/spares"],["Membership","/membership"],["Offers","/offers"],["For Shops","/for-shops"]];

export function Header() {
  const [open, setOpen] = useState(false);
  return <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
    <div className="container-page flex min-h-16 items-center justify-between gap-4 py-2">
      <Link className="shrink-0 whitespace-nowrap" href="/" onClick={()=>setOpen(false)}><BrandLogo /></Link>
      <nav className="hidden items-center gap-5 lg:flex" aria-label="Main navigation">{links.slice(0,4).map(([label,href])=><Link key={href} href={href} className="whitespace-nowrap text-sm font-bold text-slate-600 hover:text-ink">{label}</Link>)}</nav>
      <div className="hidden shrink-0 items-center gap-3 lg:flex"><Link href="/notifications" className="grid size-11 place-items-center rounded-xl border border-slate-200" aria-label="Notifications"><Bell size={19}/></Link><Link href="/dashboard/customer" className="px-2 py-3 text-sm font-bold">Dashboard</Link><Link href="/membership" className="button-dark text-sm">Join</Link></div>
      <button className="grid size-12 place-items-center rounded-xl border border-slate-200" onClick={()=>setOpen(!open)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open?"Close menu":"Open menu"}>{open?<X/>:<Menu/>}</button>
    </div>
    {open && <div id="mobile-menu" className="border-t border-slate-200 bg-white px-5 pb-6"><nav className="grid grid-cols-2 gap-2 py-4 sm:grid-cols-4" aria-label="Mobile navigation">{links.map(([label,href])=><Link key={href} href={href} onClick={()=>setOpen(false)} className="rounded-xl bg-cloud p-3 text-sm font-bold">{label}</Link>)}</nav><div className="grid grid-cols-3 gap-3"><Link href="/notifications" className="button-outline" onClick={()=>setOpen(false)}>Alerts</Link><Link href="/dashboard/customer" className="button-outline" onClick={()=>setOpen(false)}>Dashboard</Link><Link href="/membership" className="button-dark" onClick={()=>setOpen(false)}>Join</Link></div></div>}
  </header>;
}
