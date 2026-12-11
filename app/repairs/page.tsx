import { publicMetadata } from "@/lib/public-seo";
import { PageHero } from "@/components/ui";
import { RepairRequestForm } from "@/components/repair-request-form";
import { FixSnapRepairEnquiry } from "@/components/fixsnap-repair-enquiry";
import { prisma } from "@/lib/prisma";
import { getCurrentActor } from "@/lib/auth";
import { MarketplaceUnavailable } from "@/components/marketplace-unavailable";
import { hasLocalMarketplaceAccounts } from "@/lib/marketplace-availability";

export const dynamic = "force-dynamic";
export const metadata = publicMetadata("/repairs");

export default async function Repairs({ searchParams }: { searchParams: Promise<{ error?: string; from?: string }> }) {
  if (!hasLocalMarketplaceAccounts()) return <MarketplaceUnavailable feature="repairs" />;
  const [devices, categories, actor, params, shops] = await Promise.all([
    prisma.device.findMany({ where: { active: true }, orderBy: [{ manufacturer: "asc" }, { model: "asc" }] }),
    prisma.repairCategory.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    getCurrentActor(),
    searchParams,
    prisma.merchant.findMany({
      where: { city: { slug: "norwich" }, status: { in: ["DEVELOPMENT", "DEMO", "APPROVED"] }, locations: { some: { active: true, city: { slug: "norwich" } } } },
      select: { id: true, name: true, isFictional: true, locations: { where: { active: true, city: { slug: "norwich" } }, select: { label: true, postcode: true } } },
      orderBy: { name: "asc" },
    }),
  ]);
  const fromFixSnap = params.from === "fixsnap";
  return <>
    <PageHero visual="repair" eyebrow="Repair quotes" title={fromFixSnap ? "Send your FixSnap report" : "Describe it once. Compare local expertise."}
      description={fromFixSnap ? "Choose a local repair shop and request a quotation with your diagnostic results." : "Tell us about your device and weigh quality, turnaround, warranty, reputation and price."} />
    <section className="bg-cloud py-8 sm:py-12">
      <div className="container-page grid gap-6 lg:grid-cols-[1fr_330px]">
        {actor.role === "CUSTOMER" ? fromFixSnap ? <FixSnapRepairEnquiry categories={categories} shops={shops} /> : <RepairRequestForm devices={devices} categories={categories} error={params.error} /> :
          <div className="card"><h2 className="text-2xl font-black">Customer view required</h2><p className="mt-3 text-slate-600">Use the development switcher above to choose Alex and create a repair request.</p></div>}
        <aside className="rounded-2xl bg-ink p-6 text-white">
          <h2 className="text-xl font-black">A better quote includes</h2>
          <ul className="mt-5 grid gap-4 text-sm text-slate-300">{["Part and repair quality", "Realistic turnaround", "Structured warranty", "Merchant reputation", "Clear total price"].map(text => <li key={text} className="border-b border-white/10 pb-4 last:border-0">{text}</li>)}</ul>
          <p className="mt-5 text-sm text-slate-400">{fromFixSnap ? "Only the shop you select receives the request." : "Eligible local demo merchants receive the lead."}</p>
        </aside>
      </div>
    </section>
  </>;
}
