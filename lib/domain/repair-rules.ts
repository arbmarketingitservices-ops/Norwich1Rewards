export class DomainError extends Error { code: string; constructor(message: string, code: string) { super(message); this.code = code; } }

const openRequestStatuses = new Set(["OPEN", "QUOTED"]);
const activeQuoteStatuses = new Set(["SUBMITTED", "UPDATED"]);

export function assertRequestOpen(status: string) {
  if (!openRequestStatuses.has(status)) throw new DomainError("This repair request is no longer open for quotations.", "REQUEST_CLOSED");
}
export function assertCustomerOwnsRequest(actorCustomerId: string | undefined, requestCustomerId: string) {
  if (!actorCustomerId || actorCustomerId !== requestCustomerId) throw new DomainError("You do not have permission to manage this repair request.", "UNAUTHORIZED");
}
export function assertMerchantOwnsQuote(actorMerchantId: string | undefined, quoteMerchantId: string) {
  if (!actorMerchantId || actorMerchantId !== quoteMerchantId) throw new DomainError("You can only update your own quotation.", "UNAUTHORIZED");
}
export function assertCanCreateQuote(requestStatus: string, existingStatus?: string) {
  assertRequestOpen(requestStatus);
  if (existingStatus && activeQuoteStatuses.has(existingStatus)) throw new DomainError("Your shop already has an active quotation for this request. Update it instead.", "DUPLICATE_QUOTE");
}
export function assertCanAcceptQuote(requestStatus: string, acceptedQuoteId: string | null, quoteRequestId: string, requestId: string) {
  assertRequestOpen(requestStatus);
  if (acceptedQuoteId) throw new DomainError("A quotation has already been accepted for this request.", "ALREADY_ACCEPTED");
  if (quoteRequestId !== requestId) throw new DomainError("That quotation does not belong to this repair request.", "INVALID_QUOTE");
}
