# Local Testing

## Database setup

```bash
pnpm install
pnpm db:generate
pnpm db:migrate -- --name repair_quotation_engine
pnpm db:seed
```

Reset and reseed all local demo data:

```bash
pnpm db:reset
```

## Checks and application

```bash
pnpm test
pnpm lint
pnpm build
pnpm dev
```

## Exact repair QA scenario

Use the amber development switcher above the header.

1. Switch to **Alex · customer** and create an iPhone repair request.
2. Switch to **iTech Norwich Tester · merchant**, open the lead, and submit a quote.
3. Switch to **Castle Mobile Demo User · merchant** and submit a different quote.
4. Switch to **City Tech Demo User · merchant** and submit a third quote.
5. Switch back to Alex, open the request, and compare all three quotations.
6. Expand **Choose this quotation** and confirm one.
7. Switch to the winner and confirm accepted work appears.
8. Switch to another merchant and confirm the request is not a new lead.
9. Switch to **Norwich One Admin · admin** and inspect the request and quote history.

Fictional merchants are labelled. iTech Norwich is a development-only fixture with no invented real-world details.
