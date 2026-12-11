"use client";

import { useEffect } from "react";

export function FixSnapPdfDownload() {
  useEffect(() => {
    async function download(event: Event) {
      const widget = event.target;
      if (!(widget instanceof HTMLElement) || widget.localName !== "fixsnap-diagnostic") return;
      const { summary, complete } = (event as CustomEvent<{ summary: string; complete: (failed: boolean) => void }>).detail;
      event.preventDefault();
      try {
        const { createFixSnapPdf } = await import("@/lib/fixsnap-pdf");
        createFixSnapPdf(summary).save("fixsnap-technician-summary.pdf");
        complete(false);
      } catch {
        complete(true);
      }
    }
    document.addEventListener("fixsnap-download-pdf", download);
    return () => document.removeEventListener("fixsnap-download-pdf", download);
  }, []);
  return null;
}
