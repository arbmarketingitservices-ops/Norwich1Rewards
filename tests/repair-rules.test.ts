import test from "node:test";
import assert from "node:assert/strict";
import { assertCanAcceptQuote, assertCanCompleteRepair, assertCanCreateQuote, assertCanReviewRepair, assertCustomerOwnsRequest, assertMerchantOwnsQuote, assertMessagingParticipant, assertRequestOpen, DomainError } from "../lib/domain/repair-rules.ts";

function domainCode(fn:()=>void){try{fn();return null}catch(error){assert.ok(error instanceof DomainError);return error.code}}
test("open and quoted requests accept quotations",()=>{assert.doesNotThrow(()=>assertRequestOpen("OPEN"));assert.doesNotThrow(()=>assertRequestOpen("QUOTED"))});
test("closed request cannot be quoted",()=>assert.equal(domainCode(()=>assertRequestOpen("ACCEPTED")),"REQUEST_CLOSED"));
test("duplicate active quote is rejected",()=>assert.equal(domainCode(()=>assertCanCreateQuote("OPEN","SUBMITTED")),"DUPLICATE_QUOTE"));
test("customer ownership is enforced",()=>assert.equal(domainCode(()=>assertCustomerOwnsRequest("customer-a","customer-b")),"UNAUTHORIZED"));
test("merchant quote ownership is enforced",()=>assert.equal(domainCode(()=>assertMerchantOwnsQuote("merchant-a","merchant-b")),"UNAUTHORIZED"));
test("quote must belong to accepted request",()=>assert.equal(domainCode(()=>assertCanAcceptQuote("QUOTED",null,"request-b","request-a")),"INVALID_QUOTE"));
test("second acceptance is rejected",()=>assert.equal(domainCode(()=>assertCanAcceptQuote("QUOTED","quote-existing","request-a","request-a")),"ALREADY_ACCEPTED"));
test("messaging is limited to accepted repair participants",()=>{assert.doesNotThrow(()=>assertMessagingParticipant("ACCEPTED","merchant-1","customer-1","customer-1"));assert.doesNotThrow(()=>assertMessagingParticipant("COMPLETED","merchant-1","customer-1",undefined,"merchant-1"));assert.equal(domainCode(()=>assertMessagingParticipant("OPEN",null,"customer-1","customer-1")),"MESSAGING_UNAVAILABLE");assert.equal(domainCode(()=>assertMessagingParticipant("ACCEPTED","merchant-1","customer-1","customer-2")),"UNAUTHORIZED")});
test("only the accepted merchant completes an accepted repair",()=>{assert.doesNotThrow(()=>assertCanCompleteRepair("ACCEPTED","merchant-1","merchant-1"));assert.equal(domainCode(()=>assertCanCompleteRepair("ACCEPTED","merchant-1","merchant-2")),"UNAUTHORIZED");assert.equal(domainCode(()=>assertCanCompleteRepair("COMPLETED","merchant-1","merchant-1")),"INVALID_STATUS")});
test("reviews require completed accepted work",()=>{assert.doesNotThrow(()=>assertCanReviewRepair("COMPLETED","merchant-1"));assert.equal(domainCode(()=>assertCanReviewRepair("ACCEPTED","merchant-1")),"INVALID_STATUS");assert.equal(domainCode(()=>assertCanReviewRepair("COMPLETED",null)),"INVALID_STATUS")});
