import { Link } from "react-router-dom";
import { Phone, MessageCircle, IndianRupee, Users, Flag, ShieldCheck } from "lucide-react";

const TIPS = [
  [MessageCircle, "Talk before you agree", "Use the chat on each request to agree what work will be done, the time, and the price — before anyone travels."],
  [IndianRupee, "Avoid big advances", "Don't pay or ask for large advance payments. For material costs, agree and keep receipts."],
  [Phone, "Phone numbers stay private", "Numbers are shared only after a job is agreed. Never share OTPs, bank details or passwords with anyone."],
  [Users, "Meet safely", "Let a family member or friend know who is coming and when. Workers: tell someone where you are going."],
  [ShieldCheck, "No fake promises", "ROJGAR Boat does not do background checks. Look at reviews (from real completed jobs) and talk first."],
  [Flag, "Report problems", "Use 'Report' on any profile or job. In an emergency, call 112 first."],
];

export default function Safety() {
  return (
    <div className="container-page max-w-4xl py-10">
      <h1 className="text-4xl font-extrabold">Safety tips</h1>
      <p className="mt-2 text-ink-600">For customers and workers. Simple steps that prevent most problems.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {TIPS.map(([Icon, h, b]) => (
          <div key={h} className="card p-6">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-coral-50 text-coral-600"><Icon size={24} /></span>
            <h2 className="mt-3 text-xl font-bold">{h}</h2>
            <p className="mt-1 text-ink-700">{b}</p>
          </div>
        ))}
      </div>
      <p className="mt-8 text-center"><Link to="/terms" className="font-semibold text-ocean-700 underline">Read the full terms</Link></p>
    </div>
  );
}
