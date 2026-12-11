"use client";

import Link from "next/link";
import { MessageCircle, X } from "lucide-react";
import { useState, type FormEvent } from "react";

const choices = [
  { title: "Check a fault", message: "FixSnap can guide you through checks and give you a summary to share with a repair shop.", href: "/device-care", action: "Open FixSnap" },
  { title: "Find a repair shop", message: "Search the Norwich directory by postcode to find local repair shops.", href: "/cities/norwich", action: "Search shops" },
  { title: "Sell my phone", message: "See how to describe your phone and get offers from participating shops.", href: "/sell", action: "Explore selling" },
  { title: "Find a phone", message: "Browse used and refurbished phones from local businesses.", href: "/devices", action: "Browse phones" },
] as const;

export function HomepageChat() {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<(typeof choices)[number]>();
  const [followUp, setFollowUp] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = new URLSearchParams();
    new FormData(event.currentTarget).forEach((value, key) => body.set(key, String(value)));
    setStatus("sending");
    try {
      const response = await fetch("/__forms.html", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
      setStatus(response.ok ? "sent" : "error");
    } catch {
      setStatus("error");
    }
  }

  return <aside aria-label="OneARB Tech guide" className="max-w-lg">
    <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="homepage-guide" className="button-outline">
      {open ? <X size={18} aria-hidden="true" /> : <MessageCircle size={18} aria-hidden="true" />}
      {open ? "Close guide" : "Chat with the site guide"}
    </button>
    <div id="homepage-guide" hidden={!open} className="mt-3 rounded-2xl border border-emerald-100 bg-white p-4">
      <p className="font-bold text-ink">Hi! What can I help you with?</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {choices.map(option => <button key={option.title} type="button" aria-pressed={choice === option} onClick={() => setChoice(option)} className="rounded-full border border-emerald-200 px-3 py-2 text-sm font-bold text-teal-900 aria-pressed:bg-emerald-100">
          {option.title}
        </button>)}
      </div>
      <div aria-live="polite">
        {choice && <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm">
          <p>{choice.message}</p>
          <Link href={choice.href} className="mt-2 inline-block font-bold text-teal-900 underline">{choice.action}</Link>
        </div>}
      </div>
      {!followUp && <button type="button" className="mt-4 font-bold text-teal-900 underline" onClick={() => setFollowUp(true)}>Ask OneARB Tech to follow up</button>}
      {followUp && (status === "sent" ? <p role="status" className="mt-4 font-bold">Your enquiry was sent.</p> :
        <form onSubmit={submit} className="mt-4 grid gap-2 border-t border-emerald-100 pt-4 text-sm">
          <input type="hidden" name="form-name" value="homepage-enquiry" />
          <input type="hidden" name="topic" value={choice?.title ?? "General enquiry"} />
          <label hidden>Leave this blank <input name="company-website" autoComplete="off" /></label>
          <label className="font-bold">Email for a reply <input className="field mt-1" type="email" name="email" maxLength={254} autoComplete="email" required /></label>
          <label className="font-bold">How can we help? <textarea className="field mt-1 py-2" name="message" rows={3} maxLength={600} required /></label>
          <p className="text-slate-600">OneARB Tech will use these details to respond to your enquiry. Leave out passwords and device identifiers.</p>
          {status === "error" && <p role="alert" className="text-red-800">We couldn’t send your enquiry. Please try again.</p>}
          <button type="submit" disabled={status === "sending"} className="button-dark justify-self-start">{status === "sending" ? "Sending…" : "Send enquiry"}</button>
        </form>)}
    </div>
  </aside>;
}
