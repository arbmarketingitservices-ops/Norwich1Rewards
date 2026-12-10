export const repairCities = [{
  slug: "norwich",
  name: "Norwich",
  description: "Find phone repair shops in Norwich by postcode district. Use FixSnap to describe the issue and compare quotes for screen, battery and charging repairs.",
}] as const;

export function postcodeDistrict(value: string) {
  const compact = value.trim().toUpperCase().replace(/\s/g, "");
  const outward = "[A-Z]{1,2}[0-9][0-9A-Z]?";
  return new RegExp(`^(${outward})(?:[0-9][A-Z]{2})?$`).exec(compact)?.[1] ?? null;
}
