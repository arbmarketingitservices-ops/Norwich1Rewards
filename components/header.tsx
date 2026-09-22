"use client";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useState } from "react";

const links = [["Repairs","/repairs"],["Sell My Phone","/sell"],["Devices","/devices"],["Accessories","/accessories"],["Spares","/spares"],["Membership","/membership"],["Offers","/offers"],["For Shops","/for-shops"]];

export function Header() {
  const [open, setOpen] = useState(false);
  return <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
    <div className="container-page flex h-18 items-center justify-between py-3">
      <Link href="/" className="flex items-center gap-2 text-xl font-black tracking-tight" onClick={()=>setOpen(false)}><span className="grid size-9 place-items-center rounded-xl bg-ink text-green">N1</span> Norwich One</Link>
      <nav className="hidden items-center gap-5 xl:flex" aria-label="Main navigation">{links.map(([label,href])=><Link key={href} href={href} className="text-sm font-bold text-slate-600 hover:text-ink">{label}</Link>)}</nav>
      <div className="hidden items-center gap-3 xl:flex"><Link href="/dashboard/customer" className="px-2 py-3 text-sm font-bold">Sign in</Link><Link href="/membership" className="button-dark text-sm">Join Norwich One</Link></div>
      <button className="grid size-12 place-items-center rounded-xl border border-slate-200 xl:hidden" onClick={()=>setOpen(!open)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open?"Close menu":"Open menu"}>{open?<X/>:<Menu/>}</button>
    </div>
    {open && <div id="mobile-menu" className="border-t border-slate-200 bg-white px-5 pb-6 xl:hidden"><nav className="grid grid-cols-2 gap-2 py-4 sm:grid-cols-4" aria-label="Mobile navigation">{links.map(([label,href])=><Link key={href} href={href} onClick={()=>setOpen(false)} className="rounded-xl bg-cloud p-3 text-sm font-bold">{label}</Link>)}</nav><div className="grid grid-cols-2 gap-3"><Link href="/dashboard/customer" className="button-outline" onClick={()=>setOpen(false)}>Sign in</Link><Link href="/membership" className="button-dark" onClick={()=>setOpen(false)}>Join</Link></div></div>}
  </header>;
}
