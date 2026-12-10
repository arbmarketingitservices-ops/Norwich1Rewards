/* eslint-disable @next/next/no-html-link-for-pages -- plain anchors intentionally reset transient diagnostic state */
"use client";
import Image from "next/image";

import { FormEvent, useState } from "react";
import { AlertTriangle, CheckCircle2, LoaderCircle, Stethoscope } from "lucide-react";
import type { DiagnosticResult } from "@/lib/fixsnap";

export function FixSnapWidget() {
  const [result, setResult] = useState<DiagnosticResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function diagnose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError(""); setResult(null);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/fixsnap/diagnose", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ device: form.get("device"), symptoms: form.get("symptoms") }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Diagnostics are temporarily unavailable.");
      setResult(body);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Diagnostics are temporarily unavailable."); }
    finally { setLoading(false); }
  }
  return <div className="grid gap-8 lg:grid-cols-[.9fr_1.1fr]">
    <form onSubmit={diagnose} className="card p-6 sm:p-8"><div className="flex items-center gap-3"><Image src="/brand/fixsnap-mark.svg" width={44} height={44} alt=""/><div><div className="text-xs font-black uppercase tracking-wider text-green">FixSnap AI</div><h2 className="text-2xl font-black">Describe the problem</h2></div></div><label className="mt-7 block font-bold">Device<input className="field mt-2" name="device" required minLength={2} maxLength={100} placeholder="e.g. iPhone 14"/></label><label className="mt-5 block font-bold">Symptoms<textarea className="field mt-2 min-h-40 py-3" name="symptoms" required minLength={10} maxLength={1500} placeholder="Tell us what happened, what still works, and when the issue started."/></label><p className="mt-3 text-xs leading-5 text-slate-500">Do not include passwords, serial numbers or personal information. This is guidance, not a confirmed repair diagnosis.</p><button disabled={loading} className="button-primary mt-6 w-full disabled:opacity-60">{loading?<><LoaderCircle className="animate-spin" size={18}/> Checking device</>:"Run diagnostic check"}</button></form>
    <div className="rounded-[2rem] bg-ink p-6 text-white sm:p-8" aria-live="polite">{!result&&!error&&<div className="grid min-h-80 place-items-center text-center"><div><Stethoscope className="mx-auto text-green" size={48}/><h2 className="mt-5 text-2xl font-black">Your report will appear here</h2><p className="mt-3 max-w-md text-slate-300">FixSnap securely analyses symptoms through the OneARB Tech server. API credentials never reach your browser.</p></div></div>}{error&&<div className="rounded-2xl border border-amber-400/30 bg-amber-400/10 p-5"><AlertTriangle className="text-amber-300"/><h2 className="mt-4 text-xl font-black">Diagnostic unavailable</h2><p className="mt-2 text-slate-200">{error}</p><a href="/repairs" className="button-primary mt-6">Request repair quotes</a></div>}{result&&<div><div className="flex items-center gap-3"><CheckCircle2 className="text-green"/><span className="font-black uppercase tracking-wider text-green">Diagnostic report · {result.urgency} urgency</span></div><h2 className="mt-5 text-2xl font-black">What FixSnap found</h2><p className="mt-3 leading-7 text-slate-200">{result.summary}</p>{result.likelyIssues.length>0&&<><h3 className="mt-7 font-black">Likely issues</h3><ul className="mt-3 grid gap-2 text-slate-200">{result.likelyIssues.map(item=><li key={item}>• {item}</li>)}</ul></>}{result.recommendedActions.length>0&&<><h3 className="mt-7 font-black">Recommended next steps</h3><ul className="mt-3 grid gap-2 text-slate-200">{result.recommendedActions.map(item=><li key={item}>• {item}</li>)}</ul></>}<p className="mt-7 text-xs leading-5 text-slate-400">{result.disclaimer || "AI guidance can be incomplete. A qualified technician should inspect the device before repair."}</p><a href="/repairs" className="button-primary mt-6">Compare local repair quotes</a></div>}</div>
  </div>;
}
