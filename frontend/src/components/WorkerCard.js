import { useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, ChevronDown, Info, Send } from "lucide-react";
import { Avatar, AvailabilityPill, CategoryBadge, PlaceLine, Rating } from "./ui";
import { useLang } from "../lib/i18n";
import { money, place, reasonText } from "../lib/format";

export default function WorkerCard({ worker: w, match, onRequest, highlight }) {
  const { t } = useLang();
  const [why, setWhy] = useState(false);
  const reasons = (match?.reasons || []).map(reasonText).filter(Boolean);
  return (
    <article className={`card card-hover group relative flex flex-col overflow-hidden ${highlight ? "ring-2 ring-sea-400" : ""}`}>
      <div className="h-1.5 w-full bg-gradient-to-r from-ocean-400 via-sea-400 to-sun-300 opacity-0 transition group-hover:opacity-100" aria-hidden="true" />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex gap-4">
          <Avatar name={w.name} url={w.profilePhotoUrl} size={64} className="transition duration-300 group-hover:rotate-[-3deg] group-hover:scale-105" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 className="truncate text-xl font-bold">{w.name}</h3>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Rating avg={w.ratingAvg} count={w.ratingCount} compact />
              <AvailabilityPill status={w.availability?.status} />
            </div>
            <div className="mt-1.5 text-[0.95rem]">
              <PlaceLine text={place(w)} distance={match?.distanceKm} approx={match?.distanceApprox} />
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {w.services.slice(0, 3).map((s) => <CategoryBadge key={s} k={s} size="sm" />)}
        </div>
        {w.skills?.length > 0 && <p className="mt-2 line-clamp-1 text-sm text-ink-600">{w.skills.join(" · ")}</p>}

        <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-2xl bg-sand-100 px-3 py-2">
            <div className="text-ink-500">Charges</div>
            <div className="font-display text-lg font-bold text-ink-900">{w.charge ? money(w.charge, t) : "Ask"}</div>
          </div>
          <div className="rounded-2xl bg-sand-100 px-3 py-2">
            <div className="flex items-center gap-1 text-ink-500"><Briefcase size={14} /> Experience</div>
            <div className="font-display text-lg font-bold text-ink-900">{w.experienceYears ? `${w.experienceYears} ${t("c.years")}` : "Starter"}</div>
          </div>
        </div>

        {reasons.length > 0 && (
          <div className="mt-3">
            <button type="button" onClick={() => setWhy((x) => !x)} className="inline-flex items-center gap-1 text-sm font-semibold text-ocean-700 hover:text-ocean-800" aria-expanded={why}>
              <Info size={15} /> {t("why")} {match?.score != null && <span className="rounded-full bg-ocean-50 px-2 text-xs">{match.score}/100</span>}
              <ChevronDown size={15} className={`transition ${why ? "rotate-180" : ""}`} />
            </button>
            {why && (
              <ul className="mt-2 space-y-1 text-sm text-ink-700 animate-rise">
                {reasons.map((r, i) => <li key={i} className="flex gap-2"><span className="text-sea-500">✓</span>{r}</li>)}
              </ul>
            )}
          </div>
        )}

        <div className="mt-auto flex gap-2 pt-5">
          <Link to={`/workers/${w.id}`} className="btn-ghost btn-sm flex-1">{t("c.viewProfile")}</Link>
          <button type="button" onClick={() => onRequest(w)} className="btn-customer btn-sm flex-1" disabled={w.availability?.status === "away"}>
            <Send size={16} /> {t("c.sendRequest")}
          </button>
        </div>
      </div>
    </article>
  );
}
