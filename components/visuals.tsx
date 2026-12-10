import Image from "next/image";
import type { LucideIcon } from "lucide-react";
import { BatteryCharging, Cable, Camera, Car, CirclePower, HeartPulse, Headphones, PackageSearch, Shield, ShieldCheck, Smartphone, Speaker, Watch, Wrench, Zap } from "lucide-react";
import { brand } from "@/lib/brand";

export type VisualKind = "repair" | "sell" | "device" | "accessory" | "spare" | "care";

const visualAssets: Record<VisualKind, { src: string; alt: string; icon: LucideIcon; position?: string }> = {
  repair: { src: "/demo/spares-collection.jpg", alt: "Smartphone repair components arranged on a technical work surface", icon: Wrench, position: "object-left" },
  sell: { src: "/demo/devices-collection.jpg", alt: "Three modern demo smartphones in a studio setting", icon: Smartphone },
  device: { src: "/demo/devices-collection.jpg", alt: "Modern demo smartphones displayed together", icon: Smartphone },
  accessory: { src: "/demo/accessories-collection.jpg", alt: "Collection of modern phone accessories", icon: Headphones },
  spare: { src: "/demo/spares-collection.jpg", alt: "Display, battery and phone repair components", icon: PackageSearch },
  care: { src: "/demo/accessories-collection.jpg", alt: "Phone-care accessories arranged on a clean surface", icon: ShieldCheck, position: "object-left" },
};

export function BrandLogo({ inverse = false, compact = false }: { inverse?: boolean; compact?: boolean }) {
  return <span className="inline-flex items-center gap-2.5" aria-label={brand.name}>
    <Image src="/brand/onearbtech-green-96.png" alt="" width={40} height={40} className="size-10 shrink-0 rounded-lg" />
    {!compact && <span className={`text-xl font-black tracking-tight ${inverse ? "text-white" : "text-ink"}`}>
      {brand.name === "OneARB Tech" ? <><span className={inverse ? "text-emerald-300" : "text-emerald-700"}>One</span>ARB <span className={inverse ? "text-emerald-300" : "text-emerald-700"}>Tech</span></> : brand.name}
    </span>}
  </span>;
}

export function CategoryVisual({ kind, compact = false }: { kind: VisualKind; compact?: boolean }) {
  const asset = visualAssets[kind]; const Icon = asset.icon;
  return <div className={`relative overflow-hidden bg-slate-100 ${compact ? "h-24" : "aspect-[16/9]"}`}>
    <Image src={asset.src} alt={asset.alt} fill sizes={compact ? "(max-width: 768px) 50vw, 300px" : "(max-width: 768px) 100vw, 380px"} className={`object-cover transition duration-500 group-hover:scale-[1.03] ${asset.position ?? "object-center"}`} />
    <span className="absolute bottom-3 left-3 grid size-10 place-items-center rounded-xl bg-white/95 text-navy shadow-lg"><Icon size={20} aria-hidden="true" /></span>
  </div>;
}

export function DeviceImage({ title, kind = "device", className = "" }: { title: string; kind?: VisualKind; className?: string }) {
  const asset = visualAssets[kind];
  return <div className={`relative overflow-hidden bg-slate-100 ${className}`}><Image src={asset.src} alt={`${title} demo product visual`} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px" className={`object-cover transition duration-500 group-hover:scale-[1.025] ${asset.position ?? "object-center"}`} /></div>;
}

export const selectorIcons = { Apple: Smartphone, Samsung: Smartphone, Google: Smartphone, Other: Cable };
export const repairIcons: Record<string, LucideIcon> = { Screen: Smartphone, Battery: BatteryCharging, Charging: Cable, Camera: HeartPulse, "Speaker / Microphone": Headphones, "Back Glass": Smartphone, Software: HeartPulse, Diagnostics: Wrench, Other: Wrench };

const categoryIcons: Record<string, LucideIcon> = { Apple: Smartphone, Samsung: Smartphone, Google: Smartphone, Cases: Shield, "Screen Protectors": Smartphone, Chargers: Zap, Cables: Cable, "Power Banks": BatteryCharging, Headphones, Car, Smartwatch: Watch, Screens: Smartphone, Batteries: BatteryCharging, "Charging Ports": CirclePower, Cameras: Camera, Speakers: Speaker, "Back Glass": Shield, "Flex Cables": Cable, "Repair Parts": Wrench };

export function CategoryTile({ label, selected = false }: { label: string; selected?: boolean }) {
  const Icon = categoryIcons[label] ?? PackageSearch;
  return <button className={`group flex min-h-24 min-w-32 flex-col items-start justify-between rounded-2xl border p-4 text-left text-sm font-black transition hover:-translate-y-0.5 hover:border-green ${selected ? "border-ink bg-ink text-white" : "border-slate-200 bg-white text-ink"}`}><Icon size={24} className={selected ? "text-green" : "text-navy"} aria-hidden="true"/><span>{label}</span></button>;
}

export function DeviceSelectorCard({ label, selected = false }: { label: string; selected?: boolean }) {
  const Icon = selectorIcons[label as keyof typeof selectorIcons] ?? Smartphone;
  return <span className={`flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border p-3 text-center text-sm font-black transition ${selected ? "border-green bg-mint text-ink" : "border-slate-200 bg-white text-slate-700 group-hover:border-green"}`}><Icon size={26} aria-hidden="true"/><span>{label}</span></span>;
}

export function RepairCategoryIcon({ label }: { label: string }) { const Icon = repairIcons[label] ?? Wrench; return <Icon size={22} aria-hidden="true"/>; }

export function MerchantAvatar({ name, verified = false }: { name: string; verified?: boolean }) {
  const initials = name.split(" ").map(word => word[0]).slice(0, 2).join("");
  return <span className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-ink text-sm font-black text-green" aria-label={`${name} demo merchant`}>{initials}{verified && <span className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-white bg-green" aria-label="Verified demo status" />}</span>;
}
