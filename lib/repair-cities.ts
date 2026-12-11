export const repairCities = [{
  slug: "norwich",
  name: "Norwich",
  description: "Look for phone repairs in Norwich and nearby areas. Search by postcode district and use FixSnap to prepare a summary for a repair shop.",
}] as const;

export function postcodeDistrict(value: string) {
  const compact = value.trim().toUpperCase().replace(/\s/g, "");
  const outward = "[A-Z]{1,2}[0-9][0-9A-Z]?";
  return new RegExp(`^(${outward})(?:[0-9][A-Z]{2})?$`).exec(compact)?.[1] ?? null;
}
