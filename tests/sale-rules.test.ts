import test from "node:test";
import assert from "node:assert/strict";
import { assertCanCancelSale, assertCanDisputeSale, assertCanInspect, assertCanMessageSale, assertCanRespondRevision, assertCanRevise, assertSaleOpen, assertSaleOwner } from "../lib/domain/sale-rules.ts";
const fails = (fn: () => void) => assert.throws(fn);

test("open sale requests accept offers until one is accepted", () => {
  assert.doesNotThrow(() => assertSaleOpen("OPEN"));
  assert.doesNotThrow(() => assertSaleOpen("OFFERED"));
  fails(() => assertSaleOpen("ACCEPTED"));
});

test("sale ownership is enforced", () => {
  assert.doesNotThrow(() => assertSaleOwner("customer-1", "customer-1"));
  fails(() => assertSaleOwner("customer-1", "customer-2"));
});

test("only the accepted merchant can inspect and revise", () => {
  assert.doesNotThrow(() => assertCanInspect("ACCEPTED", "merchant-1", "merchant-1"));
  fails(() => assertCanInspect("ACCEPTED", "merchant-1", "merchant-2"));
  assert.doesNotThrow(() => assertCanRevise("INSPECTION", "merchant-1", "merchant-1"));
});

test("customers can respond only to their own pending revision", () => {
  assert.doesNotThrow(() => assertCanRespondRevision("REVISED", "customer-1", "customer-1"));
  fails(() => assertCanRespondRevision("INSPECTION", "customer-1", "customer-1"));
  fails(() => assertCanRespondRevision("REVISED", "customer-1", "customer-2"));
});

test("sale messaging is limited to accepted participants", () => {
  assert.doesNotThrow(() => assertCanMessageSale("ACCEPTED", "merchant-1", "customer-1", "customer-1"));
  assert.doesNotThrow(() => assertCanMessageSale("INSPECTION", "merchant-1", "customer-1", undefined, "merchant-1"));
  fails(() => assertCanMessageSale("OFFERED", null, "customer-1", "customer-1"));
  fails(() => assertCanMessageSale("ACCEPTED", "merchant-1", "customer-1", undefined, "merchant-2"));
});

test("open requests cancel while accepted work uses disputes", () => {
  assert.doesNotThrow(() => assertCanCancelSale("OPEN", "customer-1", "customer-1"));
  fails(() => assertCanCancelSale("ACCEPTED", "customer-1", "customer-1"));
  assert.doesNotThrow(() => assertCanDisputeSale("INSPECTION", "merchant-1", "customer-1", "customer-1"));
  fails(() => assertCanDisputeSale("COMPLETED", "merchant-1", "customer-1", "customer-1"));
});
