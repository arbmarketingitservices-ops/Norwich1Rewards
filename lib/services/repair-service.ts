import { PartQuality, Prisma, RepairQuoteStatus, RepairRequestStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { assertCanAcceptQuote, assertCanCompleteRepair, assertCanReviewRepair, assertCustomerOwnsRequest, assertMerchantOwnsQuote, assertMessagingParticipant, assertRequestOpen, DomainError } from "@/lib/domain/repair-rules";

export async function createRepairRequest(input: { actorId: string; customerId: string; cityId: string; deviceId?: string; repairCategoryId: string; description: string; preferredArea?: string; preferredTiming?: string; reportedDeviceModel?: string; diagnosticSummary?: string; diagnosticReportId?: string; targetMerchantId?: string }) {
  const reference = `RQ-${Date.now().toString(36).toUpperCase()}`;
  return prisma.$transaction(async tx => {
    const eligibleMerchants = { cityId: input.cityId, status: { in: ["DEVELOPMENT", "DEMO", "APPROVED"] as const }, locations: { some: { cityId: input.cityId, active: true } } };
    const merchantFilter: Prisma.MerchantWhereInput = { ...eligibleMerchants, status: { in: [...eligibleMerchants.status.in] }, ...(input.targetMerchantId ? { id: input.targetMerchantId } : {}) };
    if (input.targetMerchantId && !await tx.merchant.findFirst({ where: merchantFilter, select: { id: true } })) throw new DomainError("The selected shop is no longer available.", "MERCHANT_INELIGIBLE");
    let deviceId = input.deviceId;
    if (!deviceId && input.reportedDeviceModel) {
      const placeholder = await tx.device.upsert({
        where: { slug: "unlisted-repair-device" },
        update: {},
        create: { slug: "unlisted-repair-device", manufacturer: "Other", model: "Unlisted phone", family: "Other", active: false },
      });
      deviceId = placeholder.id;
    }
    if (!deviceId) throw new DomainError("Choose a device.", "INVALID_DEVICE");
    const request = await tx.repairRequest.create({ data: { reference, customerId: input.customerId, cityId: input.cityId, deviceId, repairCategoryId: input.repairCategoryId, description: input.description, preferredArea: input.preferredArea || null, preferredTiming: input.preferredTiming || null, reportedDeviceModel: input.reportedDeviceModel, diagnosticSummary: input.diagnosticSummary, diagnosticReportId: input.diagnosticReportId, targetMerchantId: input.targetMerchantId, status: RepairRequestStatus.OPEN } });
    const merchantUsers = await tx.merchantUser.findMany({ where: { merchant: merchantFilter }, select: { userId: true } });
    if (merchantUsers.length) await tx.notification.createMany({ data: merchantUsers.map(({ userId }) => ({ userId, type: "NEW_REPAIR_REQUEST", title: "New repair request available", entityId: request.id })) });
    await tx.auditLog.create({ data: { actorId: input.actorId, action: "REPAIR_REQUEST_CREATED", entityType: "RepairRequest", entityId: request.id, metadata: JSON.stringify({ reference }) } });
    return request;
  });
}

export async function saveRepairQuote(input: { actorId: string; merchantId: string; requestId: string; pricePence: number; partQuality: PartQuality; turnaroundHours: number; warrantyMonths: number; notes?: string; collection?: boolean; collectionFeePence?: number }) {
  return prisma.$transaction(async tx => {
    const request = await tx.repairRequest.findUnique({ where: { id: input.requestId }, include: { quotes: { where: { merchantId: input.merchantId, partQuality: input.partQuality } }, customer: true } });
    if (!request) throw new DomainError("Repair request not found.", "NOT_FOUND");
    if (request.targetMerchantId && request.targetMerchantId !== input.merchantId) throw new DomainError("This request was sent to another shop.", "MERCHANT_INELIGIBLE");
    const merchant = await tx.merchant.findUnique({ where: { id: input.merchantId }, include: { locations: true } });
    const eligible = !!merchant && merchant.cityId === request.cityId && ["DEVELOPMENT", "DEMO", "APPROVED"].includes(merchant.status) && merchant.locations.some(location => location.cityId === request.cityId && location.active);
    if (!eligible) throw new DomainError("This merchant is not eligible for this local repair lead.", "MERCHANT_INELIGIBLE");
    assertRequestOpen(request.status);
    const existing = request.quotes[0];
    let quote;
    if (existing) {
      assertMerchantOwnsQuote(input.merchantId, existing.merchantId);
      quote = await tx.repairQuote.update({ where: { id: existing.id }, data: { pricePence: input.pricePence, partQuality: input.partQuality, turnaroundHours: input.turnaroundHours, warrantyMonths: input.warrantyMonths, notes: input.notes || null, collection: !!input.collection, collectionFeePence: input.collection ? input.collectionFeePence ?? 0 : 0, status: RepairQuoteStatus.UPDATED } });
    } else {
      quote = await tx.repairQuote.create({ data: { requestId: input.requestId, merchantId: input.merchantId, pricePence: input.pricePence, partQuality: input.partQuality, turnaroundHours: input.turnaroundHours, warrantyMonths: input.warrantyMonths, notes: input.notes || null, collection: !!input.collection, collectionFeePence: input.collection ? input.collectionFeePence ?? 0 : 0 } });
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

export async function addRepairImages(input:{actorId:string;customerId:string;requestId:string;paths:string[]}){const request=await prisma.repairRequest.findUniqueOrThrow({where:{id:input.requestId}});assertCustomerOwnsRequest(input.customerId,request.customerId);if(!["OPEN","QUOTED","ACCEPTED"].includes(request.status))throw new DomainError("Images cannot be added to this request now.","REQUEST_CLOSED");return prisma.$transaction(async tx=>{await tx.repairRequestImage.createMany({data:input.paths.map(localPath=>({requestId:request.id,localPath}))});await tx.auditLog.create({data:{actorId:input.actorId,action:"REPAIR_IMAGES_ADDED",entityType:"RepairRequest",entityId:request.id,metadata:JSON.stringify({count:input.paths.length})}});});}

export async function sendRepairMessage(input:{actorId:string;merchantId?:string;customerId?:string;requestId:string;body:string}){return prisma.$transaction(async tx=>{const request=await tx.repairRequest.findUniqueOrThrow({where:{id:input.requestId},include:{customer:true,acceptedMerchant:{include:{users:true}}}});assertMessagingParticipant(request.status,request.acceptedMerchantId,request.customerId,input.customerId,input.merchantId);const isCustomer=input.customerId===request.customerId;const message=await tx.repairMessage.create({data:{requestId:request.id,senderId:input.actorId,body:input.body}});const recipients=isCustomer?request.acceptedMerchant!.users.map(x=>x.userId):[request.customer.userId];await tx.notification.createMany({data:recipients.filter(id=>id!==input.actorId).map(userId=>({userId,type:"MESSAGE_RECEIVED",title:"New repair message",entityId:request.id}))});return message;});}

export async function completeRepair(input:{actorId:string;merchantId:string;requestId:string}){return prisma.$transaction(async tx=>{const request=await tx.repairRequest.findUniqueOrThrow({where:{id:input.requestId},include:{customer:true}});assertCanCompleteRepair(request.status,request.acceptedMerchantId,input.merchantId);await tx.repairRequest.update({where:{id:request.id},data:{status:"COMPLETED",completedAt:new Date()}});await tx.notification.create({data:{userId:request.customer.userId,type:"REPAIR_COMPLETED",title:"Your repair was marked complete",entityId:request.id}});await tx.auditLog.create({data:{actorId:input.actorId,action:"REPAIR_COMPLETED",entityType:"RepairRequest",entityId:request.id}});});}

export async function saveRepairReview(input:{actorId:string;customerId:string;requestId:string;rating:number;comment?:string;isPublic?:boolean}){return prisma.$transaction(async tx=>{const request=await tx.repairRequest.findUniqueOrThrow({where:{id:input.requestId},include:{acceptedMerchant:{include:{users:true}}}});assertCustomerOwnsRequest(input.customerId,request.customerId);assertCanReviewRepair(request.status,request.acceptedMerchantId);const review=await tx.repairReview.upsert({where:{requestId:request.id},update:{rating:input.rating,comment:input.comment||null,isPublic:!!input.isPublic},create:{requestId:request.id,merchantId:request.acceptedMerchantId!,rating:input.rating,comment:input.comment||null,isPublic:!!input.isPublic}});await tx.notification.createMany({data:request.acceptedMerchant!.users.map(({userId})=>({userId,type:"REVIEW_RECEIVED",title:"New verified repair review",entityId:request.id}))});await tx.auditLog.create({data:{actorId:input.actorId,action:"REPAIR_REVIEW_SAVED",entityType:"RepairReview",entityId:review.id}});return review;});}
