// Terms carried over from the original ROJGAR Boat disclaimer, extended for the
// marketplace features (requests, messaging, reviews, reports).
const TERMS = [
  ["Platform role", "ROJGAR Boat is a technology platform that helps customers and workers find each other. We do not employ workers, we are not a contractor, and we do not guarantee that any job will be offered, done, or paid."],
  ["Agreements are between users", "Any work arrangement — what will be done, when, and for how much — is agreed directly between the customer and the worker. ROJGAR Boat is not a party to that agreement."],
  ["Payments", "ROJGAR Boat does not process or hold payments. Pay or get paid directly. Charges and budgets shown on the site are guides only."],
  ["Accurate information", "Workers must describe their skills and experience honestly and must not claim qualifications they don't have. Customers must describe the work honestly and offer fair pay and safe working conditions."],
  ["Contact details", "Phone numbers are shared only between a customer and a worker after a job is agreed. Do not misuse them."],
  ["Reviews", "Only a customer who completed a job with a worker can review them. Reviews must be honest. We may hide reviews that break these terms."],
  ["Verification", "We do not run background or identity checks. A profile on ROJGAR Boat is not an endorsement. Use your judgement and follow our safety tips."],
  ["Prohibited", "Fraud, fake jobs or profiles, illegal work, child labour, harassment, discrimination and asking for advance fees are not allowed. Accounts may be suspended."],
  ["Reports & disputes", "You can report a user or a job at any time. Our team reviews reports but cannot guarantee an outcome for disputes between users."],
  ["Your data", "We use your location, services and profile details to match customers and workers. Exact GPS coordinates are used only to calculate distance and are never shown to other users."],
  ["Age", "You must be at least 18 years old to use ROJGAR Boat."],
  ["Liability", "To the extent allowed by law, ROJGAR Boat is not liable for losses, injuries or disputes arising from work arranged through the platform."],
];

export default function Terms() {
  return (
    <div className="container-page max-w-3xl py-10">
      <h1 className="text-4xl font-extrabold">Terms & Conditions</h1>
      <p className="mt-2 text-ink-600">Plain-language summary. Please read before using ROJGAR Boat.</p>
      <ol className="mt-8 space-y-4">
        {TERMS.map(([h, body], i) => (
          <li key={h} className="card p-5">
            <h2 className="text-xl font-bold"><span className="mr-2 text-ocean-500">{i + 1}.</span>{h}</h2>
            <p className="mt-1 text-ink-700">{body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
