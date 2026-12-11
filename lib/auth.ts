import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
export {canManageMerchant,canManageTeam,canWorkWithLeads} from "@/lib/domain/merchant-rules";

export const DEV_USER_COOKIE = "norwich-one-dev-user";

export async function getCurrentActor() {
  if (process.env.NODE_ENV !== "development") notFound();
  const cookieStore = await cookies();
  const selectedId = cookieStore.get(DEV_USER_COOKIE)?.value;
  const user = selectedId ? await prisma.user.findUnique({ where: { id: selectedId }, include: { customer: true, merchantUsers: { include: { merchant: true } } } }) : null;
  if (user) return user;
  return prisma.user.findUniqueOrThrow({ where: { email: "alex@demo.norwichone.local" }, include: { customer: true, merchantUsers: { include: { merchant: true } } } });
}

export function actorMerchantId(actor: Awaited<ReturnType<typeof getCurrentActor>>) { return actor.merchantUsers[0]?.merchantId; }
export function actorMerchantMembership(actor: Awaited<ReturnType<typeof getCurrentActor>>) { return actor.merchantUsers[0]; }
