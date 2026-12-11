import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/ui";
import { hasLocalMarketplaceAccounts } from "@/lib/marketplace-availability";
import { postcodeDistrict, repairCities } from "@/lib/repair-cities";
import { prisma } from "@/lib/prisma";
import { pageMetadata, safeJsonLd, siteOrigin } from "@/lib/public-seo";

type Props = { params: Promise<{ city: string }>; searchParams: Promise<{ postcode?: string | string[] }> };
export const dynamic = "force-dynamic";
export const dynamicParams = true;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city } = await params;
  const market = repairCities.find(item => item.slug === city);
  if (!market) return { robots: { index: false } };
  return pageMetadata(`/cities/${market.slug}`, `Phone repair shops in ${market.name} and nearby`, market.description);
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
    select: { id: true, label: true, address: true, area: true, postcode: true, merchant: { select: { name: true, reviews: { where: { isPublic: true, request: { status: "COMPLETED" } }, select: { id: true, rating: true, comment: true }, orderBy: { createdAt: "desc" } } } } },
    orderBy: [{ merchant: { name: "asc" } }, { label: "asc" }],
  }) : [];
  const results = postcode ? locations.filter(location => district && postcodeDistrict(location.postcode ?? "") === district) : locations;
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteOrigin },
        { "@type": "ListItem", position: 2, name: `Phone repair in ${market.name}`, item: `${siteOrigin}/cities/${market.slug}` },
      ],
    }) }} />
    <PageHero visual="repair" eyebrow="Local repair directory" title={`Phone repair shops in ${market.name}`} description={market.description}/>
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
          {location.merchant.reviews.length > 0 ? <details className="mt-4">
            <summary className="cursor-pointer font-bold text-amber-700">★ {(location.merchant.reviews.reduce((sum, review) => sum + review.rating, 0) / location.merchant.reviews.length).toFixed(1)} / 5 · {location.merchant.reviews.length} verified reviews</summary>
            <ul className="mt-3 space-y-2">
              {location.merchant.reviews.slice(0, 10).map(review => <li key={review.id} className="rounded-lg bg-cloud p-3">
                <strong aria-label={`${review.rating} out of 5 stars`}>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</strong>
                {review.comment && <p className="mt-1 break-words text-sm text-slate-700">{review.comment}</p>}
              </li>)}
            </ul>
          </details> : <p className="mt-3 text-sm text-slate-600">No public verified reviews yet.</p>}
        </li>)}
      </ul> : <p className="mt-4 text-slate-700">
        {district ? `No approved shops are listed in ${district} yet. Try another district or clear your search.` : "No approved public shop listings are available yet."}
      </p>}
      <Link href="/device-care" className="button-outline mt-6">Run a device check</Link>
      {market.slug === "norwich" && <section className="mt-8 border-t border-slate-200 pt-6">
        <h2 className="text-2xl font-black">Looking for phone repairs near Norwich?</h2>
        <p className="mt-2 max-w-2xl text-slate-700">Use your postcode whether you are in Norwich city centre or one of the surrounding areas below. The directory searches the same postcode district. If your district has no listings, try a nearby district you can travel to.</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          <li><strong>North and east</strong><p className="text-slate-700">Old Catton, Sprowston and Thorpe St Andrew.</p></li>
          <li><strong>West and north-west</strong><p className="text-slate-700">Costessey, Hellesdon, Drayton and Taverham.</p></li>
          <li><strong>South and south-west</strong><p className="text-slate-700">Cringleford, Hethersett and Wymondham.</p></li>
        </ul>
        <h3 className="mt-6 font-bold">Before contacting a shop</h3>
        <p className="mt-1 max-w-2xl text-slate-700">Have your exact phone model and symptoms ready. For a screen, battery or charging port repair, ask whether the quote includes parts, labour and a warranty, and when the phone will be ready.</p>
      </section>}
    </section>
  </>;
}
