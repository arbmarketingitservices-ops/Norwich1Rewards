export const FIXSNAP_DRAFT_KEY = "fixsnap-repair-draft";

export type FixSnapDraft = {
  model: string;
  categorySlug: string;
  description: string;
  reportId: string;
  summary: string;
};

const categorySlugs: Record<string, string> = {
  "screen-replacement": "screen",
  "battery-replacement": "battery",
  "charging-port": "charging",
  "camera-lens-module": "camera",
  "speaker-mic-audio": "speaker-microphone",
  "water-damage-board": "diagnostics",
  "diagnostic-inspection": "diagnostics",
};

export function repairCategorySlug(slug: string) {
  return categorySlugs[slug] || "diagnostics";
}

export function readFixSnapDraft(storage: Storage): FixSnapDraft | null {
  const stored = storage.getItem(FIXSNAP_DRAFT_KEY);
  if (stored) {
    const draft = JSON.parse(stored) as Partial<FixSnapDraft>;
    if (typeof draft.model === "string" && typeof draft.summary === "string" && draft.summary.trim()) {
      return {
        model: draft.model,
        summary: draft.summary,
        categorySlug: typeof draft.categorySlug === "string" ? draft.categorySlug : "",
        description: typeof draft.description === "string" ? draft.description : "",
        reportId: typeof draft.reportId === "string" ? draft.reportId : "",
      };
    }
  }
  const summary = storage.getItem("fixsnap-repair-summary");
  if (!summary) return null;
  const [, model = "", reportId = ""] = summary.split("\n")[0].split(" · ");
  return { model, reportId, summary, categorySlug: "", description: "" };
}
