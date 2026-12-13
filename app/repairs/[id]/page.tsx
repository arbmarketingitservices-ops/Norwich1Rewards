import { RepairChatRefresh } from "@/components/repair-chat-refresh";
import { ClearSubmittedFixSnapDraft } from "@/components/fixsnap-repair-enquiry";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  acceptRepairQuoteAction,
  completeRepairAction,
  saveRepairQuoteAction,
  saveRepairReviewAction,
  sendRepairMessageAction,
  uploadRepairImagesAction,
} from "@/app/actions";
import { PageHero } from "@/components/ui";
import { MerchantAvatar } from "@/components/visuals";
import { TechnicianVerification } from "@/components/technician-verification";
import { actorMerchantId, actorMerchantMembership, canWorkWithLeads, getCurrentActor } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
const qualityLabels: Record<string, string> = {
  COMPATIBLE: "Compatible",
  PREMIUM_COMPATIBLE: "Premium compatible",
  OEM_GENUINE_QUALITY: "OEM / genuine-quality",
  GENUINE_ORIGINAL: "Genuine / original",
  REPAIR_SERVICE_ONLY: "Repair service only",
  OTHER: "Other",
};
const money = (pence: number) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(pence / 100);

export default async function RepairDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const [{ id }, query, actor] = await Promise.all([params, searchParams, getCurrentActor()]);
  const merchantId = actor.role === "MERCHANT" ? actorMerchantId(actor) : undefined;
  const request = await prisma.repairRequest.findUnique({
    where: { id },
    include: {
      customer: { include: { user: true } },
      device: true,
      repairCategory: true,
      images: true,
      messages: { include: { sender: true }, orderBy: { createdAt: "asc" } },
      review: true,
      quotes: { where: actor.customer ? { request: {customerId: actor.customer.id} } : merchantId ? {merchantId} : {id: "__private__"}, include: { merchant: true }, orderBy: { createdAt: "asc" } },
      acceptedMerchant: true,
      targetMerchant: { select: { name: true } },
    },
  });
  if (!request) notFound();
  const isOwner = actor.customer?.id === request.customerId;
  const ownQuotes = request.quotes.filter(quote => quote.merchantId === merchantId);
  const merchant = merchantId
    ? await prisma.merchant.findUnique({ where: { id: merchantId }, include: { locations: true } })
    : null;
  const qualified =
    !!merchant &&
    merchant.cityId === request.cityId &&
    ["DEVELOPMENT", "DEMO", "APPROVED"].includes(merchant.status) &&
    merchant.locations.some((location) => location.cityId === request.cityId && location.active);
  const merchantMayView =
    actor.role === "MERCHANT" &&
    (!request.targetMerchantId || request.targetMerchantId === merchantId) &&
    ((["OPEN", "QUOTED"].includes(request.status) && qualified) ||
      ownQuotes.length > 0 ||
      request.acceptedMerchantId === merchantId);
  if (actor.role === "CUSTOMER" && !isOwner) notFound();
  if (actor.role === "MERCHANT" && !merchantMayView) notFound();
  const participant = isOwner || (!!merchantId && request.acceptedMerchantId === merchantId);
  const localTechnician = process.env.NODE_ENV === "development" && merchantMayView &&
    canWorkWithLeads(actorMerchantMembership(actor)?.teamRole);

  const notice = query.created
    ? request.targetMerchant ? `Repair request sent to ${request.targetMerchant.name}.` : "Repair request submitted. Qualified local merchants can now respond."
    : query.quoted
      ? "Your quotation has been saved."
      : query.accepted
        ? "Quotation accepted. Messaging is now open."
        : query.images
          ? "Images added to this request."
          : query.message
            ? "Message sent."
            : query.completed
              ? "Repair marked complete."
              : query.reviewed
                ? "Thank you. Your verified review was saved."
                : "";

  return (
    <>
      {isOwner && query.fixsnap && <ClearSubmittedFixSnapDraft reportId={request.diagnosticReportId ?? ""} />}
      <PageHero
        eyebrow={`${request.reference} · ${request.status}`}
        title={request.reportedDeviceModel || `${request.device.manufacturer} ${request.device.model}`}
        description={`${request.repairCategory.name} repair request · Created ${request.createdAt.toLocaleDateString("en-GB")}`}
      />
      <section className="bg-cloud py-12">
        <div className="container-page grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-6">
            {localTechnician && <TechnicianVerification reference={request.reference} device={request.reportedDeviceModel || `${request.device.manufacturer} ${request.device.model}`} />}
            {notice && <div role="status" className="rounded-2xl border border-green/30 bg-mint p-5 font-bold text-navy">{notice}</div>}
            {query.error && <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 font-bold text-rose-800">{query.error}</div>}
            <article className="card">
              <h2 className="text-2xl font-black">Repair details</h2>
              <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                <div><dt className="text-xs font-black uppercase text-slate-500">Problem</dt><dd className="mt-1 font-bold">{request.repairCategory.name}</dd></div>
                {request.targetMerchant && <div><dt className="text-xs font-black uppercase text-slate-500">Selected shop</dt><dd className="mt-1 font-bold">{request.targetMerchant.name}</dd></div>}
                <div><dt className="text-xs font-black uppercase text-slate-500">Area</dt><dd className="mt-1 font-bold">{request.preferredArea || "No preference"}</dd></div>
                <div className="sm:col-span-2"><dt className="text-xs font-black uppercase text-slate-500">Description</dt><dd className="mt-1 whitespace-pre-wrap break-words leading-7 text-slate-700">{request.description}</dd></div>
                <div><dt className="text-xs font-black uppercase text-slate-500">Timing</dt><dd className="mt-1 font-bold">{request.preferredTiming || "Flexible"}</dd></div>
                {actor.role === "ADMIN" && <div><dt className="text-xs font-black uppercase text-slate-500">Customer</dt><dd className="mt-1 font-bold">{request.customer.user.name}</dd></div>}
              </dl>
              {(/DATA PRESERVATION REQUESTED/i.test(request.description ?? "") || /DATA PRESERVATION REQUESTED/i.test(request.diagnosticSummary ?? "")) && <aside className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950"><h3 className="font-black">Data preservation requested</h3><p className="mt-1 text-sm">Discuss recovery and data-loss risks before any reset, erasure, firmware installation or original motherboard replacement. Confirm owner approval separately. Recovery is not guaranteed.</p></aside>}
              {request.diagnosticSummary && <div className="mt-6 rounded-xl bg-cloud p-4">
                <h3 className="font-black">FixSnap technician report</h3>
                {request.diagnosticReportId && <p className="mt-1 break-all text-xs text-slate-500">{request.diagnosticReportId}</p>}
                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{request.diagnosticSummary}</p>
              </div>}
              {request.images.length > 0 && (
                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {request.images.map((image, index) => (
                    <Image key={image.id} src={image.localPath} alt={image.altText || `Repair damage photo ${index + 1}`} width={480} height={360} className="aspect-[4/3] w-full rounded-xl object-cover" />
                  ))}
                </div>
              )}
              {isOwner && ["OPEN", "QUOTED", "ACCEPTED"].includes(request.status) && (
                <form action={uploadRepairImagesAction} className="mt-6 rounded-xl border border-dashed border-slate-300 p-4">
                  <input type="hidden" name="requestId" value={request.id} />
                  <label className="font-bold">Add damage photos <span className="font-normal text-slate-500">(JPEG, PNG or WebP; max 3 × 5 MB)</span><input name="images" type="file" multiple accept="image/jpeg,image/png,image/webp" required className="mt-3 block w-full text-sm" /></label>
                  <button className="button-outline mt-4">Upload images</button>
                </form>
              )}
            </article>

            {isOwner && (
              <section>
                <div className="flex items-end justify-between"><div><h2 className="text-2xl font-black">Compare quotations</h2><p className="mt-1 text-slate-600">Consider quality, speed, warranty, reputation and price together.</p></div><span className="rounded-full bg-white px-3 py-1 text-sm font-bold">{request.quotes.length} received</span></div>
                {request.quotes.length === 0 ? <div className="card mt-5"><h3 className="font-black">No quotes yet</h3><p className="mt-2 text-slate-600">Qualified local shops can respond while your request is open.</p></div> : (
                  <div className="mt-5 grid gap-4">{request.quotes.map((quote) => (
                    <article key={quote.id} className={`card ${quote.status === "ACCEPTED" ? "border-green ring-2 ring-green/20" : ""}`}>
                      <div className="flex flex-wrap items-start justify-between gap-4"><div className="flex items-center gap-3"><MerchantAvatar name={quote.merchant.name} verified /><div><h3 className="font-black">{quote.merchant.name}</h3><p className="text-xs text-slate-500">{quote.merchant.isFictional ? "Fictional demo merchant" : "Locally approved merchant"}</p></div></div><div className="text-2xl font-black">{money(quote.pricePence)}</div></div>
                      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4"><div><span className="text-xs text-slate-500">Quality</span><strong className="block text-sm">{qualityLabels[quote.partQuality]}</strong></div><div><span className="text-xs text-slate-500">Turnaround</span><strong className="block text-sm">{quote.turnaroundHours} hours</strong></div><div><span className="text-xs text-slate-500">Warranty</span><strong className="block text-sm">{quote.warrantyMonths ? `${quote.warrantyMonths} months` : "No warranty"}</strong></div><div><span className="text-xs text-slate-500">Reputation</span><strong className="block text-sm">Verified reviews</strong></div></div>
                      {quote.collection && <p className="mt-3 font-bold text-teal-800">Pickup and drop-off offered · {money(quote.collectionFeePence)} extra · Total {money(quote.pricePence + quote.collectionFeePence)}</p>}
                      {quote.notes && <p className="mt-4 rounded-xl bg-cloud p-4 text-sm leading-6 text-slate-700">{quote.notes}</p>}
                      {isOwner && ["SUBMITTED", "UPDATED"].includes(quote.status) && <details className="mt-5"><summary className="cursor-pointer font-bold text-navy">Choose this quotation</summary><form action={acceptRepairQuoteAction} className="mt-3 rounded-xl border border-green/30 bg-mint p-4"><input type="hidden" name="requestId" value={request.id} /><input type="hidden" name="quoteId" value={quote.id} /><p className="text-sm text-slate-700">Confirm {quote.merchant.name} at {money(quote.pricePence + quote.collectionFeePence)} including any collection fee. Other quotations will close.</p><button className="button-dark mt-4">Confirm acceptance</button></form></details>}
                      <div className="mt-4 text-xs font-black uppercase tracking-wider text-slate-500">{quote.status}</div>
                    </article>
                  ))}</div>
                )}
              </section>
            )}

            {participant && ["ACCEPTED", "COMPLETED"].includes(request.status) && (
              <section className="card">
                <RepairChatRefresh /><h2 className="text-2xl font-black">Repair conversation</h2><p className="mt-1 text-sm text-slate-600">Only the customer and accepted merchant team can see these messages.</p>
                <div className="mt-5 max-h-80 space-y-3 overflow-y-auto">{request.messages.length === 0 ? <p className="rounded-xl bg-cloud p-4 text-sm text-slate-600">No messages yet.</p> : request.messages.map((message) => <div key={message.id} className={`rounded-xl p-4 ${message.senderId === actor.id ? "ml-8 bg-mint" : "mr-8 bg-cloud"}`}><div className="text-xs font-black">{message.sender.name} · {message.createdAt.toLocaleString("en-GB")}</div><p className="mt-1 text-sm leading-6">{message.body}</p></div>)}</div>
                <form action={sendRepairMessageAction} className="mt-5 flex gap-3"><input type="hidden" name="requestId" value={request.id} /><input name="body" required maxLength={1000} className="field" placeholder="Write a repair update…" /><button className="button-primary">Send</button></form>
              </section>
            )}

            {request.status === "COMPLETED" && (isOwner || actor.role === "ADMIN") && (
              <section className="card"><h2 className="text-2xl font-black">Verified repair review</h2>
                {request.review ? <div className="mt-4"><div className="text-xl text-amber-500" aria-label={`${request.review.rating} out of 5 stars`}>{"★".repeat(request.review.rating)}{"☆".repeat(5 - request.review.rating)}</div>{request.review.comment && <p className="mt-3 text-slate-700">{request.review.comment}</p>}</div> : isOwner ? <form action={saveRepairReviewAction} className="mt-5 grid gap-4"><input type="hidden" name="requestId" value={request.id} /><label className="font-bold">Rating<select name="rating" className="field mt-2"><option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Okay</option><option value="2">2 — Poor</option><option value="1">1 — Very poor</option></select></label><label className="font-bold">Comment<textarea name="comment" className="field mt-2 min-h-24 py-3" maxLength={1000} /></label><label className="flex items-start gap-2 text-sm"><input type="checkbox" name="isPublic" /> Publish my star rating and comment in the shop directory. Keep personal details out of your review.</label><button className="button-primary">Save verified review</button></form> : <p className="mt-3 text-slate-600">The customer has not reviewed this repair yet.</p>}
              </section>
            )}
          </div>
          <aside>
            {actor.role === "MERCHANT" && localTechnician && ["OPEN", "QUOTED"].includes(request.status) ? (
              <div className="grid gap-4">{[...ownQuotes, ...(ownQuotes.length < Object.keys(qualityLabels).length ? [undefined] : [])].map(ownQuote => <form action={saveRepairQuoteAction} className="card" key={ownQuote?.id ?? "new"}>
                <input type="hidden" name="requestId" value={request.id} /><h2 className="text-xl font-black">{ownQuote ? "Update your quote" : "Submit a quote"}</h2><p className="mt-2 text-sm text-slate-500">Each part quality has its own quotation. Submitting the same quality updates it.</p>
                <label className="mt-5 block font-bold">Price (£)<input name="price" type="number" min="1" step="0.01" required defaultValue={ownQuote ? ownQuote.pricePence / 100 : ""} className="field mt-2" /></label>
                <label className="mt-4 block font-bold">Part / repair quality<select name="partQuality" defaultValue={ownQuote?.partQuality} className="field mt-2">{Object.entries(qualityLabels).filter(([value])=>ownQuote ? value===ownQuote.partQuality : !ownQuotes.some(quote=>quote.partQuality===value)).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                <div className="mt-4 grid grid-cols-2 gap-3"><label className="font-bold">Hours<input name="turnaroundHours" type="number" min="1" required defaultValue={ownQuote?.turnaroundHours} className="field mt-2" /></label><label className="font-bold">Warranty months<input name="warrantyMonths" type="number" min="0" required defaultValue={ownQuote?.warrantyMonths ?? 0} className="field mt-2" /></label></div>
                <label className="mt-4 flex gap-2 font-bold"><input type="checkbox" name="collection" defaultChecked={ownQuote?.collection} /> Offer pickup and drop-off</label><label className="mt-2 block font-bold">Collection and return fee (£)<input name="collectionFee" type="number" min="0" max="1000" step="0.01" defaultValue={(ownQuote?.collectionFeePence ?? 0)/100} className="field mt-2" /></label><label className="mt-4 block font-bold">Notes<textarea name="notes" defaultValue={ownQuote?.notes ?? ""} className="field mt-2 min-h-24 py-3" /></label><button className="button-primary mt-5 w-full">{ownQuote ? "Update quotation" : "Submit quotation"}</button>
              </form>)}</div>
            ) : (
              <div className="card sticky top-28"><h2 className="font-black">Request status</h2><div className="mt-3 text-2xl font-black text-navy">{request.status}</div>{request.acceptedMerchant && <p className="mt-3 text-sm text-slate-600">Accepted merchant: {request.acceptedMerchant.name}</p>}{request.status === "ACCEPTED" && request.acceptedMerchantId === merchantId && <form action={completeRepairAction} className="mt-5"><input type="hidden" name="requestId" value={request.id} /><button className="button-primary w-full">Mark repair complete</button></form>}<Link href={actor.role === "CUSTOMER" ? "/dashboard/customer" : actor.role === "MERCHANT" ? "/dashboard/merchant" : "/dashboard/admin"} className="button-outline mt-5 w-full">Back to dashboard</Link></div>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}
