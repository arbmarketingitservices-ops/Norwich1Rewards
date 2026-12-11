import Link from "next/link";
import { PageHero } from "@/components/ui";
import type { VisualKind } from "@/components/visuals";

export function MarketplaceGuide({ eyebrow, title, description, visual, heading, points }: {
  eyebrow: string;
  title: string;
  description: string;
  visual: VisualKind;
  heading: string;
  points: readonly string[];
}) {
  return <>
    <PageHero eyebrow={eyebrow} title={title} description={description} visual={visual} />
    <section className="container-page py-8">
      <h2 className="section-title">{heading}</h2>
      <ul className="mt-4 max-w-2xl list-disc space-y-2 pl-5 text-slate-700">
        {points.map(point => <li key={point}>{point}</li>)}
      </ul>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/cities/norwich" className="button-dark">Browse the Norwich directory</Link>
        <Link href="/device-care" className="button-outline">Check a phone with FixSnap</Link>
      </div>
    </section>
  </>;
}
