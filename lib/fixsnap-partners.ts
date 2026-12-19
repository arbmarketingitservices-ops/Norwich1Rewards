const partners = {
  "itech-norwich-app": {
    name: "iTech Norwich",
    repairUrl: "https://app.itechnorwich.com/repairs",
  },
} as const;

export function getFixSnapPartner(value: string | string[] | undefined) {
  if (typeof value !== "string" || !Object.prototype.hasOwnProperty.call(partners, value)) return null;
  return partners[value as keyof typeof partners];
}
