# Norwich One

Norwich One is a mobile-first local marketplace connecting customers with independent phone shops and repair businesses. The first market is Norwich, UK, while the product and domain architecture are designed to support more cities later.

This v0.1 foundation makes the core journeys visible and testable with local demo data. It does not connect to production authentication, payments, databases, quotation distribution, bidding, or checkout.

## Technology

- Next.js 15 with the App Router
- React 19 and TypeScript
- Tailwind CSS
- ESLint
- Future-ready for PostgreSQL on Neon, Prisma, Auth.js, Google authentication, and Netlify

## Local setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Development commands

```bash
npm run dev    # Start the local development server
npm run lint   # Run ESLint
npm run build  # Create a production build
npm run start  # Run the production build
```

## Current status

Foundation Sprint v0.1: responsive public pages, front-end repair and phone-sale prototypes, demo catalogues, and role-based dashboard foundations. All data is mock data and all submissions remain in the browser.

## Project documentation

- [Product specification](docs/PRODUCT_SPEC.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Roadmap](docs/ROADMAP.md)
- [Design system](docs/DESIGN_SYSTEM.md)
