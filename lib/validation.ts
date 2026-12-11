import { z } from "zod";

export const fixSnapEnquirySchema = z.object({
  model: z.string().trim().min(1, "Enter the phone model.").max(120),
  categoryId: z.string().min(1, "Choose a repair category."),
  description: z.string().trim().max(1200),
  summary: z.string().trim().min(10, "The FixSnap report is missing.").max(16000),
  reportId: z.string().trim().max(120),
  merchantId: z.string().min(1, "Choose a repair shop."),
});

const optionalText = z.string().trim().max(500).optional().or(z.literal(""));
export const merchantApplicationSchema = z.object({ shopName:z.string().trim().min(2).max(100), applicantName:z.string().trim().min(2).max(100), workEmail:z.string().trim().email(), phone:optionalText, website:optionalText, address:z.string().trim().min(5).max(200), postcode:z.string().trim().min(3).max(12), services:z.string().trim().min(10).max(1000) });
export const merchantProfileSchema = z.object({ name:z.string().trim().min(2).max(100), description:optionalText, phone:optionalText, email:z.string().trim().email(), website:optionalText });
export const shopLocationSchema = z.object({ label:z.string().trim().min(2).max(80), area:optionalText, address:z.string().trim().min(5).max(200), postcode:z.string().trim().min(3).max(12) });
export const teamMemberSchema = z.object({ name:z.string().trim().min(2).max(100), email:z.string().trim().email(), teamRole:z.enum(["MANAGER","STAFF"]) });
export const repairMessageSchema=z.object({requestId:z.string().min(1),body:z.string().trim().min(1).max(1000)});
export const repairReviewSchema=z.object({requestId:z.string().min(1),rating:z.coerce.number().int().min(1).max(5),comment:z.string().trim().max(1000).optional().or(z.literal("")),isPublic:z.literal("on").optional().transform(value=>value==="on")});
export const saleRequestSchema=z.object({deviceId:z.string().min(1),storage:z.string().trim().min(1).max(30),network:z.string().trim().min(1).max(50),condition:z.enum(["EXCELLENT","GOOD","FAIR","DAMAGED"]),batteryHealth:z.coerce.number().int().min(0).max(100).optional(),notes:z.string().trim().min(10).max(1500)});
export const saleOfferSchema=z.object({requestId:z.string().min(1),amount:z.coerce.number().positive().max(10000),handoverMethod:z.enum(["IN_STORE","COLLECTION"]),paymentTiming:z.string().trim().min(2).max(100),notes:z.string().trim().max(1000).optional().or(z.literal(""))});
export const saleRevisionSchema=z.object({requestId:z.string().min(1),amount:z.coerce.number().positive().max(10000),reason:z.string().trim().min(10).max(1000)});
export const repairRequestSchema = z.object({ deviceId: z.string().min(1, "Choose a device."), categoryId: z.string().min(1, "Choose a repair category."), description: z.string().trim().min(10, "Please add at least 10 characters about the issue.").max(1200), preferredArea: z.string().trim().max(100).optional(), preferredTiming: z.string().trim().max(100).optional() });
export const quoteSchema = z.object({ requestId: z.string().min(1), price: z.coerce.number().positive().max(10000), partQuality: z.enum(["COMPATIBLE","PREMIUM_COMPATIBLE","OEM_GENUINE_QUALITY","GENUINE_ORIGINAL","REPAIR_SERVICE_ONLY","OTHER"]), turnaroundHours: z.coerce.number().int().positive().max(8760), warrantyMonths: z.coerce.number().int().min(0).max(120), notes: z.string().trim().max(1000).optional(), collection: z.literal("on").optional(), collectionFee: z.coerce.number().min(0).max(1000).default(0) });
