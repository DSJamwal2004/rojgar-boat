import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Briefcase, CalendarDays, Languages, Send, ShieldAlert, Star, CheckCircle2, ArrowLeft } from "lucide-react";
import { Avatar, AvailabilityPill, CategoryBadge, PlaceLine, Rating, EmptyState } from "../components/ui";
import { BoatLoader } from "../components/Brand";
import QuickRequest from "../components/QuickRequest";
import ReportButton from "../components/ReportButton";
import { api, assetUrl } from "../lib/api";
import { useLang } from "../lib/i18n";
import { DAYS, money, place, timeAgo } from "../lib/format";

export default function WorkerPublic() {
  const { id } = useParams();
  const { t } = useLang();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    api(`/workers/${id}`).then(setData).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div className="container-page py-16"><EmptyState icon="🧭" title="Worker not found" action={<Link to="/find" className="btn-customer">Find other workers</Link>}>{error}</EmptyState></div>;
  if (!data) return <BoatLoader />;
  const w = data.worker;

  return (
    <div className="pb-12">
      <div className="h-36 bg-gradient-to-r from-sea-300 via-ocean-300 to-sun-200 sm:h-44" aria-hidden="true" />
      <div className="container-page -mt-20">
        <Link to="/find" className="mb-3 inline-flex items-center gap-1 rounded-xl bg-white/80 px-3 py-1.5 font-semibold text-ink-700 backdrop-blur hover:bg-white"><ArrowLeft size={16} /> All workers</Link>
        <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="space-y-6">
            <section className="card p-6 animate-rise">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <Avatar name={w.name} url={w.profilePhotoUrl} size={104} className="ring-4 ring-white shadow-card" />
                <div className="min-w-0 flex-1">
                  <h1 className="text-3xl font-extrabold">{w.name}</h1>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <Rating avg={w.ratingAvg} count={w.ratingCount} />
                    <AvailabilityPill status={w.availability.status} />
                    {w.completedJobs > 0 && <span className="chip bg-sea-50 text-sea-800"><CheckCircle2 size={15} /> {w.completedJobs} job{w.completedJobs > 1 ? "s" : ""} done here</span>}
                  </div>
                  <div className="mt-2"><PlaceLine text={place(w)} /></div>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">{w.services.map((s) => <CategoryBadge key={s} k={s} />)}</div>
              {w.bio && <p className="mt-5 whitespace-pre-line text-[1.05rem] text-ink-800">{w.bio}</p>}
            </section>

            <section className="grid gap-4 sm:grid-cols-3">
              <div className="card p-5"><div className="flex items-center gap-2 text-ink-600"><Briefcase size={18} /> Experience</div><div className="mt-1 font-display text-2xl font-bold">{w.experienceYears ? `${w.experienceYears} ${t("c.years")}` : "Starter"}</div></div>
              <div className="card p-5"><div className="flex items-center gap-2 text-ink-600">₹ Usual charge</div><div className="mt-1 font-display text-2xl font-bold">{w.charge ? money(w.charge, t) : "Ask"}</div><div className="text-xs text-ink-500">Final price is agreed with the worker</div></div>
              <div className="card p-5"><div className="flex items-center gap-2 text-ink-600"><Languages size={18} /> Speaks</div><div className="mt-1 font-display text-lg font-bold">{w.languages.length ? w.languages.join(", ") : "—"}</div></div>
            </section>

            {w.skills.length > 0 && (
              <section className="card p-6">
                <h2 className="text-xl font-bold">Skills</h2>
                <div className="mt-3 flex flex-wrap gap-2">{w.skills.map((s) => <span key={s} className="chip bg-sand-100 text-ink-800">{s}</span>)}</div>
              </section>
            )}

            {w.workPhotos.length > 0 && (
              <section className="card p-6">
                <h2 className="text-xl font-bold">Work photos</h2>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {w.workPhotos.map((u) => <img key={u} src={assetUrl(u)} alt="Work sample" loading="lazy" className="aspect-square w-full rounded-2xl object-cover transition hover:scale-[1.03]" />)}
                </div>
              </section>
            )}

            <section className="card p-6">
              <h2 className="flex items-center gap-2 text-xl font-bold"><Star size={20} className="fill-sun-400 text-sun-500" /> Reviews</h2>
              {data.reviews.length === 0 ? (
                <p className="mt-2 text-ink-600">No reviews yet. {w.name.split(" ")[0]} is new here — reviews appear only after real completed jobs.</p>
              ) : (
                <ul className="mt-3 divide-y divide-ink-900/5">
                  {data.reviews.map((r) => (
                    <li key={r.id} className="py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sun-500" aria-label={`${r.rating} stars`}>{"★".repeat(r.rating)}<span className="text-slate-300">{"★".repeat(5 - r.rating)}</span></span>
                        <span className="font-semibold">{r.customerName}</span>
                        <span className="text-sm text-ink-500">{timeAgo(r.createdAt)}</span>
                      </div>
                      {r.comment && <p className="mt-1 text-ink-800">{r.comment}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
            <div className="card p-6">
              <h2 className="text-xl font-bold">Hire {w.name.split(" ")[0]}</h2>
              <p className="mt-1 text-ink-600">Send a request with what you need. {w.name.split(" ")[0]} can accept, decline or chat with you first.</p>
              <div className="mt-4 rounded-2xl bg-sand-100 p-4">
                <div className="flex items-center gap-2 font-semibold"><CalendarDays size={18} /> Usually works</div>
                <div className="mt-2 flex gap-1">
                  {DAYS.map((d, i) => (
                    <span key={d} className={`flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold ${w.availability.days.includes(i) ? "bg-sea-500 text-white" : "bg-white text-ink-500"}`}>{d.slice(0, 2)}</span>
                  ))}
                </div>
                {w.availability.note && <p className="mt-2 text-sm text-ink-600">{w.availability.note}</p>}
              </div>
              <button className="btn-customer mt-4 w-full" onClick={() => setRequesting(true)} disabled={w.availability.status === "away"}>
                <Send size={18} /> {t("c.sendRequest")}
              </button>
              {w.availability.status === "away" && <p className="mt-2 text-sm text-ink-600">Not taking work right now.</p>}
            </div>
            <div className="rounded-3xl border border-sun-200 bg-sun-50 p-5 text-sm text-ink-800">
              <div className="flex items-center gap-2 font-semibold"><ShieldAlert size={18} className="text-sun-600" /> Stay safe</div>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>Phone numbers are shared only after the job is agreed.</li>
                <li>Agree the work and price before it starts.</li>
                <li>Never pay large advances.</li>
              </ul>
            </div>
            <div className="text-center"><ReportButton targetType="worker" targetId={w.id} label="Report this profile" /></div>
          </aside>
        </div>
      </div>
      {requesting && <QuickRequest worker={w} onClose={() => setRequesting(false)} />}
    </div>
  );
}
