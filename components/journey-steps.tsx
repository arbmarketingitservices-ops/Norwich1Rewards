import type { LucideIcon } from "lucide-react";

type Step = { icon: LucideIcon; title: string; description: string };

export function JourneySteps({ steps }: { steps: readonly Step[] }) {
  return <ol role="list" className="relative grid gap-4 rounded-2xl border border-emerald-100 bg-white p-4 before:absolute before:inset-y-7 before:left-9 before:w-px before:bg-emerald-200 sm:grid-cols-3 sm:gap-0 sm:p-5 sm:before:hidden">
    {steps.map(({ icon: Icon, title, description }, index) => <li key={title} className="relative flex items-center gap-3 sm:block sm:px-4">
      <span className="relative z-10 grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-800"><Icon size={20} aria-hidden="true" /></span>
      {index < steps.length - 1 && <span aria-hidden="true" className="absolute left-14 right-0 top-5 hidden border-t border-dashed border-emerald-200 sm:block" />}
      <div className="sm:mt-3">
        <h3 className="font-black text-ink">{title}</h3>
        <p className="text-sm leading-snug text-slate-600">{description}</p>
      </div>
    </li>)}
  </ol>;
}
