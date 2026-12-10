"use client";

import { useEffect, useState } from "react";

const acknowledgementKey = "onearbtech-cookie-notice-v1";

export function CookieNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      setVisible(localStorage.getItem(acknowledgementKey) !== "dismissed");
    } catch {
      setVisible(true);
    }
  }, []);

  function dismiss() {
    try {
      localStorage.setItem(acknowledgementKey, "dismissed");
    } catch {
      // The notice can still be dismissed for this visit.
    }
    setVisible(false);
  }

  if (!visible) return null;

  return <aside aria-label="Cookies and browser storage" className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-ink shadow-lg">
    <div className="flex-1 basis-56">
      <p className="font-bold">Cookies and browser storage</p>
      <p className="mt-1 text-slate-600">OneARB Tech uses browser storage for site features such as keeping your FixSnap summary available during a repair enquiry and remembering this notice.</p>
    </div>
    <button type="button" className="button-dark" onClick={dismiss}>Got it</button>
  </aside>;
}
