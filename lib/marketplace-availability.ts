// Account workflows currently rely on seeded development identities and SQLite.
export function hasLocalMarketplaceAccounts() {
  return process.env.NODE_ENV === "development" && Boolean(process.env.DATABASE_URL);
}
