import Link from "next/link";
import { PageHero } from "@/components/ui";

export function MarketplaceUnavailable({ feature }: { feature: "membership" | "repairs" }) {
  const membership = feature === "membership";
  return <>
    <PageHero
      eyebrow={membership ? "OneARB Tech Membership" : "Repair quotes"}
      title={membership ? "Membership is coming soon" : "Online repair quotes are coming soon"}
      description={membership
        ? "Membership sign-ups aren’t open yet. You can still run a device check or browse the local repair directory."
        : "Online enquiries and quote comparison aren’t open yet. Browse local shops, or run a FixSnap check and download a summary to share directly."}
    />
    <section className="container-page flex flex-wrap gap-3 py-10">
      <Link href="/cities/norwich" className="button-dark">Find a repair shop</Link>
      <Link href="/device-care" className="button-outline">Open FixSnap</Link>
    </section>
  </>;
}
