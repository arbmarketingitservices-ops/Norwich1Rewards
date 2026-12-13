"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { createFixSnapRepairRequestAction } from "@/app/actions";
import { readFixSnapDraft, repairCategorySlug, type FixSnapDraft } from "@/lib/fixsnap-handoff";

type Category = { id: string; name: string; slug: string };
type Shop = { id: string; name: string; isFictional: boolean; locations: { label: string; postcode: string | null }[] };

export function FixSnapRepairEnquiry({ categories, shops }: { categories: Category[]; shops: Shop[] }) {
  const [draft, setDraft] = useState<FixSnapDraft | null | undefined>(undefined);
  const [shop, setShop] = useState("");
  const [error, action, pending] = useActionState(createFixSnapRepairRequestAction, "");

  useEffect(() => {
    try { setDraft(readFixSnapDraft(sessionStorage)); }
    catch { setDraft(null); }
  }, []);

  if (draft === undefined) return <div className="card" role="status">Loading your FixSnap report…</div>;
  if (!draft) return <div className="card">
    <h2 className="text-2xl font-black">Your FixSnap report is missing</h2>
    <p className="mt-2 text-slate-600">Return to your completed report in the same browser tab and choose a repair shop. If the report is no longer open, you can run another check.</p>
    <Link href="/device-care" className="button-dark mt-4">Open FixSnap</Link>
    <Link href="/repairs" className="button-outline mt-4 ml-2">Start a manual enquiry</Link>
  </div>;

  const recommended = categories.find(category => category.slug === repairCategorySlug(draft.categorySlug));
  return <form action={action} className="card grid gap-5">
    <header>
      <p className="text-sm font-bold text-emerald-700">FixSnap report attached</p>
      <h2 className="mt-1 text-2xl font-black">Choose a repair shop</h2>
      <p className="mt-2 text-slate-600">Review the details from your phone check, select one shop, and send your report for a quotation.</p>
    </header>
    {(/DATA PRESERVATION REQUESTED/i.test(draft.description) || /DATA PRESERVATION REQUESTED/i.test(draft.summary)) && <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"><strong>Data preservation requested.</strong> This request asks the selected shop to discuss data-loss risks before resetting or replacing the original motherboard. It does not guarantee recovery.</p>}
    {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-rose-800">{error}</p>}
    <input type="hidden" name="reportId" value={draft.reportId} />
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="font-bold">Phone model<input name="model" className="field mt-1" defaultValue={draft.model} maxLength={120} required /></label>
      <label className="font-bold">Repair category<select name="categoryId" className="field mt-1" defaultValue={recommended?.id ?? ""} required>
        <option value="">Choose a category</option>
        {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
      </select></label>
    </div>
    <label className="font-bold">Issue description<textarea name="description" className="field mt-1 min-h-20 py-2" defaultValue={draft.description} maxLength={1200} /></label>
    <label className="font-bold">Technician report<textarea name="summary" className="field mt-1 min-h-48 py-2 font-normal" defaultValue={draft.summary} maxLength={16000} required /></label>
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-lg font-black">Available repair shops</legend>
      {!shops.length && <p className="text-slate-600">No eligible shops are available right now.</p>}
      {shops.map(option => <label key={option.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 has-[:checked]:border-green has-[:checked]:bg-mint">
        <input type="radio" name="merchantId" value={option.id} checked={shop === option.id} onChange={() => setShop(option.id)} required />
        <span><strong className="block">{option.name}</strong><span className="text-sm text-slate-600">{option.locations.map(location => [location.label, location.postcode].filter(Boolean).join(" · ")).join("; ")}</span>{option.isFictional && <span className="block text-xs text-slate-500">Demo shop</span>}</span>
      </label>)}
    </fieldset>
    <p className="text-sm text-slate-600">Your report will be shared with the selected shop. Check that you have removed passwords and unnecessary personal details.</p>
    <button className="button-primary" disabled={!shop || pending}>{pending ? "Sending report…" : "Send report & request quotation"}</button>
  </form>;
}

export function ClearSubmittedFixSnapDraft({ reportId }: { reportId: string }) {
  useEffect(() => {
    try {
      const draft = readFixSnapDraft(sessionStorage);
      if (draft && draft.reportId === reportId) {
        sessionStorage.removeItem("fixsnap-repair-draft");
        sessionStorage.removeItem("fixsnap-repair-summary");
      }
    } catch {}
  }, [reportId]);
  return null;
}
