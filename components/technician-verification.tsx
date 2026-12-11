"use client";

const checks = [
  "Display and touch", "Charging and battery", "Camera", "Speaker and microphone",
  "Network connectivity", "OS and security update status checked",
  "Screen lock status checked with owner", "Owner account or activation lock status checked",
];

export function TechnicianVerification({ reference, device }: { reference: string; device: string }) {
  return <section className="card" aria-labelledby="technician-mode">
    <h2 id="technician-mode" className="text-2xl font-black">FixSnap technician mode</h2>
    <p className="mt-2 text-sm text-slate-700">Record bench findings and export a pre-repair or post-repair verification record. Only attest to checks you performed. The export stays on this device.</p>
    <form className="mt-4 grid gap-4" onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const phase = data.get("phase") === "post" ? "Post-repair" : "Pre-repair";
      const summary = [
        `OneARB Tech FixSnap — ${phase} verification record`,
        `Repair: ${reference}`, `Device: ${device}`,
        `Recorded: ${new Date().toISOString()}`,
        `Technician: ${String(data.get("technician")).trim()}`, "",
        ...checks.map((check, index) => `${check}: ${data.get(`check-${index}`)}`),
        "", `Notes: ${String(data.get("notes")).trim() || "None"}`, "",
        "Technician-reported evidence for the checks listed. This record does not certify the entire device, its security or its warranty.",
      ].join("\r\n");
      const url = URL.createObjectURL(new Blob([summary], { type: "text/plain;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `fixsnap-${reference}-${phase.toLowerCase()}.txt`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="font-bold">Verification phase<select name="phase" className="field mt-1"><option value="pre">Pre-repair</option><option value="post">Post-repair</option></select></label>
        <label className="font-bold">Technician name<input name="technician" className="field mt-1" required maxLength={80} /></label>
      </div>
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="mb-2 font-bold">Bench checks and device security posture</legend>
        {checks.map((check, index) => <label key={check} className="text-sm font-bold">{check}
          <select name={`check-${index}`} className="field mt-1">
            <option>Not checked</option><option>Verified as expected</option><option>Needs attention</option><option>Unsupported</option>
          </select>
        </label>)}
      </fieldset>
      <label className="font-bold">Observations and limitations<textarea name="notes" maxLength={1200} className="field mt-1 min-h-24 py-2" placeholder="Record only what you observed. Leave out passcodes and account details." /></label>
      <button className="button-outline justify-self-start">Download verification record</button>
    </form>
  </section>;
}
