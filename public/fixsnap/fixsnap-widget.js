/* FixSnap AI browser diagnostic widget.
 * Browser tests are observations, not definitive hardware certification.
 */
(() => {
  "use strict";

  const MAX_IMAGES = 3;
  const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
  const MAX_IMAGE_DIMENSION = 1600;
  const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);

  const POWER_STATES = {
    stable: "Powers on and stays on", restarting: "Turns on briefly / restarts or stuck on logo",
    dead: "Completely unresponsive / won't turn on", black_display: "Screen black but phone rings or vibrates"
  };
  const BOOT_SYMPTOMS = {
    restarting: ["Restarts repeatedly", "Stuck on brand logo", "Shuts off unless connected to charger", "Gets unusually hot", "Software updated just before failure", "Dropped or exposed to liquid"],
    dead: ["No light, sound or vibration", "Charging icon flashes then disappears", "No response to power button", "Screen remains black", "Gets unusually hot", "Dropped or exposed to liquid"],
    black_display: ["Rings or vibrates with black screen", "Screen went black after drop", "Faint or intermittent image", "Touch response uncertain", "Gets unusually hot", "Dropped or exposed to liquid"]
  };
  const QUICK_QUESTIONS = {
    buttons: ["Do both volume buttons respond?", "Think about the last time you adjusted the volume."],
    sim: ["Can this phone make calls and use mobile data?", "Choose No if either has a problem. Use what you already know."],
    connectivity: ["Can this phone connect to your usual Bluetooth accessory?", "Choose Not sure if you have not tried an accessory."],
    proximity: ["Does the screen go dark near your ear during a call?", "With speakerphone and headphones off, the screen normally lights up again when you move the phone away."]
  };
  const QUESTION_STEPS = Object.keys(QUICK_QUESTIONS);
  const ADVANCED_STEPS = ["touch", "display", "audio", "motion", "sensors", "flash", "power", "camera_photos"];
  const CHECK_PURPOSES = {
    touch: "This checks whether the screen registers touch along its edges and diagonals.",
    display: "Solid colours make lines, flicker and uneven patches easier to spot.",
    audio: "A test tone and a short microphone sample help identify sound problems.",
    motion: "This checks whether your phone reports movement when you tilt it.",
    sensors: "Moving and changing the light lets FixSnap check which readings your browser receives.",
    flash: "This checks whether the rear light turns on.",
    power: "This checks whether your phone notices when a charger is connected.",
    camera_photos: "Camera previews help spot image problems. Close-ups show visible exterior damage.",
    buttons: "Your answer helps flag a volume button that may need checking.",
    sim: "Your answer helps the shop understand whether calls or mobile data need checking.",
    connectivity: "Your answer tells the shop whether to investigate Bluetooth connections.",
    proximity: "Your answer helps flag a screen that stays on against your face during calls."
  };
  const EXTRA_CHECKS = {
    sensors: ["Movement and light", "Slowly tilt your phone left and right, then move it towards a brighter area. FixSnap checks for readings for five seconds."],
    flash: ["Camera flash / torch", "Tap below to turn on the torch, then tell us whether it lit up."]
  };
  const CHECK_LABELS = { touch:"Touchscreen", display:"Display", speaker:"Speaker", microphone:"Microphone", motion:"Motion", sensors:"Additional sensors", proximity:"Proximity", camera:"Camera", flash:"Flash", buttons:"Buttons / vibration", sim:"SIM / network", connectivity:"Connectivity", charging:"Wired charging", battery:"Battery" };
  const RECOVERY_GOALS = ["Recover my data","Repair my phone","Recover data and repair","Recover data and upgrade"];
  const RECOVERY_TYPES = ["Photos and videos","Contacts","Messages / WhatsApp","Documents","Work-related data","Everything possible"];
  const BACKUP_OPTIONS = ["Google account / Google Photos","iCloud","Samsung / manufacturer backup","Computer backup","Not sure","No backup available"];
  const recoveryRequested = s => s.recoveryGoal.startsWith("Recover");
  const safetyHold = s => s.symptoms.some(x=>/liquid|water|unusually hot|overheating/i.test(x));
  const newTests = () => Object.fromEntries(Object.keys(CHECK_LABELS).map(key => [key, {status:"not_tested", observations:[]}]));
  class FixSnapDiagnostic extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this.state = {
        step: "intro",
        deviceModel: "",
        scanMode: "on_device",
        tests: newTests(),
        powerState: "stable", chargerResponse: "", recoveryGoal: "", recoveryTypes: [], backupStatus: "",
        power: {},
        symptoms: [],
        issueDescription: "",
        remainingChecks: [],
        imagesBase64: [],
        result: null,
        busy: false
      };
      this._cleanup = [];
      this._touchCells = new Set();
      this._touchComplete = false;
      this._disposed = false;
    }

    connectedCallback() {
      this.apiUrl = this.getAttribute("api-url") || "/api/fixsnap/diagnose";
      if(new URLSearchParams(window.location.search).get("intent")==="recovery")this.state.recoveryGoal="Recover my data";
      this.render();
    }

    disconnectedCallback() {
      this._disposed = true;
      this.cleanup();
    }

    cleanup() {
      for (const fn of this._cleanup.splice(0)) {
        try { fn(); } catch {}
      }
    }

    goToStep(step) {
      this.cleanup();
      this.state.step = step;
      this.render();
      if (step === "touch") this.initTouchGrid();
      if (step === "sensors") void this.trySensors();
      const heading = this.shadowRoot.querySelector("h2");
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    }

    render() {
      const s = this.state;
      const partnerName = this.getAttribute("data-partner-name");
      const partnerRepairUrl = this.getAttribute("data-partner-repair-url");
      const partnerReturn = partnerName && partnerRepairUrl
        ? `<a class="btn advance report-link" href="${escapeHTML(partnerRepairUrl)}" target="_blank" rel="noopener noreferrer">${s.result?.sample ? "" : "2. "}Return to ${escapeHTML(partnerName)} repairs <span aria-hidden="true">↗</span></a>`
        : "";
      const result = s.result?.diagnosis;
      const questionNumber = QUESTION_STEPS.indexOf(s.step) + 1;
      const advancedNumber = ADVANCED_STEPS.indexOf(s.step) + 1;
      const level = ["intro", "symptoms"].includes(s.step) ? 1 : questionNumber ? 2 : 3;
      const levelNames = ["Phone condition", "Quick questions", "Hands-on checks & report"];
      const purpose = CHECK_PURPOSES[s.step];
      const journey = `<ol class="level-track" aria-label="Diagnostic levels">${levelNames.map((name,index) =>
        `<li ${index + 1 === level ? 'aria-current="step"' : index + 1 < level ? 'class="level-complete"' : ""}>${index + 1 < level ? '<span aria-hidden="true">✓ </span>' : ""}${name}</li>`).join("")}</ol>
        <p class="level-progress">Level ${level} of 3${questionNumber ? ` · Question ${questionNumber} of ${QUESTION_STEPS.length}` : advancedNumber && s.scanMode === "on_device" ? ` · Check ${advancedNumber} of ${ADVANCED_STEPS.length}` : ""}</p>`;
      const symptoms = BOOT_SYMPTOMS[s.powerState] || [
        "Cracked glass / display lines", "Battery drains very fast",
        "Charging cable feels loose", "Won't charge at all",
        "Dropped in water / liquid", "Muffled speaker / mic",
        "Overheating on charge", "Camera blurry / won't focus",
        "Touch misses taps", "Motion or rotation issue"
      ];

      let body = "";
      if (s.step === "intro") {
        body = `
          <div class="widget-brand"><img src="/brand/fixsnap-ai-emblem.png" width="36" height="36" alt=""><span>FixSnap AI Diagnostics</span></div>
          <h2>Check your phone's condition</h2>
          <p>Run the tests available in this browser, describe the issue and optionally add photos. Results are preliminary and may need technician inspection.</p>
          <label>Device make and model
            <input type="text" id="model-input" maxlength="120" placeholder="e.g. iPhone 14 Pro, Samsung Galaxy S23" value="${escapeHTML(s.deviceModel)}">
          </label>
          <fieldset class="power-gate"><legend>What is the affected phone doing?</legend>${Object.entries(POWER_STATES).map(([value,label])=>`<label class="power-option"><input type="radio" name="power-state" value="${value}" ${s.powerState===value?"checked":""}> ${escapeHTML(label)}</label>`).join("")}</fieldset><p id="power-intro-note">${s.powerState==="stable"?"Choose this phone or another device.":"Use a working device for photos and repair guidance. Hardware tests on the affected phone will be skipped."}</p><button class="btn" id="start-on-device" ${s.powerState!=="stable"?"hidden":""}>Test this phone <span aria-hidden="true">→</span></button>
          <button class="btn secondary" id="start-second-device">${s.powerState==="stable"?"Use another device (photos and symptoms)":"Continue with power / boot triage"} <span aria-hidden="true">→</span></button>`;
      } else if (s.step === "touch") {
        body = `<canvas id="touch-canvas" aria-label="Trace the screen border and both diagonals"></canvas>
          <div class="touch-instructions"><h2>Trace the border & X</h2>
          <p>${purpose} Swipe around the edges and then across both diagonals.</p>
          <p><strong id="touch-pct">0%</strong> of targets</p>
          <button class="btn advance" id="skip-touch">Finish check <span aria-hidden="true">→</span></button></div>`;
      } else if (s.step === "display") {
        body = `<h2>Display colour check</h2><p>Inspect each colour for lines, flicker or unusual patches. The result is your visual observation.</p><button class="btn" id="colour-start">Start full-screen colours</button><button class="colour-screen" id="colour-preview" hidden aria-label="Show next screen colour"><span id="colour-name"></span></button><div id="colour-confirm" hidden><button class="btn advance" id="display-ok">No problem noticed <span aria-hidden="true">→</span></button><button class="btn advance issue" id="display-bad">I noticed a display issue <span aria-hidden="true">→</span></button></div><button class="btn advance skip" id="skip-display">Skip display check <span aria-hidden="true">→</span></button>`;
      } else if (QUICK_QUESTIONS[s.step]) {
        const [question, hint] = QUICK_QUESTIONS[s.step];
        body = `<h2>${question}</h2><p>${hint}</p>
          <button class="btn advance" data-quick-answer="yes">Yes <span aria-hidden="true">→</span></button>
          <button class="btn advance issue" data-quick-answer="no">No <span aria-hidden="true">→</span></button>
          <button class="btn advance skip" data-quick-answer="unknown">Not sure <span aria-hidden="true">→</span></button>`;
      } else if (s.step === "advanced_intro") {
        body = `<h2>Ready for the hands-on checks?</h2>
          <p>Try the screen, sound, movement, charging and cameras. You can skip any check and still get an assessment.</p>
          <button class="btn advance" id="start-advanced">Start hands-on checks <span aria-hidden="true">→</span></button>`;
      } else if (EXTRA_CHECKS[s.step]) {
        const [name, instruction] = EXTRA_CHECKS[s.step];
        body = `<h2>${name}</h2><p>${instruction}</p>${s.step==="flash"
          ? '<button class="btn" id="try-torch">Try browser torch</button><p id="torch-status" role="status"></p><button class="btn advance" id="extra-ok">Torch lit up →</button><button class="btn advance issue" id="extra-bad">Torch did not light →</button>'
          : '<p id="sensor-status" role="status"></p><button class="btn secondary" id="try-sensors">Try again</button>'}
          <button class="btn advance skip" id="extra-skip">${s.step==="sensors"?"Continue":"Skip this check"} <span aria-hidden="true">→</span></button>`;
      } else if (s.step === "audio") {
        body = `<h2>Speaker and microphone check</h2>
          <p>Turn up media volume and disconnect headphones or Bluetooth audio to test the phone speaker. The tone needs no permission. The microphone may ask for access the first time.</p>
          <audio id="speaker-tone" src="/fixsnap/speaker-tone.wav" preload="auto"></audio>
          <button class="btn" id="play-tone">Play speaker test tone</button>
          <div class="choice-row">
            <button class="btn advance" id="speaker-ok" aria-pressed="${s.tests.speaker.status === "customer_confirmed"}">I heard it clearly</button>
            <button class="btn advance issue" id="speaker-bad" aria-pressed="${s.tests.speaker.status === "customer_reported_issue"}">No / distorted sound</button>
          </div>
          <p id="speaker-status" role="status"></p>
          <button class="btn" id="mic-test">Test microphone</button>
          <button class="btn secondary" id="loopback-test">Test speaker sound through microphone</button>
          <p id="audio-status" aria-live="polite"></p>
          <button class="btn advance" id="skip-audio">Continue <span aria-hidden="true">→</span></button>`;
      } else if (s.step === "motion") {
        body = `<h2>Motion sensor availability</h2>
          <p>Allow access if prompted, then gently move the phone. This only checks whether motion readings are available; it cannot identify impact damage or certify sensor accuracy.</p>
          <button class="btn" id="run-motion">Start motion check</button>
          <p id="motion-status" aria-live="polite"></p>
          <button class="btn advance" id="skip-motion">Continue <span aria-hidden="true">→</span></button>`;
      } else if (s.step === "power") {
        body = `<h2>Charging and battery check</h2>
          <p>Skip the cable check if the phone is unusually hot, swollen, wet, or visibly damaged around the port.</p>
          <p>Start unplugged and tap <strong>Record baseline</strong>. Then connect a known-good wired charger, wait for the charging indicator, and tap <strong>Record connected state</strong>. Keep wireless charging off for this check.</p>
          <button class="btn" id="power-before">Record baseline</button>
          <button class="btn secondary" id="power-after" disabled>Record connected state</button>
          <p id="power-status" role="status">Waiting for baseline.</p>
          <label>What did the phone show when you connected the cable?
            <select id="charge-indicator">
              <option value="">Not checked</option>
              <option value="Charging indicator appeared">Charging indicator appeared</option>
              <option value="Charging indicator did not appear">Charging indicator did not appear</option>
              <option value="Charging indicator repeatedly appeared and disappeared">Indicator appeared and disappeared</option>
            </select>
          </label>
          <label>Battery health or maximum capacity shown in phone settings (optional)
            <input id="battery-health" type="number" inputmode="numeric" min="0" max="100" step="1" placeholder="Percentage, if available">
          </label>
          <p>A brief charge reading cannot establish battery health, charge speed or whether the port is faulty. The percentage above is reported by you from phone settings.</p>
          <button class="btn advance" id="power-done">Continue <span aria-hidden="true">→</span></button>`;
      } else if (s.step === "camera_photos") {
        body = `<h2>${s.scanMode==="on_device"?"Camera access and damage photos":"Photos of the affected phone"}</h2>${s.powerState!=="stable"?"<p>Optional: from a working device take pictures of the affected screen, housing and charging port. Do not open the phone or attempt to power it on just for photos.</p>":""}
          <p>${s.scanMode==="on_device"?"Open the rear and front cameras and review a preview. Additional wide, ultra-wide and telephoto sources are only available if exposed by your browser; their labels do not verify the physical lens. Camera test pictures stay on your phone; only explicitly uploaded exterior photos are sent.":"Upload relevant exterior photos or continue without them. Photos are optional."}</p>
          ${s.scanMode === "on_device" ? '<button class="btn secondary" id="test-cam">Open rear camera</button><button class="btn secondary" id="test-front-cam">Open front camera</button><label id="camera-picker" hidden>Available cameras<select id="camera-device"></select></label><video id="camera-view" muted autoplay playsinline hidden style="width:100%;max-height:260px;object-fit:contain"></video><button class="btn secondary" id="capture-camera" hidden>Take test picture</button><canvas id="camera-picture" hidden style="width:100%;max-height:260px;object-fit:contain"></canvas><div id="camera-confirm" hidden><button class="btn advance" id="camera-clear">Picture looks clear</button><button class="btn advance issue" id="camera-issue">Picture has a problem</button></div>' : '<p>Camera access is skipped because you are using a different device.</p>'}
          <p id="cam-status" aria-live="polite"></p>
          <h3>Glass and exterior photo review</h3><p>Use another camera for clear close-ups of the screen, back and any damaged edge. Use good light and avoid reflections or personal details. Gemini reviews visible cracks, chips, scratches and dents when you generate an AI report.</p><label>Upload up to ${MAX_IMAGES} photos (JPEG, PNG or WebP; max 5 MB each)
            <input type="file" id="photo-upload" accept="image/jpeg,image/png,image/webp" multiple>
          </label>
          <p>Photos selected: ${s.imagesBase64.length}/${MAX_IMAGES}</p>
          ${s.imagesBase64.length ? '<button class="btn secondary" id="clear-photos">Remove selected photos</button>' : ""}
          <button class="btn advance" id="review-report">Review and generate report <span aria-hidden="true">→</span></button>`;
      } else if (s.step === "symptoms") {
        body = `<h2>What issues are you noticing?</h2>
          <p>${s.powerState==="stable"?"Tell us what you noticed. Every available check is offered on the affected phone.":"Tell us what happened. We will not attempt hardware tests on a phone that cannot reliably run them."}</p>
          <div class="chip-grid">${symptoms.map(sym => `
            <button class="chip ${s.symptoms.includes(sym) ? "active" : ""}" data-sym="${escapeHTML(sym)}" aria-pressed="${s.symptoms.includes(sym)}">${escapeHTML(sym)}</button>
          `).join("")}</div>
          ${s.powerState!=="stable"?`<div class="report-box"><h3>Power and charging</h3><p>Tell us what you already observed; do not reconnect or charge a wet, swollen, unusually hot or damaged device.</p><label>What happened when it was connected to a charger?<select id="charger-response"><option value="">Not checked / unsure</option>${["Nothing at all","Charging icon flashes then disappears","Gets warm but screen stays black","Charging indicator appears","Only stays on while plugged in","Not safe to attempt"].map(v=>`<option ${s.chargerResponse===v?"selected":""}>${escapeHTML(v)}</option>`).join("")}</select></label><p>Do not reset or erase the device before discussing data recovery with a technician. These clues do not identify a particular failed component.</p></div>`:""}
          <div class="report-box"><h3>What matters most to you?</h3><label>Your priority<select id="recovery-goal"><option value="">Select an option (optional)</option>${RECOVERY_GOALS.map(v=>`<option ${s.recoveryGoal===v?"selected":""}>${escapeHTML(v)}</option>`).join("")}</select></label>
            ${s.powerState!=="stable"||recoveryRequested(s)?`<label>What data would you like to recover?</label><div class="chip-grid">${RECOVERY_TYPES.map(v=>`<button class="chip ${s.recoveryTypes.includes(v)?"active":""}" data-recovery-type="${escapeHTML(v)}" aria-pressed="${s.recoveryTypes.includes(v)}">${escapeHTML(v)}</button>`).join("")}</div><label>Do you have an existing backup?<select id="backup-status"><option value="">Not answered</option>${BACKUP_OPTIONS.map(v=>`<option ${s.backupStatus===v?"selected":""}>${escapeHTML(v)}</option>`).join("")}</select></label><p>Check your own backups using the <a href="/device-care/guides#backups" target="_blank" rel="noopener noreferrer">backup and recovery guide (opens a new tab)</a>. Do not enter passwords or upload personal files here.</p>`:""}
            ${recoveryRequested(s)?'<p class="preservation"><strong>Data preservation requested.</strong> Do not reset, erase, flash or replace the main board before discussing possible data loss with a technician.</p>':""}
          </div>
          ${safetyHold(s)?'<div class="report-box preservation"><strong>Safety first:</strong> Do not charge or continue hardware testing if the device is wet, unusually hot, swollen or damaged. Use another device for this report. <a href="/device-care/guides#liquid" target="_blank" rel="noopener noreferrer">Read liquid damage advice.</a></div>':""}
          <label>Describe the issue in your own words (optional)
            <textarea id="issue-description" maxlength="600" rows="4" placeholder="When did it start? What makes it happen?">${escapeHTML(s.issueDescription)}</textarea>
          </label>
          <p>Leave out names, contact details, passwords and device serial numbers.</p>
          <button class="btn advance" id="start-checks">${s.scanMode==="on_device"&&s.powerState==="stable"&&!safetyHold(s)?"Continue to quick questions":"Continue to photos and assessment"} <span aria-hidden="true">→</span></button>`;
      } else if (s.step === "review") {
        body = `<h2>Review before generating your report</h2>
          <p><strong>Device:</strong> ${escapeHTML(s.deviceModel)}</p><p><strong>Power state:</strong> ${escapeHTML(POWER_STATES[s.powerState])}</p>${s.powerState!=="stable"?`<p><strong>Charging response:</strong> ${escapeHTML(s.chargerResponse||"Not checked")}</p>`:""}
          <p><strong>Priority:</strong> ${escapeHTML(s.recoveryGoal||"Not answered")}</p><p><strong>Data to recover:</strong> ${escapeHTML(s.recoveryTypes.join(", ")||"Not selected")}</p><p><strong>Existing backup:</strong> ${escapeHTML(s.backupStatus||"Not answered")}</p>${recoveryRequested(s)?'<p class="preservation">Data preservation requested — do not erase or reset without discussing risk.</p>':""}
          <p><strong>Symptoms:</strong> ${escapeHTML(s.symptoms.join(", ") || "None selected")}</p>
          <p><strong>Your description:</strong> ${escapeHTML(s.issueDescription || "Not provided")}</p>
          <p><strong>Photos:</strong> ${s.imagesBase64.length}</p>
          <p>Gemini considers your symptoms, quick answers, browser check results and any photos you choose to upload.</p>
          <button class="btn" id="submit-ai">Generate diagnostic report</button>
          <button class="btn secondary" id="offline-report">${this.getAttribute("data-local-enquiry")==="true"?"Continue without AI / request repair quote":"Continue without AI / get repair summary"}</button><button class="btn secondary" id="sample-report">View sample report</button><p role="alert">${escapeHTML(s.error)}</p>`;
      } else if (s.step === "loading") {
        body = `<h2>Preparing your assessment…</h2><p>Reviewing your reported symptoms, available test observations and uploaded evidence.</p>`;
      } else if (s.step === "result" && result) {
        const localEnquiry = this.getAttribute("data-local-enquiry") === "true";
        const reported = [s.issueDescription, ...s.symptoms].filter(Boolean);
        const observed = Object.entries(s.tests).filter(([,check]) => check.status === "observed" && check.observations.length);
        const observedLabels = observed.map(([key]) => CHECK_LABELS[key]);
        body = `<span class="badge">${s.result.sample ? "Sample report · no AI used" : s.result.offline ? "Recorded observations · no AI used" : `Report ${escapeHTML(s.result.reportId)}`}</span>
          <h2>FixSnap Device Health Report</h2>
          <p><strong>${escapeHTML(s.deviceModel)}</strong> · ${escapeHTML(new Date().toLocaleDateString("en-GB"))}</p>
          ${!s.result.sample ? `<div class="report-box"><p><strong>You reported</strong> ${escapeHTML(reported.join(" · ") || POWER_STATES[s.powerState])}</p><p><strong>FixSnap observed</strong> ${observedLabels.length ? `Browser readings for ${escapeHTML(observedLabels.join(", "))}.` : "No browser readings were recorded for this session."}</p></div>` : ""}
          ${s.scanMode === "second_device" ? "<p>Second-device session. Hardware checks on the affected device were not run.</p>" : ""}
          ${s.powerState!=="stable"?`<p><strong>Repair triage:</strong> ${s.powerState==="black_display"?"Display / power investigation":"Power / boot investigation"}. ${escapeHTML(POWER_STATES[s.powerState])}. On-device checks were not run.</p>`:""}<h3>${s.result.offline?"Recorded assessment (no AI)":"Overall condition · AI assessment"}</h3>
          <p>${escapeHTML(result.overall_condition || result.primary_fault)}</p>${result.overall_condition ? `<p><strong>Main issue to investigate</strong> ${escapeHTML(result.primary_fault)}</p>` : ""}
          <div class="report-box">
            <h3>What to do next</h3>
            <p>${escapeHTML(result.recommended_next_test)}</p>
            ${s.result.sample ? partnerReturn || '<a class="btn report-link" href="/cities/norwich">Find a local repair shop</a>' : ""}
          </div>
          ${recoveryRequested(s)?`<div class="report-box preservation"><h3>Data preservation requested</h3><p>Priority: ${escapeHTML(s.recoveryGoal)}. Data: ${escapeHTML(s.recoveryTypes.join(", ")||"Not specified")}. Backup: ${escapeHTML(s.backupStatus||"Unknown")}. No data has been retrieved or verified by FixSnap. Discuss data preservation before any reset, firmware flash or motherboard replacement.</p><a href="/device-care/guides#backups" target="_blank" rel="noopener noreferrer">Check existing backups</a></div>`:""}
          ${s.result.sample ? "" : `${partnerReturn ? `<p>Download your PDF, then attach it to your repair request or share it with ${escapeHTML(partnerName)} separately. The repair page opens in a new tab.</p>` : `<p>${localEnquiry ? "Review the text before adding it to your demo repair enquiry." : "Download this text to share directly with a shop. Online quote requests are coming soon."}</p>`}
            ${localEnquiry ? '<button class="btn" id="share-summary">Choose a repair shop and request a quote</button>' : ""}
            <button class="btn ${localEnquiry ? "secondary" : ""}" id="download-summary">${partnerReturn ? "1. Download summary PDF" : "Download summary PDF"} <span aria-hidden="true">↓</span></button>
            <p id="share-status" role="status"></p>
            ${partnerReturn || '<a class="btn secondary report-link" href="/cities/norwich">Find a local repair shop</a>'}
            <details id="technician-summary-section"><summary>Review or edit the technician summary</summary><label>Text included in the PDF<textarea id="technician-summary" maxlength="8000" rows="9">${escapeHTML(this.technicianSummary())}</textarea></label></details>`}
          <details class="report-box"><summary>Check results and supporting evidence</summary>
          ${!s.result.sample && s.scanMode === "on_device" ? this.renderRecordedChecks() : ""}
          <div class="report-box">
            <p><strong>Evidence strength:</strong> ${escapeHTML(result.confidence_level)}. ${escapeHTML(result.confidence_reason || "Browser checks observe selected behaviours. Internal faults require inspection.")}</p>
            <p><strong>Alternative possibility:</strong> ${escapeHTML(result.secondary_possibility)}</p>
            <p><strong>Customer advice:</strong> ${escapeHTML(result.customer_advice)}</p>
          </div>
          <h3>Photo review</h3>
          ${s.result.offline?"<p>Photos were not analysed because AI was not used.</p>":this.renderPhotoReview(result.photos)}
          <h3>Evidence and limitations</h3>
          <ul>${(result.evidence ?? []).map(x => `<li>${escapeHTML(x)}</li>`).join("")}</ul>
          <p>${escapeHTML(result.technician_note)}</p></details>
          <button class="btn secondary" id="restart">Start again</button>`;
      } else {
        body = `<h2>Unable to show the report</h2><button class="btn" id="restart">Start again</button>`;
      }

      this.shadowRoot.innerHTML = `
        <style>
          :host{display:block;max-width:560px;margin:0 auto;font:16px/1.5 system-ui,sans-serif;color:#0f172a}
          *{box-sizing:border-box}.card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:22px;box-shadow:0 4px 20px #0000000d}
          .widget-brand{display:flex;align-items:center;gap:10px;font-weight:700;color:#0b2039}
          h2{font-size:1.35rem;margin:10px 0}h3{font-size:1rem}p{color:#475569;margin:8px 0 16px}
          label{display:block;font-weight:600;margin:14px 0}input[type=text],input[type=file],input[type=number],select,textarea{display:block;width:100%;margin-top:7px;padding:11px;border:1px solid #cbd5e1;border-radius:9px;font:inherit}
          .btn{width:100%;border:0;border-radius:10px;padding:12px 15px;margin:6px 0;background:#0b2039;color:white;font:600 1rem system-ui;cursor:pointer}
          .btn:disabled{opacity:.6;cursor:wait}.btn.secondary{background:#31536c;color:#fff} .btn:focus-visible{outline:3px solid #0d7665;outline-offset:3px}.advance{background:#086850;color:#fff}.advance.issue{background:#963b19}.advance.skip{background:#31536c}.advance span{margin-left:.35em}.choice-row{display:flex;gap:8px}.choice-row .btn{flex:1}
          [hidden]{display:none!important}.colour-screen{position:fixed;inset:0;z-index:2147483647;width:100%;height:100%;border:0;cursor:pointer;background:white;color:black}.colour-screen span{position:absolute;bottom:max(18px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);padding:5px 10px;border-radius:8px;background:#fff;color:#111;font:14px system-ui;white-space:nowrap}
          .preservation{background:#fff7ed;color:#9a3412;border-color:#fed7aa;border-radius:8px;padding:10px}.power-gate{border:1px solid #cbd5e1;border-radius:12px;padding:10px;margin:15px 0}.power-option{display:flex;align-items:center;gap:8px;margin:9px 0;padding:8px;background:#f0fdf4;border-radius:8px}.power-option input{width:auto}.chip-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.chip{padding:10px;text-align:left;background:white;border:1px solid #cbd5e1;border-radius:8px}
          .chip.active{border-color:#0b2039;background:#eff6ff;color:#1d4ed8}.badge{display:inline-block;max-width:100%;overflow-wrap:anywhere;background:#dcfce7;color:#166534;padding:4px 9px;border-radius:99px;font-size:.8rem;font-weight:700}
          .touch-screen{position:fixed;inset:0;z-index:1000;background:#fff;overscroll-behavior:none}
          .touch-instructions{position:absolute;top:40%;left:9%;width:31%;font-size:.72rem;color:#152535;pointer-events:none}
          .touch-instructions h2,.touch-instructions p{margin:0 0 5px}.touch-instructions h2{font-size:.8rem}.touch-instructions .btn{pointer-events:auto;width:auto;padding:7px;font-size:.72rem;margin:0}
          #touch-canvas{display:block;width:100%;height:100%;touch-action:none}.report-box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px}
          .choice-row [aria-pressed="true"]{background:#d1fae5;color:#064e3b;box-shadow:inset 0 0 0 2px #059669}
          .level-track{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;list-style:none;padding:0;margin:0}.level-track li{border-radius:8px;background:#e6edf2;color:#243e53;font-size:.75rem;font-weight:650;padding:7px 5px;text-align:center}.level-track li.level-complete{background:#d7f1e7;color:#075847}.level-track li[aria-current=step]{background:#086850;color:white}.level-progress{font-weight:700;font-size:.83rem;margin:8px 0 14px}
          .report-link{display:block;text-align:center;text-decoration:none}
          .check-purpose{border-left:3px solid #086850;padding-left:10px;margin:10px 0;color:#224456}details{margin:12px 0}summary{cursor:pointer;font-weight:700}
          @media(max-width:420px){.chip-grid{grid-template-columns:1fr}.choice-row{display:block}}
        </style><div class="${s.step === "touch" ? "touch-screen" : "card"}">${s.step === "touch" || s.step === "result" ? "" : journey}${purpose && s.step !== "touch" ? `<p class="check-purpose">${purpose}</p>` : ""}${body}</div>`;
      this.bindEvents();
    }

    initTouchGrid() {
      const canvas = this.shadowRoot.getElementById("touch-canvas");
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      const cols = 16, rows = 32;
      const targets = new Set();
      const regions = { top: new Set(), border: new Set(), diagonals: new Set() };
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const key = `${r}-${c}`;
          if (r === 0) regions.top.add(key);
          else if (r === rows - 1 || c === 0 || c === cols - 1) regions.border.add(key);
          else if (c === Math.round(r * (cols - 1) / (rows - 1)) || c === cols - 1 - Math.round(r * (cols - 1) / (rows - 1))) regions.diagonals.add(key);
          else continue;
          targets.add(key);
        }
      }
      this._touchTargets = targets;
      this._touchRegions = regions;
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      this._cleanup.push(() => { document.body.style.overflow = previousOverflow; });
      this._touchCells = new Set();
      this._touchComplete = false;
      const draw = () => {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.round(rect.width * dpr));
        canvas.height = Math.max(1, Math.round(rect.height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const cw = rect.width / cols, ch = rect.height / rows;
        ctx.clearRect(0, 0, rect.width, rect.height);
        for (let r=0;r<rows;r++) for(let c=0;c<cols;c++) {
          const key = `${r}-${c}`;
          if (!targets.has(key)) continue;
          ctx.fillStyle = this._touchCells.has(key) ? "#10b981" : "#e2e8f0";
          ctx.fillRect(c*cw+0.5,r*ch+0.5,cw-1,ch-1);
        }
      };
      const mark = (event) => {
        event.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const samples = event.getCoalescedEvents?.() || [];
        for (const sample of [...samples, event]) {
          const x = sample.clientX - rect.left, y = sample.clientY - rect.top;
          if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) continue;
          const key = `${Math.floor(y/rect.height*rows)}-${Math.floor(x/rect.width*cols)}`;
          if (targets.has(key)) this._touchCells.add(key);
        }
        draw();
        const pct = Math.floor(this._touchCells.size/targets.size*100);
        const counter = this.shadowRoot.getElementById("touch-pct");
        if (counter) counter.textContent = `${pct}%`;
      };
      canvas.addEventListener("pointerdown", mark);
      canvas.addEventListener("pointermove", e => { if (e.buttons) mark(e); });
      const resize = () => draw();
      window.addEventListener("resize", resize);
      this._cleanup.push(() => {
        canvas.removeEventListener("pointerdown", mark);
        window.removeEventListener("resize", resize);
      });
      draw();
    }

    recordExtra(key,ok,detail) {
      const previous=this.state.tests[key].observations;
      this.state.tests[key]={status:ok?"customer_confirmed":"customer_reported_issue",observations:[...previous,detail].slice(-8)};
      this.nextCheck();
    }

    async trySensors() {
      const key=this.state.step, status=this.shadowRoot.getElementById("sensor-status"), button=this.shadowRoot.getElementById("try-sensors");
      if(!button || button.disabled)return;
      button.disabled=true;
      const friendly={Accelerometer:"movement",Gyroscope:"tilt",Magnetometer:"direction",AmbientLightSensor:"light",ProximitySensor:"near/far"};
      const names=key==="proximity"?["ProximitySensor"]:["Accelerometer","Gyroscope","Magnetometer","AmbientLightSensor"];
      const started=[], observed=new Set(), failures=[], near=new Set();
      for(const name of names) {
        try {
          const C=window[name];if(typeof C!=="function"){failures.push(name+" not exposed");continue;}
          const sensor=new C({frequency:5});
          sensor.addEventListener("reading",()=>{observed.add(friendly[name]);if(name==="ProximitySensor"&&typeof sensor.near==="boolean")near.add(sensor.near);});
          sensor.addEventListener("error",()=>failures.push(name+" unavailable"));
          sensor.start();started.push(sensor);
        }catch{failures.push(name+" unavailable");}
      }
      const stop=()=>started.forEach(sensor=>{try{sensor.stop();}catch{}});
      this._cleanup.push(stop);
      status.textContent=started.length?key==="proximity"?"Cover the earpiece area, then uncover it.":"Slowly tilt the phone for five seconds…":"Automatic readings are unavailable. You can skip or turn off rotation lock and rotate the phone to see whether the display turns.";
      if(started.length)await new Promise(r=>setTimeout(r,5000));
      stop();if(!status.isConnected)return;
      const detail=[observed.size?"Browser received events from "+[...observed].join(", ")+".":"No sensor events received.",near.size?"Proximity states exposed: "+[...near].map(v=>v?"near":"far").join(", ")+".":"",failures.length?"Some readings are unavailable in this browser.":"","Accuracy and component health unverified."].filter(Boolean).join(" ").slice(0,500);
      this.state.tests[key]={status:observed.size?"observed":"unsupported",observations:[detail]};
      status.textContent=detail;button.disabled=false;
    }

    runColours() {
      const screen=this.shadowRoot.getElementById("colour-preview");
      const label=this.shadowRoot.getElementById("colour-name");
      const start=this.shadowRoot.getElementById("colour-start");
      const confirmation=this.shadowRoot.getElementById("colour-confirm");
      const colours=["white","black","red","green","blue"];
      let index=0;
      let closing=false;
      let enteredFullscreen=false;
      let fullscreenRequest=Promise.resolve();
      const previousOverflow=document.body.style.overflow;
      const ownsFullscreen=()=>this.shadowRoot.fullscreenElement===screen || document.fullscreenElement===screen;
      const close=async(completed=false)=>{
        if(closing)return;
        closing=true;
        document.removeEventListener("fullscreenchange",onFullscreenChange);
        await fullscreenRequest;
        if(ownsFullscreen()){
          try { await document.exitFullscreen(); } catch {}
        }
        screen.hidden=true;
        document.body.style.overflow=previousOverflow;
        if(!screen.isConnected)return;
        confirmation.hidden=!completed;
        start.hidden=completed;
        requestAnimationFrame(()=>{
          const target=completed?confirmation.querySelector("button"):start;
          if(target?.isConnected)target.focus({preventScroll:true});
        });
      };
      const onFullscreenChange=()=>{
        if(ownsFullscreen())enteredFullscreen=true;
        else if(enteredFullscreen)void close();
      };
      const paint=()=>{
        screen.style.background=colours[index];
        label.textContent="Tap for next colour ("+(index+1)+"/5)";
      };
      start.hidden=true;
      screen.hidden=false;
      document.body.style.overflow="hidden";
      paint();
      screen.focus();
      screen.onkeydown=event=>{
        if(event.key==="Escape")void close();
      };
      this._cleanup.push(()=>{void close();});
      document.addEventListener("fullscreenchange",onFullscreenChange);
      if(screen.requestFullscreen){
        fullscreenRequest=screen.requestFullscreen().then(()=>{
          enteredFullscreen=ownsFullscreen();
        }).catch(()=>{});
      }
      screen.onclick=()=>{
        if(closing)return;
        if(++index<colours.length){paint();return;}
        void close(true);
      };
    }

    async tryTorch() {
      const status=this.shadowRoot.getElementById("torch-status"), button=this.shadowRoot.getElementById("try-torch");
      button.disabled=true;let stream;
      try{
        stream=await this.requestMedia("camera",{video:{facingMode:{ideal:"environment"}}});
        if(!status.isConnected)return;
        const track=stream.getVideoTracks()[0];
        if(!track.getCapabilities?.().torch)throw new Error("Browser does not expose torch control. Use the manual check.");
        await track.applyConstraints({advanced:[{torch:true}]});
        if(!status.isConnected)return;
        this.state.tests.flash={status:"observed",observations:["Browser requested torch on; visual output requires confirmation."]};
        status.textContent="Torch requested. Inspect the light; it switches off automatically.";
        this._cleanup.push(()=>stream.getTracks().forEach(t=>t.stop()));
        await new Promise(r=>setTimeout(r,4000));
      }catch(e){if(status.isConnected)status.textContent=e.message||"Torch unavailable.";}
      finally{stream?.getTracks().forEach(t=>t.stop());if(status.isConnected)button.disabled=false;}
    }

    offlineReport() {
      const s=this.state, boot=s.powerState!=="stable";
      const reason=boot?"The affected phone cannot reliably run browser tests. A technician must inspect its power, boot or display behaviour.":"This report records the supplied symptoms and browser observations without AI interpretation.";
      s.result={offline:true,sample:false,reportId:"FS-LOCAL-"+(globalThis.crypto?.randomUUID?.()||Date.now()),diagnosis:{
        primary_fault:boot?"Power / boot or display triage required":"Recorded customer observations",repair_category_slug:"diagnostic-inspection",confidence_level:"low",confidence_reason:reason,secondary_possibility:"No component-level fault confirmed.",photos:[],evidence:[reason],
        recommended_next_test:boot?"Ask a repair shop for a diagnostic inspection. Share the charging response, power state and data recovery priority.":"Share these observations with a repair shop and ask for confirmation of the symptoms.",
        technician_note:"No AI analysis was performed. Uploaded photos were not assessed. Inspect before proposing repair.",customer_advice:boot?"Avoid further charging if wet, swollen, unusually hot or damaged. Do not reset or erase the phone before discussing data recovery.":"Ask the technician to confirm the fault before authorising repair."
      }};
      this.goToStep("result");
    }

    startChecks() {
      if(this.state.powerState!=="stable"||safetyHold(this.state))this.state.scanMode="second_device";
      this.state.remainingChecks = this.state.scanMode === "on_device" ? [...QUESTION_STEPS, "advanced_intro"] : [];
      this.nextCheck();
    }

    startAdvanced() {
      if(this.state.step !== "advanced_intro" || this.state.scanMode !== "on_device" || safetyHold(this.state))return;
      this.state.remainingChecks = [...ADVANCED_STEPS];
      this.nextCheck();
      if (this.state.step === "touch" && this.requestFullscreen && !document.fullscreenElement) {
        this.requestFullscreen().then(() => {
          if (this.state.step !== "touch" && document.fullscreenElement === this) void document.exitFullscreen().catch(() => {});
        }).catch(() => {});
        this._cleanup.push(() => {
          if (document.fullscreenElement === this) void document.exitFullscreen().catch(() => {});
        });
      }
    }

    nextCheck() {
      this.goToStep(this.state.remainingChecks.shift() || "camera_photos");
    }

    technicianSummary() {
      const { diagnosis, reportId } = this.state.result;
      const observed = Object.entries(this.state.tests).flatMap(([name, result]) =>
        result.observations.length ? [`${name} (${result.status.replaceAll("_", " ")}): ${result.observations.join(" ")}`] : []
      );
      const photos = diagnosis.photos?.filter(photo => photo.relevance === "device_visible")
        .map(photo => `Photo ${photo.index}: ${photo.observation.slice(0, 120)}`) || [];
      return [
        `FixSnap intake · ${this.state.deviceModel} · ${reportId}`,
        `Power state: ${POWER_STATES[this.state.powerState]}`, ...(this.state.powerState!=="stable"?[`Triage: ${this.state.powerState==="black_display"?"Display / power investigation":"Power / boot investigation"}; no on-device tests performed. Charger response: ${this.state.chargerResponse||"Not checked"}.`]:[]),
        `Recovery goal: ${this.state.recoveryGoal||"Not answered"}; requested data: ${this.state.recoveryTypes.join(", ")||"Not selected"}; backup: ${this.state.backupStatus||"Not answered"}.`, ...(recoveryRequested(this.state)?["DATA PRESERVATION REQUESTED: Discuss data-loss risk and obtain explicit owner approval before erasing, resetting, flashing firmware or replacing the original motherboard. No data recovered or verified by FixSnap."]:[]),
        `Customer report: ${[this.state.issueDescription, this.state.symptoms.join(", ")].filter(Boolean).join(" | ") || "Not provided"}`,
        `Next step${this.state.result.offline?" (recorded guidance)":" (AI suggestion)"}: ${diagnosis.recommended_next_test.slice(0, 240)}`,
        ...(diagnosis.overall_condition ? [`Overall condition: ${diagnosis.overall_condition}`] : []),
        `${this.state.result.offline?"Recorded assessment":"Main issue to investigate"}: ${diagnosis.primary_fault}`,
        ...observed,
        ...photos,
      ].join("\n");
    }

    recordTouchCoverage() {
      const count = this._touchCells.size;
      const total = this._touchTargets.size;
      const regionCount = (region) => [...region].filter(key => this._touchCells.has(key)).length;
      this.state.tests.touch = {
        status: count ? "observed" : "not_tested",
        observations: [`${count} of ${total} border/X targets registered input (${Math.floor(count / total * 100)}%). Top edge: ${regionCount(this._touchRegions.top)}/${this._touchRegions.top.size}; remaining edges: ${regionCount(this._touchRegions.border)}/${this._touchRegions.border.size}; diagonals: ${regionCount(this._touchRegions.diagonals)}/${this._touchRegions.diagonals.size}. ${total-count} unverified. Browser/system controls and physical cutouts are outside coverage; untouched targets do not prove a fault.`],
      };
    }

    renderRecordedChecks() {
      const checks = Object.entries(CHECK_LABELS).map(([key,label])=>[label,key]);
      const statusLabels = {
        observed: "Observed", not_tested: "Not checked", unsupported: "Unsupported",
        customer_reported: "Customer reported", customer_confirmed: "Customer confirmed",
        customer_reported_issue: "Reported issue",
      };
      return `<h3>Recorded device checks</h3><dl>${checks.map(([label, key]) => {
        const { observations, status } = this.state.tests[key];
        return `<dt><strong>${label}</strong> <span class="badge">${statusLabels[status] || "Not checked"}</span></dt>${observations.length ? `<dd><p>${escapeHTML(observations.join(" "))}</p></dd>` : ""}`;
      }).join("")}</dl>`;
    }

    async capturePower(phase) {
      const stepStatus = this.shadowRoot.getElementById("power-status");
      const beforeButton = this.shadowRoot.getElementById("power-before");
      const afterButton = this.shadowRoot.getElementById("power-after");
      beforeButton.disabled = true;
      afterButton.disabled = true;
      stepStatus.textContent = "Reading the browser battery status…";
      let reading;
      try {
        if (typeof navigator.getBattery === "function") {
          const battery = await navigator.getBattery();
          if (typeof battery.charging === "boolean" && Number.isFinite(battery.level) && battery.level >= 0 && battery.level <= 1) {
            reading = { charging: battery.charging, level: Math.round(battery.level * 100) };
          }
        }
      } catch {
        // The system indicator remains available as a manual observation.
      }
      if (!stepStatus.isConnected) return;
      beforeButton.disabled = false;
      if (!reading) {
        this.state.power.unsupported = true;
        stepStatus.textContent = "Battery readings are unavailable in this browser. Use the phone’s charging indicator below.";
        return;
      }
      if (phase === "before") {
        this.state.power = { before: reading };
      } else {
        this.state.power.after = reading;
      }
      afterButton.disabled = false;
      const description = (snapshot) => `${snapshot.charging ? "charging reported" : "charging not reported"}, ${snapshot.level}%`;
      const { before, after } = this.state.power;
      stepStatus.textContent = `Unplugged baseline: ${description(before)}. ${after ? `Connected reading: ${description(after)}.` : "Now connect the cable."}`;
    }

    finishPowerCheck() {
      const indicator = this.shadowRoot.getElementById("charge-indicator").value;
      const health = this.shadowRoot.getElementById("battery-health");
      if (!health.reportValidity()) return;
      const { before, after, unsupported } = this.state.power;
      const charging = [];
      const battery = [];
      if (before && after) {
        const state = (reading) => reading.charging ? "charging reported" : "charging not reported";
        charging.push(`Browser before connection: ${state(before)}. Browser after connection: ${state(after)}.`);
        charging.push(!before.charging && after.charging ? "A charging-state change was observed." : "No change to charging was verified. This is inconclusive for port condition.");
      } else if (before) {
        charging.push("Only a baseline was captured. Cable response was not verified.");
      } else if (unsupported) {
        charging.push("Browser charging telemetry was unavailable.");
      }
      if (indicator) charging.push(`Customer reported: ${indicator.toLowerCase()}.`);
      if (before) battery.push(`Browser-reported charge level: ${before.level}% at baseline${after ? `, ${after.level}% after connecting` : ""}. These are charge readings, not battery health or drain measurements.`);
      else if (unsupported) battery.push("Browser battery level was unavailable.");
      if (health.value !== "") battery.push(`Customer reported ${health.valueAsNumber}% battery health or maximum capacity from phone settings.`);
      this.state.tests.charging = { status: before && after ? "observed" : indicator ? "customer_reported" : unsupported ? "unsupported" : "not_tested", observations: charging };
      this.state.tests.battery = { status: before ? "observed" : health.value !== "" ? "customer_reported" : unsupported ? "unsupported" : "not_tested", observations: battery };
      this.nextCheck();
    }

    recordSpeaker(clearly) {
      const message = clearly ? "Recorded: you heard the tone clearly." : "Recorded: you heard no sound or distorted sound.";
      this.state.tests.speaker = {
        status: clearly ? "customer_confirmed" : "customer_reported_issue",
        observations: [message],
      };
      this.shadowRoot.getElementById("speaker-ok").setAttribute("aria-pressed", String(clearly));
      this.shadowRoot.getElementById("speaker-bad").setAttribute("aria-pressed", String(!clearly));
      this.shadowRoot.getElementById("speaker-status").textContent = message;
    }

    async requestMedia(kind, constraints) {
      if (!window.isSecureContext) throw new Error("Open Device Care over HTTPS to use this check.");
      const policy = document.permissionsPolicy || document.featurePolicy;
      if (policy?.allowsFeature(kind) === false) throw new Error(`This page's permissions policy blocks the ${kind}. Open Device Care directly in your browser.`);
      if (!navigator.mediaDevices?.getUserMedia) throw new Error(`This browser does not expose ${kind} access. Try Safari or Chrome.`);
      try {
        return await navigator.mediaDevices.getUserMedia(constraints || (kind === "camera" ? {video:{facingMode:{ideal:"environment"}}} : {audio:true}));
      } catch (error) {
        if (error.name === "NotAllowedError") throw new Error(`Allow the ${kind} in this site's browser settings, then try again.`);
        if (error.name === "NotFoundError") throw new Error(`No ${kind} was found by this browser.`);
        throw new Error(`Could not start the ${kind}. Close other apps using it and try again.`);
      }
    }

    async playSpeakerTone() {
      const status = this.shadowRoot.getElementById("speaker-status");
      const audio = this.shadowRoot.getElementById("speaker-tone");
      try {
        audio.currentTime = 0;
        await audio.play();
        status.textContent = "Did you hear the tone? Choose an answer above.";
      } catch {
        this.state.tests.speaker = {status:"unsupported",observations:["Browser could not play the test tone."]};
        status.textContent = "The browser could not play the tone. Try again in your main browser.";
      }
    }

    async runMicrophoneTest(loopback = false) {
      const status = this.shadowRoot.getElementById("audio-status");
      const button = this.shadowRoot.getElementById("mic-test");
      const loopbackButton = this.shadowRoot.getElementById("loopback-test");
      let stream, ctx;
      button.disabled = true;
      loopbackButton.disabled = true;
      try {
        status.textContent = "Waiting for microphone access…";
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) throw new Error("This browser does not support measuring microphone input.");
        ctx = new Ctx();
        void ctx.resume().catch(() => {});
        stream = await this.requestMedia("microphone", loopback ? { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } } : undefined);
        if (!status.isConnected) return;
        if (ctx.state !== "running") throw new Error("Microphone access opened, but audio measurement could not start.");
        const source = ctx.createMediaStreamSource(stream), analyser = ctx.createAnalyser();
        if (loopback) {
          status.textContent = "Keep the room quiet. Listening for the 880 Hz test tone.";
          analyser.fftSize = 2048;
          const values = new Uint8Array(analyser.frequencyBinCount);
          const bin = Math.round(880 * analyser.fftSize / ctx.sampleRate);
          source.connect(analyser);
          const measure = () => { analyser.getByteFrequencyData(values); return Math.max(...values.slice(Math.max(0, bin-1), bin+2)); };
          const baseline = measure();
          const tone = ctx.createOscillator(), gain = ctx.createGain();
          tone.frequency.value = 880; gain.gain.value = 0.12;
          tone.connect(gain); gain.connect(ctx.destination);
          tone.start(); tone.stop(ctx.currentTime + 1.1);
          let peak = 0;
          for (let i = 0; i < 5; i++) { await new Promise(resolve => setTimeout(resolve, 150)); peak = Math.max(peak, measure()); }
          if (!status.isConnected) return;
          const detected = peak > baseline + 18;
          const observation = `Acoustic loopback tone ${detected ? "detected above baseline" : "not clearly detected"} (relative frequency level ${baseline} → ${peak}). Audio routing, browser processing and room noise can affect results.`;
          this.state.tests.microphone = {status:"observed",observations:[...this.state.tests.microphone.observations, observation].slice(-3)};
          this.state.tests.speaker.observations = [...this.state.tests.speaker.observations, observation].slice(-3);
          if (this.state.tests.speaker.status === "not_tested" || this.state.tests.speaker.status === "unsupported") this.state.tests.speaker.status = "observed";
          status.textContent = observation;
          return;
        }
        if (status) status.textContent = "Speak now. Measuring microphone input for a moment…";
        analyser.fftSize = 512; source.connect(analyser);
        const data = new Uint8Array(analyser.fftSize);
        await new Promise(resolve => setTimeout(resolve, 1500));
        if (!status.isConnected) return;
        analyser.getByteTimeDomainData(data);
        const rms = Math.sqrt(data.reduce((sum,v)=>sum+(v-128)**2,0)/data.length);
        this.state.tests.microphone = {status:"observed",observations:[rms > 0
          ? `Microphone input variation recorded (RMS ${rms.toFixed(1)}). This does not certify microphone quality.`
          : "No microphone input variation was detected in the sample. Verify by repeating the test while speaking."]};
        status.textContent = rms > 0 ? "Microphone input sample collected." : "No input variation detected. Try again while speaking.";
      } catch(error) {
        if (!status.isConnected) return;
        if (this.state.tests.microphone.status !== "observed") this.state.tests.microphone = {status:"unsupported",observations:[error.message]};
        if (status) status.textContent = error.message;
      } finally {
        stream?.getTracks().forEach(track => track.stop());
        if (ctx) void ctx.close().catch(() => {});
        button.disabled = false;
        loopbackButton.disabled = false;
      }
    }

    async runMotionTest() {
      const status = this.shadowRoot.getElementById("motion-status");
      if (typeof DeviceMotionEvent === "undefined") {
        this.state.tests.motion = {status:"unsupported",observations:["DeviceMotion API unavailable."]};
        if(status) status.textContent = "Motion sensor API is not available.";
        return;
      }
      try {
        if (typeof DeviceMotionEvent.requestPermission === "function") {
          const permission = await DeviceMotionEvent.requestPermission();
          if (permission !== "granted") throw new Error("Permission denied");
        }
        let count = 0, rotationCount = 0;
        const handler = e => {
          const a = e.accelerationIncludingGravity;
          if (a && [a.x,a.y,a.z].some(v => Number.isFinite(v))) count++;
          const r=e.rotationRate;if(r&&[r.alpha,r.beta,r.gamma].some(v=>Number.isFinite(v)))rotationCount++;
        };
        window.addEventListener("devicemotion", handler);
        if(status) status.textContent = "Gently move the phone for 3 seconds…";
        await new Promise(resolve => setTimeout(resolve, 3000));
        window.removeEventListener("devicemotion", handler);
        if(!status?.isConnected)return;
        this.state.tests.motion = count > 0 || rotationCount > 0
          ? {status:"observed",observations:[`${count} motion events received; ${rotationCount} rotation-rate events exposed. Sensor accuracy and physical condition are not assessed.`]}
          : {status:"unsupported",observations:["No usable motion events received."]};
        if(status) status.textContent = count ? `Received ${count} motion events.` : "No motion events received.";
      } catch(e) {
        this.state.tests.motion = {status:"unsupported",observations:[e.message || "Motion permission unavailable."]};
        if(status) status.textContent = "Motion test unavailable or permission denied.";
      }
    }

    async checkCamera(deviceId, facing = "environment") {
      const status = this.shadowRoot.getElementById("cam-status");
      const button = this.shadowRoot.getElementById("test-cam");
      let stream;
      this._cameraStream?.getTracks().forEach(track => track.stop());
      this._cameraStream = null;
      const view = this.shadowRoot.getElementById("camera-view");
      const capture = this.shadowRoot.getElementById("capture-camera");
      const picker = this.shadowRoot.getElementById("camera-picker");
      const select = this.shadowRoot.getElementById("camera-device");
      view.hidden = capture.hidden = true;
      this.shadowRoot.getElementById("camera-confirm").hidden = true;
      this.shadowRoot.getElementById("camera-picture").hidden = true;
      button.disabled = true;
      const frontButton=this.shadowRoot.getElementById("test-front-cam"); if(frontButton)frontButton.disabled=true;
      select.disabled = true;
      status.textContent = "Waiting for camera access…";
      try {
        stream = await this.requestMedia("camera", deviceId ? {video:{deviceId:{exact:deviceId}}} : {video:{facingMode:{exact:facing}}});
        if (!status.isConnected) return;
        const track = stream.getVideoTracks()[0], settings = track.getSettings();
        const cameras = (await navigator.mediaDevices.enumerateDevices()).filter(device => device.kind === "videoinput");
        if (!status.isConnected) return;
        select.replaceChildren(...cameras.map((device,index) => new Option(device.label || `Camera ${index+1}`, device.deviceId)));
        select.value = settings.deviceId || deviceId || "";
        picker.hidden = cameras.length < 2;
        this._cameraLabel = (track.label || settings.facingMode || "Camera (lens unspecified)").slice(0, 160);
        this._cameraStream = stream;
        view.srcObject = stream;
        view.hidden = false;
        await view.play();
        if (!status.isConnected) return;
        capture.hidden = false;
        this.state.tests.camera = {status:this.state.tests.camera.status === "customer_reported_issue" ? "customer_reported_issue" : "observed",observations:[...this.state.tests.camera.observations,`${this._cameraLabel}: stream opened.`].slice(-8)};
        status.textContent = `${cameras.length} camera source(s) available. Review the test image; choose another exposed source if listed.`;
        if(view.videoWidth) this.captureCameraPicture();
        this._cleanup.push(() => { stream?.getTracks().forEach(track => track.stop()); });
      } catch(error) {
        if (!status.isConnected) return;
        this.state.tests.camera = {status:this.state.tests.camera.observations.length ? this.state.tests.camera.status : "unsupported",observations:[...this.state.tests.camera.observations,`${facing==="user"?"Front camera":"Camera source"}: ${error.message}`].slice(-8)};
        if(status) status.textContent = error.message;
        stream?.getTracks().forEach(track => track.stop());
      } finally {
        if (!status.isConnected) stream?.getTracks().forEach(track => track.stop());
        button.disabled = false; if(frontButton)frontButton.disabled=false;
        select.disabled = false;
      }
    }

    captureCameraPicture() {
      const video = this.shadowRoot.getElementById("camera-view");
      const photo = this.shadowRoot.getElementById("camera-picture");
      if (!video.videoWidth) return;
      photo.width = video.videoWidth; photo.height = video.videoHeight;
      photo.getContext("2d").drawImage(video, 0, 0);
      photo.hidden = false;
      this.shadowRoot.getElementById("camera-confirm").hidden = false;
      this.shadowRoot.getElementById("cam-status").textContent = "Inspect the test picture below.";
    }

    recordCameraPicture(clear) {
      const observation = `${this._cameraLabel}: customer reported ${clear ? "clear picture" : "a picture problem"}.`;
      this.state.tests.camera.observations = [...this.state.tests.camera.observations, observation].slice(-8);
      if (!clear) this.state.tests.camera.status = "customer_reported_issue"; else if(this.state.tests.camera.status!=="customer_reported_issue")this.state.tests.camera.status="customer_confirmed";
      this.shadowRoot.getElementById("camera-confirm").hidden = true;
      this.shadowRoot.getElementById("cam-status").textContent = observation;
    }

    async compressImage(file) {
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) throw new Error(`${file.name}: unsupported image format.`);
      if (file.size > MAX_IMAGE_BYTES) throw new Error(`${file.name}: file exceeds 5 MB.`);
      const dataUrl = await new Promise((resolve,reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(file);
      });
      const img = await new Promise((resolve,reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error(`Invalid image: ${file.name}.`));
        image.src = dataUrl;
      });
      const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(img.width,img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1,Math.round(img.width*scale));
      canvas.height = Math.max(1,Math.round(img.height*scale));
      canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
      const compressed = canvas.toDataURL("image/jpeg", 0.82);
      if (compressed.length > 1_300_000) throw new Error("That photo is too detailed to send. Try a smaller photo.");
      return compressed;
    }

    renderPhotoReview(photos) {
      if (!photos?.length) return "<p>No photos were analysed for this report.</p>";
      const status = {
        device_visible: "Device visible · exterior observations only",
        unrelated: "Unrelated · excluded from assessment",
        unclear: "Unclear · excluded from assessment",
      };
      return `<ol class="photo-review">${photos.map(photo =>
        `<li><strong>Photo ${escapeHTML(photo.index)} — ${escapeHTML(status[photo.relevance])}</strong><p>${escapeHTML(photo.observation)}</p></li>`
      ).join("")}</ol>`;
    }

    async handleImageUpload(fileList) {
      const files = Array.from(fileList || []);
      const remaining = MAX_IMAGES - this.state.imagesBase64.length;
      if (files.length > remaining) {
        alert(`You can upload ${remaining} more image(s). Maximum is ${MAX_IMAGES}.`);
      }
      const buttons = Array.from(this.shadowRoot.querySelectorAll("#photo-upload, #review-report, #clear-photos, #test-cam"));
      buttons.forEach(button => { button.disabled = true; });
      try {
        for (const file of files.slice(0,Math.max(0,remaining))) {
          this.state.imagesBase64.push(await this.compressImage(file));
        }
      } catch(e) {
        alert(e.message);
      } finally {
        if (this.isConnected && this.state.step === "camera_photos") { this.cleanup(); this.render(); }
      }
    }

    async submitDiagnosis(sample = false) {
      if (this.state.busy) return;
      this.state.busy = true;
      this.goToStep("loading");
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 45000);
      try {
        const response = await fetch(this.apiUrl, {
          method:"POST",
          headers:{"Content-Type":"application/json"},
          signal:controller.signal,
          body:JSON.stringify({
            sample,
            deviceModel:this.state.deviceModel,
            scanMode:this.state.scanMode, powerState:this.state.powerState, chargerResponse:this.state.chargerResponse,  recoveryGoal:this.state.recoveryGoal, recoveryTypes:this.state.recoveryTypes, backupStatus:this.state.backupStatus,
            sensorResults:this.state.tests,
            symptoms:this.state.symptoms,
            issueDescription:this.state.issueDescription,
            imagesBase64:this.state.imagesBase64
          })
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !data.success) throw new Error(data.error || `Request failed (${response.status})`);
        this.state.error = "";
        this.state.result = data;
        this.state.busy = false;
        this.goToStep("result");
        if (data.sample) return;
        this.dispatchEvent(new CustomEvent("fixsnap:complete",{
          bubbles:true,composed:true,
          detail:{
            reportId:data.reportId,deviceModel:this.state.deviceModel,
            repairCategorySlug:data.diagnosis.repair_category_slug,
            diagnosis:data.diagnosis,sensorResults:this.state.tests
          }
        }));
      } catch(e) {
        this.state.busy = false;
        this.state.error = e.name === "AbortError" ? "The diagnosis timed out. Please try again." : (e.message || "Diagnosis failed.");
        this.goToStep("review");
      } finally {
        clearTimeout(timeout);
      }
    }

    bindEvents() {
      const q = id => this.shadowRoot.getElementById(id);
      this.shadowRoot.querySelectorAll("[name=power-state]").forEach(input=>input.addEventListener("change",()=>{this.state.deviceModel=q("model-input").value;this.state.powerState=input.value;this.state.symptoms=[];this.state.chargerResponse="";this.state.recoveryTypes=[];this.state.backupStatus="";this.render();}));
      q("start-on-device")?.addEventListener("click",() => { if(this.state.powerState!=="stable")return;
        this.state.deviceModel = q("model-input").value.trim() || "Unknown device";
        this.state.scanMode = "on_device"; this.goToStep("symptoms");
      });
      q("start-second-device")?.addEventListener("click",() => {
        this.state.deviceModel = q("model-input").value.trim() || "Unknown device";
        this.state.scanMode = "second_device"; this.goToStep("symptoms");
      });
      q("skip-touch")?.addEventListener("click",() => {
        this.recordTouchCoverage();
        this.nextCheck();
      });
      q("play-tone")?.addEventListener("click",() => this.playSpeakerTone());
      q("speaker-ok")?.addEventListener("click",() => {
        this.recordSpeaker(true);
      });
      q("speaker-bad")?.addEventListener("click",() => {
        this.recordSpeaker(false);
      });
      q("mic-test")?.addEventListener("click",() => this.runMicrophoneTest());
      q("loopback-test")?.addEventListener("click",() => this.runMicrophoneTest(true));
      q("skip-audio")?.addEventListener("click",() => this.nextCheck());
      q("run-motion")?.addEventListener("click",() => this.runMotionTest());
      q("skip-motion")?.addEventListener("click",() => this.nextCheck());
      q("power-before")?.addEventListener("click",() => this.capturePower("before"));
      q("power-after")?.addEventListener("click",() => this.capturePower("after"));
      q("power-done")?.addEventListener("click",() => this.finishPowerCheck());
      q("test-cam")?.addEventListener("click",() => this.checkCamera(undefined,"environment"));
      q("test-front-cam")?.addEventListener("click",() => this.checkCamera(undefined,"user"));
      q("camera-device")?.addEventListener("change", event => this.checkCamera(event.target.value));
      q("capture-camera")?.addEventListener("click", () => this.captureCameraPicture());
      q("camera-clear")?.addEventListener("click", () => this.recordCameraPicture(true));
      q("camera-issue")?.addEventListener("click", () => this.recordCameraPicture(false));
      q("photo-upload")?.addEventListener("change",e => this.handleImageUpload(e.target.files));
      q("clear-photos")?.addEventListener("click",() => {
        this.state.imagesBase64 = [];
        this.cleanup();
        this.render();
      });
      q("review-report")?.addEventListener("click",() => this.goToStep("review"));
      q("issue-description")?.addEventListener("input", event => {
        this.state.issueDescription = event.target.value;
      });
      q("charger-response")?.addEventListener("change",e=>this.state.chargerResponse=e.target.value);
      q("recovery-goal")?.addEventListener("change",e=>{this.state.recoveryGoal=e.target.value;this.render();});
      q("backup-status")?.addEventListener("change",e=>this.state.backupStatus=e.target.value);
      this.shadowRoot.querySelectorAll("[data-recovery-type]").forEach(btn=>btn.addEventListener("click",()=>{const value=btn.getAttribute("data-recovery-type");const all=this.state.recoveryTypes;this.state.recoveryTypes=all.includes(value)?all.filter(v=>v!==value):[...all,value];this.render();}));
      q("colour-start")?.addEventListener("click",()=>this.runColours());
      q("start-advanced")?.addEventListener("click",()=>this.startAdvanced());
      this.shadowRoot.querySelectorAll("[data-quick-answer]").forEach((button)=>button.addEventListener("click",()=>{
        const key=this.state.step;
        const question=QUICK_QUESTIONS[key]?.[0];
        if(!question)return;
        const answer=button.dataset.quickAnswer;
        if(answer==="unknown"){
          this.state.tests[key]={status:"not_tested",observations:[question+" Customer was unsure."]};
          this.nextCheck();
        }else{
          this.recordExtra(key,answer==="yes",question+" Customer answered "+answer+".");
        }
      }));
      q("display-ok")?.addEventListener("click",()=>this.recordExtra("display",true,"Customer inspected five display colours."));
      q("display-bad")?.addEventListener("click",()=>this.recordExtra("display",false,"Customer noticed a display issue during colour check."));
      q("skip-display")?.addEventListener("click",()=>this.nextCheck());
      q("extra-ok")?.addEventListener("click",()=>this.recordExtra(this.state.step,true,"Customer reported no issue in guided observation."));
      q("extra-bad")?.addEventListener("click",()=>this.recordExtra(this.state.step,false,"Customer reported an issue in guided observation."));
      q("extra-skip")?.addEventListener("click",()=>{if(this.state.tests[this.state.step].status==="not_tested")this.state.tests[this.state.step]={status:"not_tested",observations:["Skipped or unable to check; result unverified."]};this.nextCheck();});
      q("try-torch")?.addEventListener("click",()=>this.tryTorch());
      q("try-sensors")?.addEventListener("click",()=>this.trySensors());
      q("offline-report")?.addEventListener("click",()=>this.offlineReport());
      q("start-checks")?.addEventListener("click",() => this.startChecks());
      q("share-summary")?.addEventListener("click",() => {
        try {
          sessionStorage.setItem("fixsnap-repair-draft", JSON.stringify({
            model: this.state.deviceModel,
            categorySlug: this.state.result.diagnosis.repair_category_slug,
            description: [recoveryRequested(this.state)?"DATA PRESERVATION REQUESTED":"",POWER_STATES[this.state.powerState],this.state.recoveryGoal,this.state.recoveryTypes.join(", "),this.state.backupStatus,this.state.issueDescription,this.state.symptoms.join(", "),this.state.chargerResponse].filter(Boolean).join(" | ").slice(0,1200),
            reportId: this.state.result.reportId,
            summary: q("technician-summary").value.trim(),
          }));
          window.location.assign("/repairs?from=fixsnap");
        } catch {
          q("share-status").textContent = "This browser blocked the handoff. Download the summary to share it.";
        }
      });
      q("download-summary")?.addEventListener("click", event => {
        const button = event.currentTarget;
        const status = q("share-status");
        const complete = error => {
          button.disabled = false;
          status.textContent = error ? "PDF download failed. Please try again." : this.getAttribute("data-partner-repair-url") ? "PDF download started. Once saved, open the repair page below." : "PDF download started.";
        };
        button.disabled = true;
        status.textContent = "Preparing PDF…";
        const unhandled = this.dispatchEvent(new CustomEvent("fixsnap-download-pdf", {
          bubbles: true, cancelable: true, detail: { summary: q("technician-summary").value, complete },
        }));
        if (unhandled) complete(true);
      });
      this.shadowRoot.querySelectorAll("[data-sym]").forEach(btn => btn.addEventListener("click",() => {
        const sym = btn.getAttribute("data-sym");
        this.state.symptoms = this.state.symptoms.includes(sym)
          ? this.state.symptoms.filter(x=>x!==sym) : [...this.state.symptoms,sym];
        this.render();
      }));
      q("submit-ai")?.addEventListener("click",() => this.submitDiagnosis());
      q("sample-report")?.addEventListener("click",() => this.submitDiagnosis(true));
      q("restart")?.addEventListener("click",() => {
        this.state.result = null;
        this.state.error = "";
        this.state.symptoms = [];
        this.state.issueDescription = "";
        this.state.remainingChecks = [];
        this.state.power = {}; this.state.powerState="stable";this.state.chargerResponse="";
        this.state.imagesBase64 = [];
        for (const name of Object.keys(this.state.tests)) this.state.tests[name] = {status:"not_tested",observations:[]};
        this.goToStep("intro");
      });
    }
  }

  if (!customElements.get("fixsnap-diagnostic")) {
    customElements.define("fixsnap-diagnostic",FixSnapDiagnostic);
  }
})();
