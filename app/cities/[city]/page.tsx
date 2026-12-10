import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/ui";
import { hasLocalMarketplaceAccounts } from "@/lib/marketplace-availability";
import { postcodeDistrict, repairCities } from "@/lib/repair-cities";
import { prisma } from "@/lib/prisma";

type Props = { params: Promise<{ city: string }>; searchParams: Promise<{ postcode?: string | string[] }> };
export const dynamic = "force-dynamic";
export const dynamicParams = true;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city } = await params;
  const market = repairCities.find(item => item.slug === city);
  if (!market) return { robots: { index: false } };
  return {
    title: `Phone repair shops in ${market.name}`,
    description: market.description,
    alternates: { canonical: `/cities/${market.slug}` },
  };
}

export default async function CityRepairs({ params, searchParams }: Props) {
  const [{ city }, query] = await Promise.all([params, searchParams]);
  const market = repairCities.find(item => item.slug === city);
  if (!market) notFound();
  const postcode = typeof query.postcode === "string" ? query.postcode.trim().slice(0, 12) : "";
  const district = postcodeDistrict(postcode);
  const locations = hasLocalMarketplaceAccounts() ? await prisma.shopLocation.findMany({
    where: {
      active: true, city: { slug: market.slug },
      merchant: { status: "APPROVED", isFictional: false },
    },
    select: { id: true, label: true, address: true, area: true, postcode: true, merchant: { select: { name: true } } },
    orderBy: [{ merchant: { name: "asc" } }, { label: "asc" }],
  }) : [];
  const results = postcode ? locations.filter(location => district && postcodeDistrict(location.postcode ?? "") === district) : locations;
  return <>
    <PageHero eyebrow="Local repair directory" title={`Phone repair shops in ${market.name}`} description={market.description}/>
    <section className="container-page py-12">
      <form action={`/cities/${market.slug}`} className="flex flex-wrap items-end gap-3">
        <label className="block font-bold">UK postcode or district
          <input className="field mt-1" name="postcode" placeholder="e.g. NR1" defaultValue={postcode} maxLength={12} required />
        </label>
        <button className="button-dark">Find shops</button>
        {postcode && <Link href={`/cities/${market.slug}`} className="button-outline">Clear search</Link>}
      </form>
      <p className="mt-3 text-sm text-slate-600">Matches shop locations in the same postcode district. Results are alphabetical.</p>
      {postcode && !district && <p role="alert" className="mt-4 font-bold">Enter a UK postcode or district such as NR1.</p>}
      <h2 className="mt-8 text-2xl font-black">{district ? `Shops in ${district}` : `Repair shops in ${market.name}`}</h2>
      {results.length ? <ul className="mt-5 grid gap-4 md:grid-cols-2">
        {results.map(location => <li key={location.id} className="card">
          <h3 className="text-lg font-bold">{location.merchant.name}</h3>
          <p className="mt-2 text-slate-700">{[location.address || location.area || location.label, location.postcode].filter(Boolean).join(", ")}</p>
        </li>)}
      </ul> : <p className="mt-4 text-slate-700">
        {district ? `No approved shops are listed in ${district} yet. Try another district or clear your search.` : "No approved public shop listings are available yet."}
      </p>}
      <Link href="/device-care" className="button-outline mt-6">Run a device check</Link>
    </section>
  </>;
}
