# Repair Quotation Flow

## Workflow

1. A customer creates a request using a database-backed device and repair category.
2. The server validates it, creates an `OPEN` request, writes an audit event, and notifies merchants with an eligible status and active location in the request city.
3. Merchants see repair details without unnecessary customer information.
4. Each merchant can create one quote and update it while the request remains `OPEN` or `QUOTED`.
5. The customer compares price, quality, turnaround, warranty, reputation placeholder, and notes.
6. Acceptance runs in a serializable transaction: the chosen quote becomes `ACCEPTED`, competing active quotes become `DECLINED`, and the request becomes `ACCEPTED` with the winning merchant recorded.
7. The closed request leaves other merchants' new-lead view and appears as accepted work for the winner.
8. The customer and accepted merchant team can exchange private repair messages.
9. The accepted merchant marks the work `COMPLETED`; the customer can then leave one verified review.

## Statuses

Requests: `DRAFT`, `OPEN`, `QUOTED`, `ACCEPTED`, `CANCELLED`, `EXPIRED`, `COMPLETED`.

Quotes: `SUBMITTED`, `UPDATED`, `ACCEPTED`, `DECLINED`, `WITHDRAWN`, `EXPIRED`.

## Permissions

- Customers view and accept quotes only for their own requests.
- Merchants see open/quoted local leads and history for requests on which they quoted.
- Merchants create or update only their own quote.
- Closed requests reject new or updated quotations.
- Only the accepted customer and merchant team can read or send repair messages.
- Only the accepted merchant can complete the repair; only its customer can review it.
- Database uniqueness prevents duplicate merchant quotes for one request.
- Admin visibility is read-only in this sprint.

Rules live in `lib/domain/repair-rules.ts` and `lib/services/repair-service.ts`, not solely in UI visibility.

## Production considerations

Replace development cookies with Auth.js sessions; extend city eligibility with service radius and category capability; move SQLite to PostgreSQL/Neon; aggregate verified reputation data; and connect internal notifications to consent-aware delivery. Replace the local image adapter with managed object storage plus malware scanning and signed access.

