import Link from "next/link";
import { ArrowRight, Cloud, ShieldCheck, Droplets, Smartphone, LifeBuoy } from "lucide-react";
import { publicMetadata } from "@/lib/public-seo";

export const metadata = publicMetadata("/device-care/guides");

const cards = [
  { icon: Cloud, title: "Back up your memories", href: "#backups", text: "Check that photos, messages and important files have a recent copy." },
  { icon: ShieldCheck, title: "Keep your phone secure", href: "#security", text: "Protect your accounts and keep apps and software up to date." },
  { icon: Droplets, title: "Act quickly after a spill", href: "#liquid", text: "Know what to do — and what not to do — if your phone gets wet." },
  { icon: LifeBuoy, title: "Recover your data", href: "#recovery", text: "Explore backup and repair options if a phone will not start." },
];

export default function DeviceCareGuides() {
  return <>
    <section className="bg-ink py-10 text-white sm:py-14">
      <div className="container-page max-w-5xl">
        <p className="text-sm font-black uppercase tracking-widest text-emerald-300">OneARB Tech Device Care</p>
        <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">Keep your phone. Protect your data.</h1>
        <p className="mt-4 max-w-2xl text-lg leading-7 text-slate-200">Simple steps to protect your device, create reliable backups and know what to do when things go wrong.</p>
        <Link href="/device-care?intent=recovery#fixsnap-check" className="button-primary mt-6">Get data recovery guidance <ArrowRight size={18}/></Link>
      </div>
    </section>
    <div className="container-page max-w-5xl py-8">
      <nav aria-label="Device care topics" className="grid gap-3 sm:grid-cols-2">
        {cards.map(({icon: Icon,title,href,text})=><a href={href} key={href} className="card flex gap-3 p-5 hover:border-green"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-mint text-emerald-800"><Icon size={22}/></span><div><h2 className="font-black">{title}</h2><p className="mt-1 text-sm text-slate-600">{text}</p></div></a>)}
      </nav>
      <section id="backups" className="scroll-mt-24 py-9">
        <h2 className="section-title">Backups: protect what you cannot replace</h2>
        <p className="mt-2 text-slate-600">Enable regular automatic backups, then check the date of the last successful backup and that you can access the account. Keep a separate protected copy of irreplaceable files. A backup or sync service may not include everything.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <article className="card"><h3 className="text-lg font-black">iPhone</h3><p className="mt-2">Open Settings, tap your name, then iCloud and iCloud Backup. Enable automatic backup and check its last completion date. Check iCloud Photos separately, or use an encrypted computer backup and keep its password safe.</p><a className="mt-3 inline-block font-bold underline" href="https://support.apple.com/en-gb/108366">Apple backup instructions</a> · <a className="font-bold underline" href="https://support.apple.com/en-gb/118105">Restore a backup</a></article>
          <article className="card"><h3 className="text-lg font-black">Android</h3><p className="mt-2">In Settings, search for Backup and review your Google or manufacturer backup. Check photos and videos separately in Google Photos, and check app-specific backups such as messaging apps.</p><a className="mt-3 inline-block font-bold underline" href="https://support.google.com/googleone/answer/9149304">Google backup instructions</a> · <a className="font-bold underline" href="https://support.google.com/android/answer/6193424">Restore to a new phone</a></article>
        </div>
        <p className="mt-4 rounded-xl bg-mint p-4 text-sm"><strong>Monthly check:</strong> Confirm the latest backup completed, check storage space, ensure you can access the account and verify important files are actually accessible. Back up again before a repair or upgrade.</p>
      </section>
      <section id="security" className="scroll-mt-24 border-t border-slate-200 py-9">
        <h2 className="section-title">Keep your phone and accounts secure</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {["Use a strong screen passcode and a short automatic lock time; enable biometric unlocking where supported.","Enable automatic operating system and app updates. Replace unsupported devices when security updates stop.","Use unique passwords or passkeys, and enable two-step verification on important accounts. Store recovery codes securely.","Download apps from trusted stores; review camera, microphone, location and contact permissions.","Avoid unexpected links, payment requests and messages asking for verification codes. Contact the organisation through its official channel.","Enable Find My or Find Hub if supported, and regularly check that account recovery information is up to date."].map(item=><li key={item} className="rounded-xl border border-slate-200 bg-white p-4">{item}</li>)}
        </ul>
        <p className="mt-3 text-sm"><a className="font-bold underline" href="https://www.ncsc.gov.uk/sites/default/files/documents/NCSC-Top-tips-stay-secure-online.pdf">UK National Cyber Security Centre guidance</a></p>
      </section>
      <section id="liquid" className="scroll-mt-24 border-t border-slate-200 py-9">
        <h2 className="section-title">What to do if your phone gets wet</h2>
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-5"><h3 className="font-black text-amber-950">Stop charging and testing</h3><p className="mt-2 text-amber-950">Disconnect cables if it is safe. Turn off the phone if you can do so safely, wipe exterior moisture with a soft cloth and leave it at room temperature with airflow. Do not charge until completely dry and safe to use. If it is unusually hot, swollen, damaged or submerged, seek professional advice rather than repeatedly trying to switch it on.</p></div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <article className="card"><h3 className="font-black">Avoid these common mistakes</h3><ul className="mt-2 list-disc space-y-2 pl-5"><li>Do not use rice, a hairdryer, compressed air or direct heat.</li><li>Do not insert cotton buds or tools into the charging port.</li><li>Do not override liquid alerts to charge or open the phone yourself.</li></ul></article>
          <article className="card"><h3 className="font-black">Protect your data</h3><p className="mt-2">If the phone will not start, use another device to check backups and contact a repair specialist. Explain how much the data matters before approving a repair. Water resistance can decline over time; it is not a guarantee against liquid damage.</p><Link href="/device-care?intent=recovery#fixsnap-check" className="button-dark mt-4">Start recovery assessment</Link></article>
        </div>
        <p className="mt-4 text-sm">Manufacturer guidance: <a className="font-bold underline" href="https://support.apple.com/en-gb/102643">Apple liquid alerts</a> · <a className="font-bold underline" href="https://support.google.com/pixelphone/answer/7533279">Google Pixel water damage</a>.</p>
      </section>
      <section id="recovery" className="scroll-mt-24 border-t border-slate-200 py-9">
        <h2 className="section-title">Phone not turning on? Start with data recovery</h2>
        <p className="mt-3 text-slate-700">Check previously backed-up photos at <a className="font-bold underline" href="https://photos.google.com/">Google Photos</a> or <a className="font-bold underline" href="https://www.icloud.com/">iCloud</a> on a trusted device. If data is missing, request an assessment of the original phone. Encryption and hardware damage may make recovery impossible; no software can guarantee it.</p>
        <p className="mt-3 rounded-xl bg-cloud p-4"><strong>Do not erase the affected device.</strong> Discuss possible data loss before any reset, firmware installation or main board replacement. Never share account passwords with OneARB Tech.</p>
        <Link href="/device-care?intent=recovery#fixsnap-check" className="button-primary mt-5">Start FixSnap data recovery assessment <ArrowRight size={18}/></Link>
        <Link href="/cities/norwich" className="button-outline mt-3 sm:ml-3">Find a local repair shop</Link>
      </section>
      <section id="everyday" className="scroll-mt-24 border-t border-slate-200 py-9">
        <h2 className="section-title">Everyday device care</h2>
        <div className="mt-4 flex items-start gap-3 rounded-xl bg-mint p-5"><Smartphone className="shrink-0 text-emerald-800"/><p>Use a protective case and screen protector, compatible undamaged charging equipment, and avoid extreme heat or moisture. Review storage space regularly. If battery swelling, a damaged cable, unusual heat or charging warnings occur, stop charging and seek qualified assistance.</p></div>
      </section>
    </div>
  </>;
}
