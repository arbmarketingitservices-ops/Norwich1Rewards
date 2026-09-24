"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { DEV_USER_COOKIE, actorMerchantId, getCurrentActor } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { acceptRepairQuote, createRepairRequest, saveRepairQuote } from "@/lib/services/repair-service";
import { quoteSchema, repairRequestSchema } from "@/lib/validation";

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
