import Link from "next/link";
import { BrandLogo } from "@/components/visuals";
import { brand } from "@/lib/brand";

export function Footer() {
  return <footer className="bg-ink py-6 text-left text-white md:py-10">
    <div className="container-page grid grid-cols-2 gap-x-5 gap-y-5 md:grid-cols-[1.5fr_1fr_1fr]">
      <div className="col-span-2 md:col-span-1"><BrandLogo inverse/><p className="mt-3 max-w-sm text-slate-300">{brand.tagline}</p><p className="mt-2 text-sm text-slate-400">{brand.parentLine}</p></div>
      <div><h2 className="font-bold">Explore</h2><div className="mt-2 grid gap-2 text-sm text-slate-300"><Link href="/device-care">Device Care</Link><Link href="/device-care/guides">Phone safety &amp; backups</Link><Link href="/repairs">Repairs</Link><Link href="/cities/norwich">Norwich repair directory</Link><Link href="/sell">Sell My Phone</Link><Link href="/devices">Devices</Link><Link href="/membership">Membership</Link></div></div>
      <div><h2 className="font-bold">For business</h2><div className="mt-2 grid gap-2 text-sm text-slate-300"><Link href="/for-shops">For Shops</Link><Link href="/dashboard/merchant">Merchant demo</Link><Link href="/dashboard/admin">Admin demo</Link></div></div>
    </div>
    <div className="container-page mt-5 border-t border-white/10 pt-4 text-sm text-slate-400">© {new Date().getFullYear()} {brand.name}. Foundation preview.</div>
  </footer>;
}
