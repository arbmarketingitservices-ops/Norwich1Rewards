export default function fixsnapRateLimit() {
  // Continue to the Next.js handler after Netlify applies the rate limit.
}

export const config = {
  path: "/api/fixsnap/diagnose",
  rateLimit: {
    windowLimit: 6,
    windowSize: 60,
    aggregateBy: ["ip", "domain"],
  },
};
