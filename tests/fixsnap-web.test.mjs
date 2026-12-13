import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";

const source=fs.readFileSync(new URL("../public/fixsnap/fixsnap-widget.js",import.meta.url),"utf8");
function widget() {
  let C;
  const elements=new Map();
  const session={};
  const nav=[];
  const fakeShadow={innerHTML:"",getElementById(id){return elements.get(id)||null},querySelector(){return null},querySelectorAll(){return []}};
  class HTMLElement {attachShadow(){this.shadowRoot=fakeShadow;}getAttribute(){return "true";}}
  const context={HTMLElement,customElements:{get(){return null},define(n,c){C=c}},crypto:globalThis.crypto,sessionStorage:{setItem(k,v){session[k]=v}},window:{location:{assign(u){nav.push(u)}}}};
  vm.runInNewContext(source,context);
  const w=new C();w.initTouchGrid=()=>{};
  return {w,elements,session,nav};
}

test("stable phone offers all browser and guided stages",()=>{
 const {w}=widget();w.startChecks();
 assert.equal(w.state.step,"touch");
 for(const stage of ["display","audio","motion","proximity","sensors","flash","buttons","sim","management","glass","connectivity","power","camera_photos"]){w.nextCheck();assert.equal(w.state.step,stage);}
 assert.match(w.shadowRoot.innerHTML,/Open front camera/);
});

for(const state of ["dead","restarting","black_display"])test(state+" bypasses target hardware and has offline handoff",()=>{
 const {w,elements,session,nav}=widget();w.state.powerState=state;w.state.scanMode="second_device";w.state.deviceModel="Test phone";w.state.chargerResponse="Nothing at all";w.state.dataPriority="Yes - preserve data if possible";w.state.symptoms=["Dropped or exposed to liquid"];
 w.goToStep("symptoms");assert.match(w.shadowRoot.innerHTML,/Power and data recovery/);assert.match(w.shadowRoot.innerHTML,/Skip device checks/);
 w.startChecks();assert.equal(w.state.step,"camera_photos");assert.doesNotMatch(w.shadowRoot.innerHTML,/id="test-cam"/);
 w.goToStep("review");assert.match(w.shadowRoot.innerHTML,/Continue without AI/);
 w.offlineReport();assert.equal(w.state.result.offline,true);assert.equal(w.state.result.diagnosis.repair_category_slug,"diagnostic-inspection");assert.match(w.technicianSummary(),/Charger response: Nothing at all/);assert.match(w.technicianSummary(),/preserve data if possible/);assert.match(w.technicianSummary(),/no on-device tests performed/);
 assert.match(w.shadowRoot.innerHTML,/Choose a repair shop and request a quote/);
 let click;elements.set("share-summary",{addEventListener(type,fn){click=fn}});elements.set("technician-summary",{value:w.technicianSummary()});w.bindEvents();click();
 const draft=JSON.parse(session["fixsnap-repair-draft"]);assert.equal(draft.categorySlug,"diagnostic-inspection");assert.match(draft.description,/preserve data/);assert.equal(nav[0],"/repairs?from=fixsnap");
});
test("recorded manual observations are not measured hardware passes",()=>{
 const {w}=widget();w.state.step="management";w.recordExtra("management",true,"ignored");
 assert.equal(w.state.tests.management.status,"customer_confirmed");assert.match(w.state.tests.management.observations[0],/unmanaged status unverified/);
});

test("data recovery goal, categories and backup reach offline report and selected shop handoff",()=>{
 const {w,elements,session}=widget();w.state.deviceModel="Test recovery phone";w.state.powerState="dead";w.state.scanMode="second_device";
 w.state.recoveryGoal="Recover data and upgrade";w.state.recoveryTypes=["Photos and videos","Messages / WhatsApp"];w.state.backupStatus="No backup available";
 w.goToStep("symptoms");assert.match(w.shadowRoot.innerHTML,/What data would you like to recover/);assert.match(w.shadowRoot.innerHTML,/Data preservation requested/);
 w.startChecks();w.goToStep("review");w.offlineReport();assert.match(w.technicianSummary(),/DATA PRESERVATION REQUESTED/);assert.match(w.technicianSummary(),/Messages \/ WhatsApp/);assert.match(w.technicianSummary(),/No backup available/);
 let click;elements.set("share-summary",{addEventListener(type,fn){click=fn}});elements.set("technician-summary",{value:w.technicianSummary()});w.bindEvents();click();
 const draft=JSON.parse(session["fixsnap-repair-draft"]);assert.match(draft.description,/DATA PRESERVATION REQUESTED/);assert.match(draft.summary,/Recover data and upgrade/);
});

test("liquid exposure bypasses on-device checks even when phone is stable",()=>{
 const {w}=widget();w.state.symptoms=["Dropped in water / liquid"];w.goToStep("symptoms");
 assert.match(w.shadowRoot.innerHTML,/Safety first/);w.startChecks();assert.equal(w.state.scanMode,"second_device");assert.equal(w.state.step,"camera_photos");assert.doesNotMatch(w.shadowRoot.innerHTML,/id="test-cam"/);
});
