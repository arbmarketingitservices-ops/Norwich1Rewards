# Norwich One Roadmap

## v0.1 — Product foundation

- Product, architecture, and roadmap source-of-truth documents
- Responsive public shell and core marketplace pages
- Interactive, local-only repair and Sell My Phone prototypes
- Demo catalogues and role-based dashboard foundations
- Metadata, accessibility, responsive design, linting, and production build

## v0.2 — Accounts and merchant onboarding (implemented locally)

- Prisma/SQLite schema with a production-ready authentication boundary
- Development customer, merchant, and administrator access; Auth.js/Google deferred to deployment
- Persistent merchant application, approval, profiles, locations, and owner/manager/staff permissions
- Administrator configuration foundations and audit events

## Sprint 2 — repair quotation engine (implemented locally)

- SQLite/Prisma schema, migration, and repeatable seed
- Development-only customer, three-merchant, and admin role switching
- Persistent repair request, quote comparison, and transactional acceptance
- Internal notification and audit records
- Database-backed repair dashboards and critical domain-rule tests

## v0.3 — Repair marketplace (implemented locally)

- Persistent repair requests and validated local image uploads behind a replaceable storage boundary
- Qualified merchant lead distribution based on city, status, and active location
- Quote submission, comparison, acceptance, participant-only messaging, completion, and workflow notifications
- Verified reviews linked one-to-one with completed work

## v0.4 — Sell My Phone (implemented locally)

- Persistent device-sale assessments and images
- Merchant purchase offers and customer comparison
- Acceptance, inspection and revised-offer handover states
- Participant messaging, cancellation, administrator-assisted disputes, notifications, and audit trail
- Customer, merchant, and administrator sale dashboards

## v0.5 — Local catalogue (implemented locally)

- Devices, accessories, and spares inventory
- Normalized device compatibility
- Search, filters, location availability, reserve, and collection workflows
- Retail/trade presentation rules

## v0.6 — Membership and offers (implemented locally)

- Configurable customer and merchant plans
- Benefits, eligibility, usage limits, verification, and reporting
- Local offers; rewards remain deliberately limited until settlement rules are agreed

## v0.7 — Local operations (implemented locally)

- Persistent notification centre with read and unread handling
- Workflow-aware links from notifications into repair and sale records
- Administrator marketplace reporting across repairs, sales, reservations, inventory, memberships and offers
- Production services, external delivery channels and deployment remain deferred

## v0.8 — Merchant catalogue management (implemented locally)

- Owner and manager inventory publishing with staff read-only access
- Listing type, category, pricing, stock, condition, warranty and trade presentation
- Normalized compatible-device selection and active shop-location ownership
- Pause, reactivate and sold-out controls with auditable changes

## Later

Payments, live billing, broader city rollout, POS integrations, operational analytics, and richer notifications will follow validated workflows and explicit commercial decisions.
