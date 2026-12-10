const publicUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const brand = {
  name: (process.env.NEXT_PUBLIC_BRAND_NAME || "OneARB Tech").replace(/^onearb\s*tech$/i, "OneARB Tech"),
  tagline: process.env.NEXT_PUBLIC_BRAND_TAGLINE || "AI-Powered Device Diagnostics & Repair Network",
  url: publicUrl,
  domain: process.env.NEXT_PUBLIC_PRIMARY_DOMAIN || "onearbtech.com",
  parentLine: process.env.NEXT_PUBLIC_BRAND_PARENT_LINE || "An ARB IT Services innovation",
  colours: {
    navy: "#0B2039",
    emerald: "#10B981",
  },
} as const;
