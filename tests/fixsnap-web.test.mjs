import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
import { getFixSnapPartner } from "../lib/fixsnap-partners.ts";
import { createFixSnapPdf } from "../lib/fixsnap-pdf.ts";

const source=fs.readFileSync(new URL("../public/fixsnap/fixsnap-widget.js",import.meta.url),"utf8");
function widget(attributes = {}, globals = {}) {
  let C;
  const elements=new Map();
  const session={};
  const nav=[];
  const fakeShadow={innerHTML:"",getElementById(id){return elements.get(id)||null},querySelector(){return null},querySelectorAll(){return []}};
  class HTMLElement {attachShadow(){this.shadowRoot=fakeShadow;}getAttribute(name){return attributes[name] ?? (name==="data-local-enquiry" ? "true" : null);}}
  const context={HTMLElement,CustomEvent,customElements:{get(){return null},define(n,c){C=c}},crypto:globalThis.crypto,sessionStorage:{setItem(k,v){session[k]=v}},window:{location:{assign(u){nav.push(u)}}}};
  vm.runInNewContext(source,{...context,...globals});
  const w=new C();w.initTouchGrid=()=>{};
  return {w,elements,session,nav};
}

test("colour check exits shadow-root fullscreen before hiding the test surface",async()=>{
 let exitFullscreen;
 let focused=false;
 const document={body:{style:{overflow:"auto"}},fullscreenElement:null,addEventListener(){},removeEventListener(){},exitFullscreen(){
   return new Promise(resolve=>{exitFullscreen=resolve;});
 }};
 const {w,elements}=widget({}, {document,requestAnimationFrame:fn=>fn()});
 const screen={style:{},isConnected:true,focus(){},requestFullscreen(){
   document.fullscreenElement=w;
   w.shadowRoot.fullscreenElement=this;
   return Promise.resolve();
 }};
 const confirmation={hidden:true,querySelector:()=>({isConnected:true,focus(){focused=true;}})};
 elements.set("colour-preview",screen);
 elements.set("colour-name",{});
 elements.set("colour-start",{});
 elements.set("colour-confirm",confirmation);
 w.runColours();
 for(let i=0;i<5;i++)screen.onclick();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(screen.hidden,false);
 assert.equal(confirmation.hidden,true);
 assert.equal(typeof exitFullscreen,"function");
 document.fullscreenElement=null;
 w.shadowRoot.fullscreenElement=null;
 exitFullscreen();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(screen.hidden,true);
 assert.equal(document.body.style.overflow,"auto");
 assert.equal(confirmation.hidden,false);
 assert.equal(focused,true);
});

test("iTech PWA generates a PDF and returns to its repairs page",()=>{
 const partner=getFixSnapPartner("itech-norwich-app");
 assert.equal(partner.repairUrl,"https://app.itechnorwich.com/repairs");
 assert.equal(getFixSnapPartner("itech-norwich"),null);
 assert.equal(getFixSnapPartner("https://example.com"),null);
 assert.equal(getFixSnapPartner(["itech-norwich","other"]),null);
 const {w,elements,session}=widget({"data-partner-name":partner.name,"data-partner-repair-url":partner.repairUrl,"data-local-enquiry":"false"});
 w.state.deviceModel="Test phone";
 w.startChecks();
 while(w.state.step!=="camera_photos") w.nextCheck();
 w.offlineReport();
 assert.match(w.shadowRoot.innerHTML,/Return to iTech Norwich repairs/);
 assert.ok(w.shadowRoot.innerHTML.includes(`href="${partner.repairUrl}" target="_blank" rel="noopener noreferrer"`));
 assert.match(w.shadowRoot.innerHTML,/1\. Download summary PDF[\s\S]*2\. Return to iTech Norwich repairs/);
 assert.match(w.shadowRoot.innerHTML,/You reported[\s\S]*FixSnap observed[\s\S]*What to do next[\s\S]*Download summary PDF[\s\S]*Check results and supporting evidence/);
 assert.doesNotMatch(w.shadowRoot.innerHTML,/id="share-summary"|Find a local repair shop/);
 let click;
 const status={textContent:""};
 const button={addEventListener(type,fn){click=fn}};
 elements.set("download-summary",button);
 elements.set("technician-summary",{value:w.technicianSummary()});
 elements.set("share-status",status);
 w.dispatchEvent=event=>{
   assert.equal(event.type,"fixsnap-download-pdf");
   assert.match(createFixSnapPdf(event.detail.summary).output(),/^%PDF/);
   event.detail.complete(false);
   return false;
 };
 w.bindEvents();
 click({currentTarget:button});
 assert.equal(status.textContent,"PDF download started. Once saved, open the repair page below.");
 assert.deepEqual(session,{});
});

test("stable phone moves from condition to questions, then hands-on checks",()=>{
 const {w}=widget();
 w.goToStep("symptoms");
 w.state.symptoms=["Charging issue only"];
 assert.match(w.shadowRoot.innerHTML,/Level 1 of 3/);
 w.startChecks();
 assert.equal(w.state.step,"buttons");
 assert.match(w.shadowRoot.innerHTML,/Level 2 of 3 · Question 1 of 4/);
 w.recordExtra("buttons",true,"Do both volume buttons respond? Customer answered yes.");
 assert.equal(w.state.step,"sim");
 assert.match(w.shadowRoot.innerHTML,/Can this phone make calls and use mobile data/);
 w.recordExtra("sim",false,"Can this phone make calls and use mobile data? Customer answered no.");
 assert.equal(w.state.step,"connectivity");
 assert.match(w.shadowRoot.innerHTML,/usual Bluetooth accessory/);
 for(const stage of ["proximity","advanced_intro"]){w.nextCheck();assert.equal(w.state.step,stage);}
 assert.match(w.shadowRoot.innerHTML,/Level 3 of 3/);
 assert.doesNotMatch(w.shadowRoot.innerHTML,/id="skip-advanced"/);
 w.startAdvanced();
 assert.equal(w.state.step,"touch");
 for(const stage of ["display","audio","motion","sensors","flash","power","camera_photos"]){w.nextCheck();assert.equal(w.state.step,stage);assert.match(w.shadowRoot.innerHTML,/<p class="check-purpose">[^<]+<\/p>/);}
 assert.equal(w.state.tests.sim.status,"customer_reported_issue");
 assert.match(w.shadowRoot.innerHTML,/Open front camera/); assert.match(w.shadowRoot.innerHTML,/Glass and exterior photo review/); assert.equal(w.state.tests.management,undefined);
});

for(const state of ["dead","restarting","black_display"])test(state+" bypasses target hardware and has offline handoff",()=>{
 const {w,elements,session,nav}=widget();w.state.powerState=state;w.state.scanMode="second_device";w.state.deviceModel="Test phone";w.state.chargerResponse="Nothing at all";w.state.recoveryGoal="Recover my data";w.state.symptoms=["Dropped or exposed to liquid"];
 w.goToStep("symptoms");assert.match(w.shadowRoot.innerHTML,/Power and charging/);assert.match(w.shadowRoot.innerHTML,/Continue to photos and assessment/);assert.equal((w.shadowRoot.innerHTML.match(/id="recovery-goal"/g)||[]).length,1);assert.doesNotMatch(w.shadowRoot.innerHTML,/Is recovering your data important/);
 w.startChecks();assert.equal(w.state.step,"camera_photos");assert.doesNotMatch(w.shadowRoot.innerHTML,/id="test-cam"/);
 w.goToStep("review");assert.match(w.shadowRoot.innerHTML,/Continue without AI/);
 w.offlineReport();assert.equal(w.state.result.offline,true);assert.equal(w.state.result.diagnosis.repair_category_slug,"diagnostic-inspection");assert.match(w.technicianSummary(),/Charger response: Nothing at all/);assert.match(w.technicianSummary(),/DATA PRESERVATION REQUESTED/);assert.match(w.technicianSummary(),/no on-device tests performed/);
 assert.match(w.shadowRoot.innerHTML,/Choose a repair shop and request a quote/);
 let click;elements.set("share-summary",{addEventListener(type,fn){click=fn}});elements.set("technician-summary",{value:w.technicianSummary()});w.bindEvents();click();
 const draft=JSON.parse(session["fixsnap-repair-draft"]);assert.equal(draft.categorySlug,"diagnostic-inspection");assert.match(draft.description,/DATA PRESERVATION REQUESTED/);assert.equal(nav[0],"/repairs?from=fixsnap");
});
test("recorded manual observations are not measured hardware passes",()=>{
 const {w}=widget();w.state.step="proximity";w.recordExtra("proximity",true,"Customer saw screen go dark and return.");
 assert.equal(w.state.tests.proximity.status,"customer_confirmed");assert.match(w.state.tests.proximity.observations[0],/screen go dark and return/);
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
