# Norwich One Architecture

## Technical direction

The application uses Next.js 15, the App Router, React, TypeScript, Tailwind CSS, and ESLint. The future production stack is PostgreSQL hosted by Neon, Prisma ORM, Auth.js with Google authentication, and Netlify deployment. Sprint 2 introduces Prisma with local SQLite while keeping the relational model portable to PostgreSQL.

## Application layers

- **Presentation:** responsive public marketplace pages and role-based portals
- **Application:** future use cases for requests, quotes, offers, membership usage, listings, and approvals
- **Domain:** portable business entities and configurable policy
- **Infrastructure:** Prisma/PostgreSQL, authentication providers, file storage, messaging, and external integrations

The UI must not depend directly on database shapes. Server actions or route handlers will later translate application use cases into domain and persistence operations.

Shared visual primitives live in `components/visuals.tsx`; brand-neutral demo imagery lives in `public/demo`, and approved identity assets belong in `public/brand`. Development fixtures, including the intentionally incomplete iTech Norwich placeholder, live in `data/demo.ts` and must not be treated as verified business data.

## Roles

- **Customer:** manages requests, quotes, offers, membership, and account details
- **Merchant user:** works for a merchant and manages leads, quotations, offers, listings, inventory, and profile data according to permissions
- **Administrator:** moderates users and merchants, configures plans and platform policy, resolves disputes, and audits activity

## Proposed domain model

### Identity and locations

- `User`, `CustomerProfile`, `Merchant`, `MerchantUser`
- `City → Merchant → ShopLocation` keeps geography explicit and supports multi-city expansion

### Membership and commercial configuration

- `MembershipPlan`, `CustomerMembership`, `MembershipBenefit`, `BenefitUsage`
- Future merchant-plan and platform-setting entities hold configurable prices, limits, eligibility, and activation dates

### Devices, repairs, and sales

- `Device` represents canonical brand/model variants
- `RepairCategory`, `RepairRequest`, `RepairRequestImage`, `RepairQuote`
- `DeviceSaleRequest`, `DeviceSaleImage`, `PurchaseOffer`
- Requests have lifecycle states; accepted quotations/offers retain immutable commercial snapshots

### Products and compatibility

- `Product`, `ProductCategory`, `MerchantProduct` (inventory/listing)
- `Device ↔ ProductCompatibility ↔ Product` treats compatibility as first-class data
- Inventory stores merchant, location, retail/trade pricing, stock, collection availability, condition/grade, and warranty where relevant

### Trust and operations

- `Offer`, `Review`, `Notification`, `AuditLog`
- Reviews should follow a verified interaction where possible
- Audit logs record actor, action, subject, timestamp, and safe change metadata

## Core rules

- Norwich is seeded market data, never a permanent schema assumption.
- Membership and merchant pricing, benefits, and usage limits are administrator-configured and versioned.
- Rewards remain secondary; point value, earning, redemption, and cross-merchant settlement are undefined.
- Merchant access to customer data is purpose-limited and state-dependent.
- Product compatibility uses normalized relations, not model-name strings embedded in listings.
- Images will later use managed object storage with validation, transformations, retention policy, and signed access where needed.

## Security and privacy direction

Use Auth.js sessions, least-privilege role checks at the server boundary, schema validation for every mutation, rate limiting on public submissions, secure secret management, and structured audit events. Sensitive contact details should only be released when workflow state and consent permit it.

## Sprint 2 server architecture

- `prisma/schema.prisma`: portable relational repair domain and enums
- `lib/auth.ts`: removable development actor boundary
- `lib/domain/repair-rules.ts`: framework-independent transition and ownership guards
- `lib/services/repair-service.ts`: transactional use cases, notifications, and audit writes
- `app/actions.ts`: validated server-action adapters and cache invalidation
- Server components query repair data; client state is limited to the multi-step form

The amber user switcher stores a seeded user ID in an HTTP-only local cookie and is omitted in production mode. It is not production authentication.
