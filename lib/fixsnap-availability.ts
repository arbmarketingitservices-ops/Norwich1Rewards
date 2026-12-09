export function isFixSnapAvailable() {
  return process.env.NODE_ENV === "development" || process.env.FIXSNAP_PUBLIC_TESTING === "true";
}
