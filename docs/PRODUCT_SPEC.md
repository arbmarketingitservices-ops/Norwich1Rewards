# Norwich One Product Specification

## Vision

Norwich One is one place for local mobile services. It connects customers with trusted independent phone shops and repair businesses, beginning in Norwich and designed to expand to other cities.

The primary proposition is a local marketplace—not a points programme. Customers should eventually be able to repair, buy, sell, and find accessories or spare parts through participating businesses.

## Audiences

- Customers seeking reliable local mobile services and products
- Independent merchants seeking qualified local demand and practical selling tools
- Platform administrators responsible for trust, configuration, support, and oversight
- Trade and repair users sourcing compatible spare parts

## Agreed feature areas

1. Repair requests and merchant quotations
2. Sell My Phone requests and merchant purchase offers
3. Used and refurbished devices
4. Accessories and device-compatible spare parts
5. Customer memberships with configurable benefits and limits
6. Merchant subscriptions and profiles
7. Local offers, secondary rewards, and reviews
8. Customer, merchant, and administrator portals

## Experience principles

- Mobile-first, trustworthy, simple, and approachable
- Compare service quality, turnaround, warranty, reputation, and price—not price alone
- Reveal only the customer data a merchant needs for a relevant lead or transaction
- Keep commercial rules configurable rather than embedded in product logic
- Make important merchant and administrator actions auditable

## v0.1 scope

This sprint provides polished public pages, interactive front-end prototypes for repair and device-sale requests, demo marketplace listings, and mock dashboards. It intentionally excludes production authentication, databases, payments, live lead distribution, bidding, checkout, uploads, and notifications.

## Sprint 2 — repair quotation engine

The first persistent workflow lets a demo customer create a repair request, eligible local development merchants submit or update one quotation each, the customer compare complete offers, and the customer accept one quotation. Acceptance closes competing quotes atomically. Repair data in customer, merchant, and administrator dashboards comes from the local database; unrelated marketplace areas remain demonstrative.

## v0.2 — local merchant onboarding

Independent shops can submit an application for administrator review. Approval atomically creates the merchant, main location, owner account and audit event. Owners manage team access; owners and managers maintain the public profile and locations; staff retain operational repair access. Production identity and hosting remain deferred until Neon, Auth.js/Google and Netlify are configured together.

## v0.3 — local repair marketplace completion

Repair leads are limited to active merchants with an active location in the request city. Customers can attach validated local damage images. After quote acceptance, only the customer and accepted merchant team can exchange messages. The accepted merchant can mark work complete, after which the customer can leave one verified review. These state changes create internal notifications and auditable records. Local disk image storage is intentionally replaceable at deployment.

## v0.4 — local Sell My Phone marketplace

Customers create persistent device assessments with validated local images and compare purchase offers from eligible merchants. Accepting one offer closes competing offers and opens participant-only messaging, inspection and handover. Merchants may propose a reasoned revised offer after inspection; the customer must explicitly accept or reject it. Open assessments can be cancelled, accepted transactions can be escalated as disputes, and administrators can return disputed sales to inspection or cancel them. Every important state change is auditable and sale activity appears in each role dashboard.

## v0.5 — local catalogue and collection

Used devices, accessories and spare parts are persistent inventory records belonging to a merchant and active shop location. Compatibility is normalized against the shared device catalogue. Customers can search and filter live stock by category and compatible device, then reserve eligible retail items for 48-hour collection. Reservations atomically reduce available stock; cancellation restores it. Merchants move reservations from reserved to ready and collected, with customer notifications and auditable state changes. Trade-only parts are presented separately and cannot be reserved through the retail flow.

## v0.6 — local memberships and offers

Customer and merchant plans are configurable records with explicit pricing, benefits, eligibility and usage limits. Local demo activation does not collect payment. Merchants can verify customer benefit usage, and limits are enforced within each benefit's configured period. Active local offers display terms and plan requirements before redemption; eligible customers receive a unique reference while duplicate, expired, capacity-limited and ineligible redemptions are rejected. Customer dashboards report benefit use and saved offers, while administrators see aggregate local programme activity. Points and settlement remain intentionally excluded.

## v0.7 — local operations

Each development user has a persistent notification centre with unread state, bulk read handling and contextual links back to relevant repair and device-sale workflows. Administrators can inspect local operational counts and status funnels covering repairs, device sales, catalogue stock, reservations, memberships and offer redemption. This reporting is intentionally operational rather than financial; external notification delivery, production monitoring and revenue reporting remain deployment-stage concerns.

## v0.8 — merchant catalogue management

Merchant owners and managers can create local inventory listings attached to an active shop location. Listings capture product type, category, description, price, quantity, quality or condition, warranty, retail or trade presentation and normalized compatible devices. Owners and managers can update price, stock and publication state; staff retain read-only access. Every catalogue change is auditable and customer-facing availability reflects the latest active stock.
