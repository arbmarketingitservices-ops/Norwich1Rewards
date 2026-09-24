import { PartQuality, Prisma, RepairQuoteStatus, RepairRequestStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { assertCanAcceptQuote, assertCustomerOwnsRequest, assertMerchantOwnsQuote, assertRequestOpen, DomainError } from "@/lib/domain/repair-rules";

export async function createRepairRequest(input: { actorId: string; customerId: string; cityId: string; deviceId: string; repairCategoryId: string; description: string; preferredArea?: string; preferredTiming?: string }) {
  const reference = `RQ-${Date.now().toString(36).toUpperCase()}`;
  return prisma.$transaction(async tx => {
    const request = await tx.repairRequest.create({ data: { reference, customerId: input.customerId, cityId: input.cityId, deviceId: input.deviceId, repairCategoryId: input.repairCategoryId, description: input.description, preferredArea: input.preferredArea || null, preferredTiming: input.preferredTiming || null, status: RepairRequestStatus.OPEN } });
    const merchantUsers = await tx.merchantUser.findMany({ where: { merchant: { cityId: input.cityId, status: { in: ["DEVELOPMENT", "DEMO", "APPROVED"] } } }, select: { userId: true } });
    if (merchantUsers.length) await tx.notification.createMany({ data: merchantUsers.map(({ userId }) => ({ userId, type: "NEW_REPAIR_REQUEST", title: "New repair request available", entityId: request.id })) });
    await tx.auditLog.create({ data: { actorId: input.actorId, action: "REPAIR_REQUEST_CREATED", entityType: "RepairRequest", entityId: request.id, metadata: JSON.stringify({ reference }) } });
    return request;
  });
}

export async function saveRepairQuote(input: { actorId: string; merchantId: string; requestId: string; pricePence: number; partQuality: PartQuality; turnaroundHours: number; warrantyMonths: number; notes?: string }) {
  return prisma.$transaction(async tx => {
    const request = await tx.repairRequest.findUnique({ where: { id: input.requestId }, include: { quotes: { where: { merchantId: input.merchantId } }, customer: true } });
    if (!request) throw new DomainError("Repair request not found.", "NOT_FOUND");
    assertRequestOpen(request.status);
    const existing = request.quotes[0];
    let quote;
    if (existing) {
      assertMerchantOwnsQuote(input.merchantId, existing.merchantId);
      quote = await tx.repairQuote.update({ where: { id: existing.id }, data: { pricePence: input.pricePence, partQuality: input.partQuality, turnaroundHours: input.turnaroundHours, warrantyMonths: input.warrantyMonths, notes: input.notes || null, status: RepairQuoteStatus.UPDATED } });
    } else {
      quote = await tx.repairQuote.create({ data: { requestId: input.requestId, merchantId: input.merchantId, pricePence: input.pricePence, partQuality: input.partQuality, turnaroundHours: input.turnaroundHours, warrantyMonths: input.warrantyMonths, notes: input.notes || null } });
    }
    await tx.repairRequest.update({ where: { id: request.id }, data: { status: RepairRequestStatus.QUOTED } });
    const customer = await tx.customerProfile.findUniqueOrThrow({ where: { id: request.customerId } });
    await tx.notification.create({ data: { userId: customer.userId, type: "NEW_REPAIR_QUOTE", title: "New repair quote received", entityId: request.id } });
    await tx.auditLog.create({ data: { actorId: input.actorId, action: existing ? "QUOTE_UPDATED" : "QUOTE_SUBMITTED", entityType: "RepairQuote", entityId: quote.id, metadata: JSON.stringify({ requestId: request.id }) } });
    return quote;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function acceptRepairQuote(input: { actorId: string; customerId: string; requestId: string; quoteId: string }) {
  return prisma.$transaction(async tx => {
    const request = await tx.repairRequest.findUnique({ where: { id: input.requestId } });
    if (!request) throw new DomainError("Repair request not found.", "NOT_FOUND");
    assertCustomerOwnsRequest(input.customerId, request.customerId);
    const quote = await tx.repairQuote.findUnique({ where: { id: input.quoteId }, include: { merchant: { include: { users: true } } } });
    if (!quote) throw new DomainError("Quotation not found.", "NOT_FOUND");
    assertCanAcceptQuote(request.status, request.acceptedQuoteId, quote.requestId, request.id);
    await tx.repairQuote.updateMany({ where: { requestId: request.id, id: { not: quote.id }, status: { in: ["SUBMITTED", "UPDATED"] } }, data: { status: RepairQuoteStatus.DECLINED } });
    await tx.repairQuote.update({ where: { id: quote.id }, data: { status: RepairQuoteStatus.ACCEPTED } });
    await tx.repairRequest.update({ where: { id: request.id }, data: { status: RepairRequestStatus.ACCEPTED, acceptedQuoteId: quote.id, acceptedMerchantId: quote.merchantId } });
    await tx.notification.createMany({ data: [{ userId: input.actorId, type: "REQUEST_ACCEPTED", title: "Repair quotation accepted", entityId: request.id }, ...quote.merchant.users.map(({ userId }) => ({ userId, type: "QUOTE_ACCEPTED" as const, title: "Your quotation was accepted", entityId: request.id }))] });
    await tx.auditLog.create({ data: { actorId: input.actorId, action: "QUOTE_ACCEPTED", entityType: "RepairQuote", entityId: quote.id, metadata: JSON.stringify({ requestId: request.id, merchantId: quote.merchantId }) } });
    return request;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
