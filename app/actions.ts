"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { DEV_USER_COOKIE, actorMerchantId, actorMerchantMembership, canManageMerchant, canManageTeam, canWorkWithLeads, getCurrentActor } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { acceptRepairQuote, addRepairImages, completeRepair, createRepairRequest, saveRepairQuote, saveRepairReview, sendRepairMessage } from "@/lib/services/repair-service";
import { fixSnapEnquirySchema, quoteSchema, repairRequestSchema } from "@/lib/validation";
import { DomainError } from "@/lib/domain/repair-rules";
import { merchantApplicationSchema, merchantProfileSchema, shopLocationSchema, teamMemberSchema } from "@/lib/validation";
import { addMerchantTeamMember, addShopLocation, reviewMerchantApplication, saveMerchantProfile, submitMerchantApplication } from "@/lib/services/merchant-service";
import {repairMessageSchema,repairReviewSchema} from "@/lib/validation";
import {storeRepairImages} from "@/lib/storage/local-repair-images";
import{acceptSaleOffer,addSaleImages,cancelSale,completeSale,createSaleRequest,disputeSale,resolveSaleDispute,respondSaleRevision,reviseSaleOffer,saveSaleOffer,sendSaleMessage,startSaleInspection}from"@/lib/services/sale-service";
import{saleOfferSchema,saleRequestSchema,saleRevisionSchema}from"@/lib/validation";
import{storeSaleImages}from"@/lib/storage/local-sale-images";
import{cancelReservation,createCatalogItem,reserveCatalogItem,updateCatalogItem,updateReservationStatus}from"@/lib/services/catalog-service";
import{joinCustomerPlan,joinMerchantPlan,recordBenefitUsage,redeemLocalOffer}from"@/lib/services/membership-service";

export async function switchDevUser(formData: FormData) {
  if (process.env.NODE_ENV !== "development") throw new Error("Development account switching is unavailable.");
  const userId = String(formData.get("userId") ?? "");
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return;
  const store = await cookies(); store.set(DEV_USER_COOKIE, user.id, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 12 });
  redirect(user.role === "CUSTOMER" ? "/dashboard/customer" : user.role === "MERCHANT" ? "/dashboard/merchant" : "/dashboard/admin");
}

export async function createRepairRequestAction(formData: FormData) {
  const actor = await getCurrentActor();
  if (actor.role !== "CUSTOMER" || !actor.customer) redirect("/repairs?error=customer-role-required");
  const parsed = repairRequestSchema.safeParse({ deviceId: formData.get("deviceId"), categoryId: formData.get("categoryId"), description: formData.get("description"), preferredArea: formData.get("preferredArea") || undefined, preferredTiming: formData.get("preferredTiming") || undefined });
  if (!parsed.success) redirect(`/repairs?error=${encodeURIComponent(parsed.error.issues[0].message)}`);
  const city = await prisma.city.findFirstOrThrow({ orderBy: { name: "asc" } });
  const request = await createRepairRequest({ actorId: actor.id, customerId: actor.customer.id, cityId: city.id, deviceId: parsed.data.deviceId, repairCategoryId: parsed.data.categoryId, description: parsed.data.description, preferredArea: parsed.data.preferredArea, preferredTiming: parsed.data.preferredTiming });
  revalidatePath("/dashboard/customer"); redirect(`/repairs/${request.id}?created=1`);
}

export async function createFixSnapRepairRequestAction(_previous: string, formData: FormData): Promise<string> {
  const actor = await getCurrentActor();
  if (actor.role !== "CUSTOMER" || !actor.customer) return "Customer access is required.";
  const parsed = fixSnapEnquirySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return parsed.error.issues[0].message;
  const input = parsed.data;
  const city = await prisma.city.findUniqueOrThrow({ where: { slug: "norwich" } });
  const category = await prisma.repairCategory.findFirst({ where: { id: input.categoryId, active: true } });
  if (!category) return "Choose an available repair category.";
  const devices = await prisma.device.findMany({ where: { active: true } });
  const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
  const model = normalize(input.model);
  const matching = devices.filter(device => [device.model, `${device.manufacturer} ${device.model}`].some(value => normalize(value) === model));
  let request;
  try {
    request = await createRepairRequest({
      actorId: actor.id, customerId: actor.customer.id, cityId: city.id,
      deviceId: matching.length === 1 ? matching[0].id : undefined,
      repairCategoryId: category.id, description: input.description || "FixSnap diagnostic report attached.",
      reportedDeviceModel: input.model, diagnosticSummary: input.summary, diagnosticReportId: input.reportId || undefined,
      targetMerchantId: input.merchantId,
    });
  } catch (error) {
    if (error instanceof DomainError) return error.message;
    throw error;
  }
  revalidatePath("/dashboard/customer");
  revalidatePath("/dashboard/merchant");
  redirect(`/repairs/${request.id}?created=1&fixsnap=1`);
}

export async function saveRepairQuoteAction(formData: FormData) {
  const actor = await getCurrentActor(); const merchantId = actorMerchantId(actor);
  if (actor.role !== "MERCHANT" || !merchantId || !canWorkWithLeads(actorMerchantMembership(actor)?.teamRole)) throw new Error("Merchant access required.");
  const parsed = quoteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(`/repairs/${formData.get("requestId")}?error=${encodeURIComponent(parsed.error.issues[0].message)}`);
  await saveRepairQuote({ actorId: actor.id, merchantId, requestId: parsed.data.requestId, pricePence: Math.round(parsed.data.price * 100), partQuality: parsed.data.partQuality, turnaroundHours: parsed.data.turnaroundHours, warrantyMonths: parsed.data.warrantyMonths, notes: parsed.data.notes, collection: parsed.data.collection === "on", collectionFeePence: Math.round(parsed.data.collectionFee * 100) });
  revalidatePath(`/repairs/${parsed.data.requestId}`); revalidatePath("/dashboard/merchant"); redirect(`/repairs/${parsed.data.requestId}?quoted=1`);
}

export async function acceptRepairQuoteAction(formData: FormData) {
  const actor = await getCurrentActor(); const requestId = String(formData.get("requestId")); const quoteId = String(formData.get("quoteId"));
  if (actor.role !== "CUSTOMER" || !actor.customer) throw new Error("Customer access required.");
  await acceptRepairQuote({ actorId: actor.id, customerId: actor.customer.id, requestId, quoteId });
  revalidatePath(`/repairs/${requestId}`); revalidatePath("/dashboard/customer"); revalidatePath("/dashboard/merchant"); redirect(`/repairs/${requestId}?accepted=1`);
}

export async function submitMerchantApplicationAction(formData:FormData){const parsed=merchantApplicationSchema.safeParse(Object.fromEntries(formData));if(!parsed.success)redirect(`/for-shops?error=${encodeURIComponent(parsed.error.issues[0].message)}`);const city=await prisma.city.findFirstOrThrow({orderBy:{name:"asc"}});try{await submitMerchantApplication({cityId:city.id,...parsed.data});}catch(error){redirect(`/for-shops?error=${encodeURIComponent(error instanceof Error?error.message:"Unable to submit application")}`);}revalidatePath("/dashboard/admin");redirect("/for-shops?submitted=1");}

export async function reviewMerchantApplicationAction(formData:FormData){const actor=await getCurrentActor();if(actor.role!=="ADMIN")throw new Error("Administrator access required.");const applicationId=String(formData.get("applicationId")),decision=String(formData.get("decision"));if(decision!=="APPROVED"&&decision!=="REJECTED")throw new Error("Invalid review decision.");await reviewMerchantApplication({applicationId,actorId:actor.id,decision,notes:String(formData.get("notes")||"")});revalidatePath("/dashboard/admin");revalidatePath("/dashboard/merchant");redirect(`/dashboard/admin?reviewed=${decision.toLowerCase()}`);}

export async function saveMerchantProfileAction(formData:FormData){const actor=await getCurrentActor(),membership=actorMerchantMembership(actor);if(!membership||!canManageMerchant(membership.teamRole))throw new Error("Owner or manager access required.");const parsed=merchantProfileSchema.safeParse(Object.fromEntries(formData));if(!parsed.success)redirect(`/dashboard/merchant/settings?error=${encodeURIComponent(parsed.error.issues[0].message)}`);await saveMerchantProfile({merchantId:membership.merchantId,actorId:actor.id,...parsed.data});revalidatePath("/dashboard/merchant");redirect("/dashboard/merchant/settings?saved=profile");}

export async function addShopLocationAction(formData:FormData){const actor=await getCurrentActor(),membership=actorMerchantMembership(actor);if(!membership||!canManageMerchant(membership.teamRole))throw new Error("Owner or manager access required.");const parsed=shopLocationSchema.safeParse(Object.fromEntries(formData));if(!parsed.success)redirect(`/dashboard/merchant/settings?error=${encodeURIComponent(parsed.error.issues[0].message)}`);const merchant=await prisma.merchant.findUniqueOrThrow({where:{id:membership.merchantId}});await addShopLocation({merchantId:membership.merchantId,actorId:actor.id,cityId:merchant.cityId,...parsed.data});redirect("/dashboard/merchant/settings?saved=location");}

export async function addMerchantTeamMemberAction(formData:FormData){const actor=await getCurrentActor(),membership=actorMerchantMembership(actor);if(!membership||!canManageTeam(membership.teamRole))throw new Error("Owner access required.");const parsed=teamMemberSchema.safeParse(Object.fromEntries(formData));if(!parsed.success)redirect(`/dashboard/merchant/settings?error=${encodeURIComponent(parsed.error.issues[0].message)}`);await addMerchantTeamMember({merchantId:membership.merchantId,actorId:actor.id,...parsed.data});redirect("/dashboard/merchant/settings?saved=team");}

export async function uploadRepairImagesAction(formData:FormData){const actor=await getCurrentActor(),requestId=String(formData.get("requestId"));if(actor.role!=="CUSTOMER"||!actor.customer)throw new Error("Customer access required.");try{const paths=await storeRepairImages(formData.getAll("images").filter((x):x is File=>x instanceof File));if(!paths.length)throw new Error("Choose at least one image.");await addRepairImages({actorId:actor.id,customerId:actor.customer.id,requestId,paths});}catch(error){redirect(`/repairs/${requestId}?error=${encodeURIComponent(error instanceof Error?error.message:"Image upload failed")}`);}revalidatePath(`/repairs/${requestId}`);redirect(`/repairs/${requestId}?images=1`);}
export async function sendRepairMessageAction(formData:FormData){const actor=await getCurrentActor(),parsed=repairMessageSchema.safeParse(Object.fromEntries(formData));if(!parsed.success)redirect(`/repairs/${formData.get("requestId")}?error=${encodeURIComponent(parsed.error.issues[0].message)}`);await sendRepairMessage({actorId:actor.id,merchantId:actorMerchantId(actor),customerId:actor.customer?.id,requestId:parsed.data.requestId,body:parsed.data.body});revalidatePath(`/repairs/${parsed.data.requestId}`);redirect(`/repairs/${parsed.data.requestId}?message=1`);}
export async function completeRepairAction(formData:FormData){const actor=await getCurrentActor(),merchantId=actorMerchantId(actor),requestId=String(formData.get("requestId"));if(!merchantId)throw new Error("Merchant access required.");await completeRepair({actorId:actor.id,merchantId,requestId});revalidatePath(`/repairs/${requestId}`);redirect(`/repairs/${requestId}?completed=1`);}
export async function saveRepairReviewAction(formData:FormData){const actor=await getCurrentActor(),parsed=repairReviewSchema.safeParse(Object.fromEntries(formData));if(actor.role!=="CUSTOMER"||!actor.customer)throw new Error("Customer access required.");if(!parsed.success)redirect(`/repairs/${formData.get("requestId")}?error=${encodeURIComponent(parsed.error.issues[0].message)}`);await saveRepairReview({actorId:actor.id,customerId:actor.customer.id,...parsed.data});revalidatePath(`/repairs/${parsed.data.requestId}`);redirect(`/repairs/${parsed.data.requestId}?reviewed=1`);}
export async function createSaleRequestAction(formData:FormData){const actor=await getCurrentActor();if(!actor.customer)throw new Error("Customer access required.");const parsed=saleRequestSchema.safeParse(Object.fromEntries(formData));if(!parsed.success)redirect(`/sell?error=${encodeURIComponent(parsed.error.issues[0].message)}`);const city=await prisma.city.findFirstOrThrow();const request=await createSaleRequest({actorId:actor.id,customerId:actor.customer.id,cityId:city.id,...parsed.data});redirect(`/sell/${request.id}?created=1`)}
export async function saveSaleOfferAction(formData:FormData){const actor=await getCurrentActor(),merchantId=actorMerchantId(actor),parsed=saleOfferSchema.safeParse(Object.fromEntries(formData));if(!merchantId)throw new Error("Merchant access required.");if(!parsed.success)redirect(`/sell/${formData.get("requestId")}?error=${encodeURIComponent(parsed.error.issues[0].message)}`);await saveSaleOffer({actorId:actor.id,merchantId,requestId:parsed.data.requestId,amountPence:Math.round(parsed.data.amount*100),handoverMethod:parsed.data.handoverMethod,paymentTiming:parsed.data.paymentTiming,notes:parsed.data.notes});redirect(`/sell/${parsed.data.requestId}?offered=1`)}
export async function acceptSaleOfferAction(formData:FormData){const actor=await getCurrentActor(),requestId=String(formData.get("requestId"));if(!actor.customer)throw new Error("Customer access required.");await acceptSaleOffer({actorId:actor.id,customerId:actor.customer.id,requestId,offerId:String(formData.get("offerId"))});redirect(`/sell/${requestId}?accepted=1`)}
export async function startSaleInspectionAction(formData:FormData){const actor=await getCurrentActor(),merchantId=actorMerchantId(actor),requestId=String(formData.get("requestId"));if(!merchantId)throw new Error("Merchant access required.");await startSaleInspection({actorId:actor.id,merchantId,requestId});redirect(`/sell/${requestId}?inspection=1`)}
export async function reviseSaleOfferAction(formData:FormData){const actor=await getCurrentActor(),merchantId=actorMerchantId(actor),parsed=saleRevisionSchema.safeParse(Object.fromEntries(formData));if(!merchantId)throw new Error("Merchant access required.");if(!parsed.success)redirect(`/sell/${formData.get("requestId")}?error=${encodeURIComponent(parsed.error.issues[0].message)}`);await reviseSaleOffer({actorId:actor.id,merchantId,requestId:parsed.data.requestId,amountPence:Math.round(parsed.data.amount*100),reason:parsed.data.reason});redirect(`/sell/${parsed.data.requestId}?revised=1`)}
export async function respondSaleRevisionAction(formData:FormData){const actor=await getCurrentActor(),requestId=String(formData.get("requestId"));if(!actor.customer)throw new Error("Customer access required.");await respondSaleRevision({actorId:actor.id,customerId:actor.customer.id,requestId,accept:String(formData.get("decision"))==="accept"});redirect(`/sell/${requestId}?revision=1`)}
export async function completeSaleAction(formData:FormData){const actor=await getCurrentActor(),merchantId=actorMerchantId(actor),requestId=String(formData.get("requestId"));if(!merchantId)throw new Error("Merchant access required.");await completeSale({actorId:actor.id,merchantId,requestId});redirect(`/sell/${requestId}?completed=1`)}
export async function uploadSaleImagesAction(formData:FormData){const actor=await getCurrentActor(),requestId=String(formData.get("requestId"));if(!actor.customer)throw new Error("Customer access required.");try{const paths=await storeSaleImages(formData.getAll("images").filter((x):x is File=>x instanceof File));if(!paths.length)throw new Error("Choose at least one image.");await addSaleImages({actorId:actor.id,customerId:actor.customer.id,requestId,paths});}catch(error){redirect(`/sell/${requestId}?error=${encodeURIComponent(error instanceof Error?error.message:"Image upload failed")}`)}revalidatePath(`/sell/${requestId}`);redirect(`/sell/${requestId}?images=1`)}
export async function sendSaleMessageAction(formData:FormData){const actor=await getCurrentActor(),requestId=String(formData.get("requestId")),body=String(formData.get("body")||"").trim();if(body.length<2||body.length>1000)redirect(`/sell/${requestId}?error=Message must be between 2 and 1000 characters`);await sendSaleMessage({actorId:actor.id,customerId:actor.customer?.id,merchantId:actorMerchantId(actor),requestId,body});revalidatePath(`/sell/${requestId}`);redirect(`/sell/${requestId}?message=1`)}
export async function cancelSaleAction(formData:FormData){const actor=await getCurrentActor(),requestId=String(formData.get("requestId"));if(!actor.customer)throw new Error("Customer access required.");await cancelSale({actorId:actor.id,customerId:actor.customer.id,requestId});revalidatePath(`/sell/${requestId}`);redirect(`/sell/${requestId}?cancelled=1`)}
export async function disputeSaleAction(formData:FormData){const actor=await getCurrentActor(),requestId=String(formData.get("requestId")),reason=String(formData.get("reason")||"").trim();if(reason.length<10)redirect(`/sell/${requestId}?error=Please explain the dispute in at least 10 characters`);await disputeSale({actorId:actor.id,customerId:actor.customer?.id,merchantId:actorMerchantId(actor),requestId,reason});revalidatePath(`/sell/${requestId}`);redirect(`/sell/${requestId}?disputed=1`)}
export async function resolveSaleDisputeAction(formData:FormData){const actor=await getCurrentActor(),requestId=String(formData.get("requestId")),resolution=String(formData.get("resolution"));if(actor.role!=="ADMIN")throw new Error("Administrator access required.");if(resolution!=="INSPECTION"&&resolution!=="CANCELLED")throw new Error("Invalid dispute resolution.");await resolveSaleDispute({actorId:actor.id,requestId,resolution});revalidatePath(`/sell/${requestId}`);redirect(`/sell/${requestId}?resolved=1`)}
export async function reserveCatalogItemAction(formData:FormData){const actor=await getCurrentActor(),itemId=String(formData.get("itemId")),returnTo=String(formData.get("returnTo")||"/devices");if(!actor.customer)redirect(`${returnTo}?error=customer-required`);try{await reserveCatalogItem({actorId:actor.id,customerId:actor.customer.id,itemId});}catch(error){redirect(`${returnTo}?error=${encodeURIComponent(error instanceof Error?error.message:"Unable to reserve item")}`)}revalidatePath(returnTo);revalidatePath("/dashboard/customer");redirect(`${returnTo}?reserved=1`)}
export async function cancelReservationAction(formData:FormData){const actor=await getCurrentActor();if(!actor.customer)throw new Error("Customer access required.");await cancelReservation({actorId:actor.id,customerId:actor.customer.id,reservationId:String(formData.get("reservationId"))});revalidatePath("/dashboard/customer");redirect("/dashboard/customer?reservation=cancelled")}
export async function updateReservationStatusAction(formData:FormData){const actor=await getCurrentActor(),merchantId=actorMerchantId(actor),status=String(formData.get("status"));if(!merchantId)throw new Error("Merchant access required.");if(status!=="READY"&&status!=="COLLECTED")throw new Error("Invalid reservation status.");await updateReservationStatus({actorId:actor.id,merchantId,reservationId:String(formData.get("reservationId")),status});revalidatePath("/dashboard/merchant");revalidatePath("/dashboard/customer");redirect(`/dashboard/merchant?reservation=${status.toLowerCase()}`)}
export async function joinPlanAction(formData:FormData){const actor=await getCurrentActor(),planId=String(formData.get("planId"));if(actor.customer)await joinCustomerPlan({actorId:actor.id,customerId:actor.customer.id,planId});else{const merchantId=actorMerchantId(actor);if(!merchantId)throw new Error("Customer or merchant access required.");await joinMerchantPlan({actorId:actor.id,merchantId,planId})}revalidatePath("/membership");redirect("/membership?joined=1")}
export async function redeemOfferAction(formData:FormData){const actor=await getCurrentActor();if(!actor.customer)redirect("/offers?error=customer-required");try{await redeemLocalOffer({actorId:actor.id,customerId:actor.customer.id,offerId:String(formData.get("offerId"))});}catch(error){redirect(`/offers?error=${encodeURIComponent(error instanceof Error?error.message:"Unable to redeem offer")}`)}revalidatePath("/offers");revalidatePath("/dashboard/customer");redirect("/offers?redeemed=1")}
export async function recordBenefitUsageAction(formData:FormData){const actor=await getCurrentActor(),merchantId=actorMerchantId(actor);if(!merchantId)throw new Error("Merchant access required.");try{await recordBenefitUsage({actorId:actor.id,merchantId,customerEmail:String(formData.get("customerEmail")),benefitId:String(formData.get("benefitId"))});}catch(error){redirect(`/dashboard/merchant?benefitError=${encodeURIComponent(error instanceof Error?error.message:"Unable to verify benefit")}`)}revalidatePath("/dashboard/merchant");redirect("/dashboard/merchant?benefit=verified")}
export async function markNotificationReadAction(formData:FormData){const actor=await getCurrentActor(),id=String(formData.get("notificationId"));await prisma.notification.updateMany({where:{id,userId:actor.id},data:{readAt:new Date()}});revalidatePath("/notifications")}
export async function markAllNotificationsReadAction(){const actor=await getCurrentActor();await prisma.notification.updateMany({where:{userId:actor.id,readAt:null},data:{readAt:new Date()}});revalidatePath("/notifications");redirect("/notifications?read=all")}
export async function createCatalogItemAction(formData:FormData){const actor=await getCurrentActor(),membership=actorMerchantMembership(actor);if(!membership||!canManageMerchant(membership.teamRole))throw new Error("Owner or manager access required.");const type=String(formData.get("type")),title=String(formData.get("title")||"").trim(),category=String(formData.get("category")||"").trim(),description=String(formData.get("description")||"").trim(),stockQuantity=Number(formData.get("stockQuantity"));if(!["DEVICE","ACCESSORY","SPARE_PART"].includes(type)||title.length<3||category.length<2||description.length<10||!Number.isInteger(stockQuantity)||stockQuantity<0)redirect("/dashboard/merchant/catalog?error=Check the listing details");await createCatalogItem({actorId:actor.id,merchantId:membership.merchantId,locationId:String(formData.get("locationId")),type:type as "DEVICE"|"ACCESSORY"|"SPARE_PART",title,category,description,pricePence:formData.get("price")?Math.round(Number(formData.get("price"))*100):undefined,conditionLabel:String(formData.get("conditionLabel")||""),warrantyMonths:formData.get("warrantyMonths")?Number(formData.get("warrantyMonths")):undefined,tradeOnly:formData.get("tradeOnly")==="on",stockQuantity,deviceIds:formData.getAll("deviceIds").map(String)});revalidatePath("/devices");revalidatePath("/accessories");revalidatePath("/spares");redirect("/dashboard/merchant/catalog?created=1")}
export async function updateCatalogItemAction(formData:FormData){const actor=await getCurrentActor(),membership=actorMerchantMembership(actor),status=String(formData.get("status")),stockQuantity=Number(formData.get("stockQuantity"));if(!membership||!canManageMerchant(membership.teamRole))throw new Error("Owner or manager access required.");if(!["ACTIVE","PAUSED","SOLD_OUT"].includes(status)||!Number.isInteger(stockQuantity)||stockQuantity<0)throw new Error("Invalid listing update.");await updateCatalogItem({actorId:actor.id,merchantId:membership.merchantId,itemId:String(formData.get("itemId")),pricePence:formData.get("price")?Math.round(Number(formData.get("price"))*100):undefined,stockQuantity,status:status as "ACTIVE"|"PAUSED"|"SOLD_OUT"});revalidatePath("/dashboard/merchant/catalog");revalidatePath("/devices");revalidatePath("/accessories");revalidatePath("/spares");redirect("/dashboard/merchant/catalog?updated=1")}
