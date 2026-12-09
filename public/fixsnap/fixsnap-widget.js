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

  class FixSnapDiagnostic extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this.state = {
        step: "intro",
        deviceModel: "",
        scanMode: "on_device",
        tests: {
          touch: { status: "not_tested", observations: [] },
          microphone: { status: "not_tested", observations: [] },
          speaker: { status: "not_tested", observations: [] },
          motion: { status: "not_tested", observations: [] },
          camera: { status: "not_tested", observations: [] }
        },
        symptoms: [],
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
    }

    render() {
      const s = this.state;
      const result = s.result?.diagnosis;
      const symptoms = [
        "Cracked glass / display lines", "Battery drains very fast",
        "Charging cable feels loose", "Won't charge at all",
        "Dropped in water / liquid", "Muffled speaker / mic",
        "Overheating on charge", "Camera blurry / won't focus"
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
          <button class="btn" id="start-on-device">Test this phone</button>
          <button class="btn secondary" id="start-second-device">Use another device (photos and symptoms)</button>`;
      } else if (s.step === "touch") {
        body = `<h2>Touchscreen coverage test</h2>
          <p>Tap and drag across the grid. This checks whether touch input is received in the tested areas; it does not detect every display defect.</p>
          <p><strong id="touch-pct">0%</strong> coverage</p>
          <canvas id="touch-canvas" aria-label="Touchscreen test grid"></canvas>
          <button class="btn secondary" id="skip-touch">Skip / screen unresponsive</button>`;
      } else if (s.step === "audio") {
        body = `<h2>Speaker and microphone check</h2>
          <p>Play a short tone, listen to the speaker, then record a brief microphone sample. The microphone recording does not objectively measure speaker quality.</p>
          <button class="btn" id="play-tone">Play speaker test tone</button>
          <div class="choice-row">
            <button class="btn secondary" id="speaker-ok">I heard it clearly</button>
            <button class="btn secondary" id="speaker-bad">No / distorted sound</button>
          </div>
          <button class="btn" id="mic-test">Test microphone</button>
          <p id="audio-status" aria-live="polite"></p>
          <button class="btn secondary" id="skip-audio">Continue to motion</button>`;
      } else if (s.step === "motion") {
        body = `<h2>Motion sensor availability</h2>
          <p>Allow access if prompted, then gently move the phone. This only checks whether motion readings are available; it cannot identify impact damage or certify sensor accuracy.</p>
          <button class="btn" id="run-motion">Start motion check</button>
          <p id="motion-status" aria-live="polite"></p>
          <button class="btn secondary" id="skip-motion">Continue to camera</button>`;
      } else if (s.step === "camera_photos") {
        body = `<h2>Camera access and damage photos</h2>
          <p>Camera access confirms that a camera stream can be opened. It does not verify focus, image quality or every camera module.</p>
          <button class="btn secondary" id="test-cam" ${s.scanMode === "second_device" ? "hidden" : ""}>Check rear camera access</button>
          <p id="cam-status" aria-live="polite"></p>
          <label>Upload up to ${MAX_IMAGES} photos (JPEG, PNG or WebP; max 5 MB each)
            <input type="file" id="photo-upload" accept="image/jpeg,image/png,image/webp" multiple>
          </label>
          <p>Photos selected: ${s.imagesBase64.length}/${MAX_IMAGES}</p>
          <button class="btn" id="next-symptoms">Continue</button>`;
      } else if (s.step === "symptoms") {
        body = `<h2>What issues are you noticing?</h2>
          <p>Select all that apply. Live analysis sends your selections, test observations and optional photos to Gemini. Avoid personal information.</p>
          <div class="chip-grid">${symptoms.map(sym => `
            <button class="chip ${s.symptoms.includes(sym) ? "active" : ""}" data-sym="${escapeHTML(sym)}" aria-pressed="${s.symptoms.includes(sym)}">${escapeHTML(sym)}</button>
          `).join("")}</div>
          <button class="btn" id="submit-ai" ${s.busy ? "disabled" : ""}>${s.busy ? "Analysing…" : "Generate diagnostic report"}</button><button class="btn secondary" id="sample-report">View sample report</button><p role="alert">${escapeHTML(s.error)}</p>`;
      } else if (s.step === "loading") {
        body = `<h2>Preparing your assessment…</h2><p>Reviewing your reported symptoms, available test observations and uploaded evidence.</p>`;
      } else if (s.step === "result" && result) {
        body = `<span class="badge">${s.result.sample ? "Sample report · no AI used" : `Report ${escapeHTML(s.result.reportId)}`}</span>
          <h2>${escapeHTML(result.primary_fault)}</h2>
          <div class="report-box">
            <p><strong>Assessment confidence:</strong> ${escapeHTML(result.confidence_level)} (not a calibrated probability)</p>
            <p><strong>Alternative possibility:</strong> ${escapeHTML(result.secondary_possibility)}</p>
            <p><strong>Recommended next step:</strong> ${escapeHTML(result.recommended_next_test)}</p>
            <p><strong>Customer advice:</strong> ${escapeHTML(result.customer_advice)}</p>
          </div>
          <h3>Evidence and limitations</h3>
          <ul>${(result.evidence ?? []).map(x => `<li>${escapeHTML(x)}</li>`).join("")}</ul>
          <p>${escapeHTML(result.technician_note)}</p><a href="/repairs">Compare local repair quotes</a><button class="btn secondary" id="restart">Start again</button>`;
      } else {
        body = `<h2>Unable to show the report</h2><button class="btn" id="restart">Start again</button>`;
      }

      this.shadowRoot.innerHTML = `
        <style>
          :host{display:block;max-width:560px;margin:0 auto;font:16px/1.5 system-ui,sans-serif;color:#0f172a}
          *{box-sizing:border-box}.card{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:22px;box-shadow:0 4px 20px #0000000d}
          .widget-brand{display:flex;align-items:center;gap:10px;font-weight:700;color:#0b2039}
          h2{font-size:1.35rem;margin:10px 0}h3{font-size:1rem}p{color:#475569;margin:8px 0 16px}
          label{display:block;font-weight:600;margin:14px 0}input[type=text],input[type=file]{display:block;width:100%;margin-top:7px;padding:11px;border:1px solid #cbd5e1;border-radius:9px;font:inherit}
          .btn{width:100%;border:0;border-radius:10px;padding:12px 15px;margin:6px 0;background:#0b2039;color:white;font:600 1rem system-ui;cursor:pointer}
          .btn:disabled{opacity:.6;cursor:wait}.secondary{background:#f1f5f9;color:#1e293b}.choice-row{display:flex;gap:8px}.choice-row .btn{flex:1}
          .chip-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.chip{padding:10px;text-align:left;background:white;border:1px solid #cbd5e1;border-radius:8px}
          .chip.active{border-color:#0b2039;background:#eff6ff;color:#1d4ed8}.badge{display:inline-block;background:#dcfce7;color:#166534;padding:4px 9px;border-radius:99px;font-size:.8rem;font-weight:700}
          #touch-canvas{width:100%;height:300px;border:1px solid #cbd5e1;border-radius:9px;touch-action:none}.report-box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px}
          @media(max-width:420px){.chip-grid{grid-template-columns:1fr}.choice-row{display:block}}
        </style><div class="card">${body}</div>`;
      this.bindEvents();
    }

    initTouchGrid() {
      const canvas = this.shadowRoot.getElementById("touch-canvas");
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      const cols = 6, rows = 10;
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
          ctx.fillStyle = this._touchCells.has(`${r}-${c}`) ? "#10b981" : "#e2e8f0";
          ctx.fillRect(c*cw+2,r*ch+2,cw-4,ch-4);
        }
      };
      const mark = (event) => {
        event.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left, y = event.clientY - rect.top;
        if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return;
        const c = Math.min(cols-1, Math.floor(x/rect.width*cols));
        const r = Math.min(rows-1, Math.floor(y/rect.height*rows));
        this._touchCells.add(`${r}-${c}`);
        draw();
        const pct = Math.round(this._touchCells.size/(cols*rows)*100);
        const counter = this.shadowRoot.getElementById("touch-pct");
        if (counter) counter.textContent = `${pct}%`;
        if (pct === 100 && !this._touchComplete) {
          this._touchComplete = true;
          this.state.tests.touch = {status:"observed",observations:["All 60 grid cells received pointer input; this is not a full panel validation."]};
          setTimeout(() => { if (this.isConnected && this.state.step === "touch") this.goToStep("audio"); }, 350);
        }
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

    async playSpeakerTone() {
      const status = this.shadowRoot.getElementById("audio-status");
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) throw new Error("Web Audio unavailable");
        const ctx = new Ctx();
        if (ctx.state === "suspended") await ctx.resume();
        const oscillator = ctx.createOscillator(), gain = ctx.createGain();
        oscillator.frequency.value = 880;
        gain.gain.value = 0.12;
        oscillator.connect(gain); gain.connect(ctx.destination);
        oscillator.start();
        await new Promise(resolve => setTimeout(resolve, 700));
        oscillator.stop();
        await ctx.close();
        if (status) status.textContent = "Did you hear the tone? Please record your answer above.";
      } catch {
        this.state.tests.speaker = {status:"unsupported",observations:["Browser could not play the test tone."]};
        if (status) status.textContent = "Speaker test could not run in this browser.";
      }
    }

    async runMicrophoneTest() {
      const status = this.shadowRoot.getElementById("audio-status");
      let stream;
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("Microphone API unavailable");
        stream = await navigator.mediaDevices.getUserMedia({audio:true});
        const Ctx = window.AudioContext || window.webkitAudioContext;
        const ctx = new Ctx();
        const source = ctx.createMediaStreamSource(stream), analyser = ctx.createAnalyser();
        analyser.fftSize = 512; source.connect(analyser);
        const data = new Uint8Array(analyser.fftSize);
        await new Promise(resolve => setTimeout(resolve, 1500));
        analyser.getByteTimeDomainData(data);
        const rms = Math.sqrt(data.reduce((sum,v)=>sum+(v-128)**2,0)/data.length);
        this.state.tests.microphone = {status:"observed",observations:[`Microphone input variation recorded (RMS ${rms.toFixed(1)}). This does not certify microphone quality.`]};
        await ctx.close();
        if (status) status.textContent = "Microphone input recorded. Speak during the test for a more useful sample.";
      } catch {
        this.state.tests.microphone = {status:"unsupported",observations:["Microphone permission denied or API unavailable."]};
        if (status) status.textContent = "Microphone test unavailable or permission denied.";
      } finally {
        stream?.getTracks().forEach(track => track.stop());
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
        let count = 0;
        const handler = e => {
          const a = e.accelerationIncludingGravity;
          if (a && [a.x,a.y,a.z].some(v => Number.isFinite(v))) count++;
        };
        window.addEventListener("devicemotion", handler);
        if(status) status.textContent = "Gently move the phone for 3 seconds…";
        await new Promise(resolve => setTimeout(resolve, 3000));
        window.removeEventListener("devicemotion", handler);
        this.state.tests.motion = count > 0
          ? {status:"observed",observations:[`${count} motion events received. Sensor accuracy and physical condition are not assessed.`]}
          : {status:"unsupported",observations:["No usable motion events received."]};
        if(status) status.textContent = count ? `Received ${count} motion events.` : "No motion events received.";
      } catch(e) {
        this.state.tests.motion = {status:"unsupported",observations:[e.message || "Motion permission unavailable."]};
        if(status) status.textContent = "Motion test unavailable or permission denied.";
      }
    }

    async checkCamera() {
      const status = this.shadowRoot.getElementById("cam-status");
      let stream;
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera API unavailable");
        stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}}});
        this.state.tests.camera = {status:"observed",observations:["A rear-facing camera stream was opened. Image quality, focus and all camera modules were not tested."]};
        if(status) status.textContent = "Camera stream opened successfully.";
      } catch {
        this.state.tests.camera = {status:"unsupported",observations:["Camera access unavailable or permission denied."]};
        if(status) status.textContent = "Camera access unavailable or permission denied.";
      } finally {
        stream?.getTracks().forEach(track => track.stop());
      }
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

    async handleImageUpload(fileList) {
      const files = Array.from(fileList || []);
      const remaining = MAX_IMAGES - this.state.imagesBase64.length;
      if (files.length > remaining) {
        alert(`You can upload ${remaining} more image(s). Maximum is ${MAX_IMAGES}.`);
      }
      try {
        for (const file of files.slice(0,Math.max(0,remaining))) {
          this.state.imagesBase64.push(await this.compressImage(file));
        }
        this.render();
      } catch(e) {
        alert(e.message);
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
            scanMode:this.state.scanMode,
            sensorResults:this.state.tests,
            symptoms:this.state.symptoms,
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
        this.goToStep("symptoms");
      } finally {
        clearTimeout(timeout);
      }
    }

    bindEvents() {
      const q = id => this.shadowRoot.getElementById(id);
      q("start-on-device")?.addEventListener("click",() => {
        this.state.deviceModel = q("model-input").value.trim() || "Unknown device";
        this.state.scanMode = "on_device"; this.goToStep("touch");
      });
      q("start-second-device")?.addEventListener("click",() => {
        this.state.deviceModel = q("model-input").value.trim() || "Unknown device";
        this.state.scanMode = "second_device"; this.goToStep("camera_photos");
      });
      q("skip-touch")?.addEventListener("click",() => {
        this.state.tests.touch = {status:"not_tested",observations:["User skipped the touchscreen test."]};
        this.goToStep("audio");
      });
      q("play-tone")?.addEventListener("click",() => this.playSpeakerTone());
      q("speaker-ok")?.addEventListener("click",() => {
        this.state.tests.speaker = {status:"customer_confirmed",observations:["Customer reported hearing the test tone clearly."]};
      });
      q("speaker-bad")?.addEventListener("click",() => {
        this.state.tests.speaker = {status:"customer_reported_issue",observations:["Customer reported no or distorted test tone."]};
      });
      q("mic-test")?.addEventListener("click",() => this.runMicrophoneTest());
      q("skip-audio")?.addEventListener("click",() => this.goToStep("motion"));
      q("run-motion")?.addEventListener("click",() => this.runMotionTest());
      q("skip-motion")?.addEventListener("click",() => this.goToStep("camera_photos"));
      q("test-cam")?.addEventListener("click",() => this.checkCamera());
      q("photo-upload")?.addEventListener("change",e => this.handleImageUpload(e.target.files));
      q("next-symptoms")?.addEventListener("click",() => this.goToStep("symptoms"));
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
