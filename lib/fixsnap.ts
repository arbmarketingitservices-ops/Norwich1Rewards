import { z } from "zod";

export const diagnosticRequestSchema = z.object({
  device: z.string().trim().min(2).max(100),
  symptoms: z.string().trim().min(10).max(1500),
});

export const diagnosticResultSchema = z.object({
  summary: z.string().min(1).max(2000),
  likelyIssues: z.array(z.string().min(1).max(300)).max(8).default([]),
  recommendedActions: z.array(z.string().min(1).max(300)).max(8).default([]),
  urgency: z.enum(["low", "medium", "high", "unknown"]).default("unknown"),
  disclaimer: z.string().max(500).optional(),
});

export type DiagnosticResult = z.infer<typeof diagnosticResultSchema>;

export async function requestFixSnapDiagnosis(input: z.infer<typeof diagnosticRequestSchema>) {
  const endpoint = process.env.FIXSNAP_API_URL;
  const secret = process.env.FIXSNAP_API_SECRET;
  if (process.env.FIXSNAP_ENABLED !== "true" || !endpoint || !secret) throw new Error("FIXSNAP_NOT_CONFIGURED");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${secret}`, "x-onearbtech-client": "netlify" },
      body: JSON.stringify(input), cache: "no-store", signal: controller.signal,
    });
    if (!response.ok) throw new Error(`FIXSNAP_UPSTREAM_${response.status}`);
    return diagnosticResultSchema.parse(await response.json());
  } finally { clearTimeout(timeout); }
}
