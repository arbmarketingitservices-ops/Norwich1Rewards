# Norwich One

Norwich One is a mobile-first local marketplace connecting customers with independent phone shops and repair businesses. The first market is Norwich, UK, while the product and domain architecture are designed to support more cities later.

This v0.1 foundation makes the core journeys visible and testable with local demo data. The repair quotation workflow now uses a local Prisma/SQLite database; production authentication, payments, checkout, and deployment are not connected.

## Technology

- Next.js 15 with the App Router
- React 19 and TypeScript
- Tailwind CSS
- ESLint
- Prisma with SQLite for local development
- Future-ready for PostgreSQL on Neon, Auth.js, Google authentication, and Netlify

## Local setup

```bash
pnpm install
pnpm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Development commands

```bash
pnpm run dev    # Start the local development server
pnpm run lint   # Run ESLint
pnpm run test   # Run domain-rule tests
pnpm run build  # Create a production build
pnpm run start  # Run the production build
```

## Current status

Local v0.8 build: all marketplace workflows are persistent through Prisma/SQLite. Merchant owners and managers can publish and maintain compatible local inventory, while notifications and administrator reporting support operations across repairs, device sales, reservations, memberships and offers. Payments and production integrations are not connected.

## Project documentation

- [Product specification](docs/PRODUCT_SPEC.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Roadmap](docs/ROADMAP.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Repair quotation flow](docs/REPAIR_QUOTATION_FLOW.md)
- [Local testing and seeded QA scenario](docs/LOCAL_TESTING.md)

## Local database commands

```bash
pnpm db:generate
pnpm db:migrate -- --name repair_quotation_engine
pnpm db:seed
pnpm db:reset
```
