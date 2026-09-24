import test from "node:test";
import assert from "node:assert/strict";
import { assertCanAcceptQuote, assertCanCreateQuote, assertCustomerOwnsRequest, assertMerchantOwnsQuote, assertRequestOpen, DomainError } from "../lib/domain/repair-rules.ts";

function domainCode(fn:()=>void){try{fn();return null}catch(error){assert.ok(error instanceof DomainError);return error.code}}
test("open and quoted requests accept quotations",()=>{assert.doesNotThrow(()=>assertRequestOpen("OPEN"));assert.doesNotThrow(()=>assertRequestOpen("QUOTED"))});
test("closed request cannot be quoted",()=>assert.equal(domainCode(()=>assertRequestOpen("ACCEPTED")),"REQUEST_CLOSED"));
test("duplicate active quote is rejected",()=>assert.equal(domainCode(()=>assertCanCreateQuote("OPEN","SUBMITTED")),"DUPLICATE_QUOTE"));
test("customer ownership is enforced",()=>assert.equal(domainCode(()=>assertCustomerOwnsRequest("customer-a","customer-b")),"UNAUTHORIZED"));
test("merchant quote ownership is enforced",()=>assert.equal(domainCode(()=>assertMerchantOwnsQuote("merchant-a","merchant-b")),"UNAUTHORIZED"));
test("quote must belong to accepted request",()=>assert.equal(domainCode(()=>assertCanAcceptQuote("QUOTED",null,"request-b","request-a")),"INVALID_QUOTE"));
test("second acceptance is rejected",()=>assert.equal(domainCode(()=>assertCanAcceptQuote("QUOTED","quote-existing","request-a","request-a")),"ALREADY_ACCEPTED"));
