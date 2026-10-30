"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { DEV_USER_COOKIE, actorMerchantId, actorMerchantMembership, canManageMerchant, canManageTeam, getCurrentActor } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { acceptRepairQuote, addRepairImages, completeRepair, createRepairRequest, saveRepairQuote, saveRepairReview, sendRepairMessage } from "@/lib/services/repair-service";
import { quoteSchema, repairRequestSchema } from "@/lib/validation";
import { merchantApplicationSchema, merchantProfileSchema, shopLocationSchema, teamMemberSchema } from "@/lib/validation";
import { addMerchantTeamMember, addShopLocation, reviewMerchantApplication, saveMerchantProfile, submitMerchantApplication } from "@/lib/services/merchant-service";
import {repairMessageSchema,repairReviewSchema} from "@/lib/validation";
import {storeRepairImages} from "@/lib/storage/local-repair-images";
import{acceptSaleOffer,completeSale,createSaleRequest,respondSaleRevision,reviseSaleOffer,saveSaleOffer,startSaleInspection}from"@/lib/services/sale-service";
import{saleOfferSchema,saleRequestSchema,saleRevisionSchema}from"@/lib/validation";

export async function switchDevUser(formData: FormData) {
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

export async function saveRepairQuoteAction(formData: FormData) {
  const actor = await getCurrentActor(); const merchantId = actorMerchantId(actor);
  if (actor.role !== "MERCHANT" || !merchantId) throw new Error("Merchant access required.");
  const parsed = quoteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect(`/repairs/${formData.get("requestId")}?error=${encodeURIComponent(parsed.error.issues[0].message)}`);
  await saveRepairQuote({ actorId: actor.id, merchantId, requestId: parsed.data.requestId, pricePence: Math.round(parsed.data.price * 100), partQuality: parsed.data.partQuality, turnaroundHours: parsed.data.turnaroundHours, warrantyMonths: parsed.data.warrantyMonths, notes: parsed.data.notes });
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
