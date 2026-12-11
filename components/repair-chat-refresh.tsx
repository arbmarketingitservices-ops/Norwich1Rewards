"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function RepairChatRefresh() {
  const router = useRouter();
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 10000);
    return () => window.clearInterval(timer);
  }, [router]);
  return null;
}
