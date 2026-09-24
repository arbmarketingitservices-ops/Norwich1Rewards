import test from "node:test";import assert from "node:assert/strict";import{canManageMerchant,canManageTeam,canWorkWithLeads}from"../lib/domain/merchant-rules.ts";
test("owners can manage profiles and teams",()=>{assert.equal(canManageMerchant("OWNER"),true);assert.equal(canManageTeam("OWNER"),true)});
test("managers can manage the merchant but not its team",()=>{assert.equal(canManageMerchant("MANAGER"),true);assert.equal(canManageTeam("MANAGER"),false)});
test("staff can work leads but cannot change merchant settings",()=>{assert.equal(canWorkWithLeads("STAFF"),true);assert.equal(canManageMerchant("STAFF"),false);assert.equal(canManageTeam("STAFF"),false)});
test("missing membership grants no merchant permissions",()=>{assert.equal(canWorkWithLeads(undefined),false);assert.equal(canManageMerchant(undefined),false);assert.equal(canManageTeam(undefined),false)});
