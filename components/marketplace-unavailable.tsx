import Link from "next/link";
import { PageHero } from "@/components/ui";
import { MarketplaceGuide } from "@/components/marketplace-guide";

export function MarketplaceUnavailable({ feature }: { feature: "membership" | "repairs" }) {
  if (feature === "repairs") {
    return <MarketplaceGuide
      eyebrow="Phone repairs"
      title="Find phone repair options in Norwich"
      description="Online quote requests are coming soon. Use the local directory and prepare a FixSnap summary to share with a shop."
      visual="repair"
      heading="What to ask about your repair"
      points={[
        "For a cracked screen, tell the shop whether touch still works and if there are lines or dark patches.",
        "For poor battery life or intermittent charging, share any FixSnap observations and ask what the shop can verify in person.",
        "Ask for the total cost, part type, expected turnaround and warranty before booking.",
      ]}
    />;
  }
  return <>
    <PageHero
      visual="care"
      eyebrow="OneARB Tech Membership"
      title="Membership is coming soon"
      description="Membership sign-ups aren’t open yet. You can still run a device check or browse the local repair directory."
    />
    <section className="container-page flex flex-wrap gap-3 py-10">
      <Link href="/cities/norwich" className="button-dark">Find a repair shop</Link>
      <Link href="/device-care" className="button-outline">Open FixSnap</Link>
    </section>
  </>;
}
