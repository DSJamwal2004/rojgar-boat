import { Link } from "react-router-dom";
import { CalendarDays, Users, ChevronRight } from "lucide-react";
import { CategoryBadge, PlaceLine, StatusPill } from "./ui";
import { useLang } from "../lib/i18n";
import { money, niceDate, place, timeAgo, reasonText } from "../lib/format";
import { CAT } from "../lib/categories";

export default function RequestCard({ request: r, status, statusKind = "st", footer, match, extra, to }) {
  const { t } = useLang();
  const c = CAT[r.category];
  return (
    <Link to={to || `/requests/${r.id}`} className="card card-hover group relative block overflow-hidden p-5">
      <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: c?.color }} aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryBadge k={r.category} size="sm" />
            <StatusPill status={status || r.status} kind={statusKind} />
          </div>
          <h3 className="mt-2 text-xl font-bold leading-snug">{r.title}</h3>
          {r.description && <p className="mt-1 line-clamp-2 text-ink-600">{r.description}</p>}
        </div>
        <ChevronRight className="mt-1 shrink-0 text-ink-500 transition group-hover:translate-x-1" />
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.95rem]">
        <PlaceLine text={place(r)} distance={match?.distanceKm} approx={match?.distanceApprox} />
        {r.preferredDate && <span className="inline-flex items-center gap-1 text-ink-600"><CalendarDays size={15} /> {niceDate(r.preferredDate)}{r.timeOfDay ? ` · ${r.timeOfDay}` : ""}</span>}
        {r.workersNeeded > 1 && <span className="inline-flex items-center gap-1 text-ink-600"><Users size={15} /> {r.workersNeeded} workers</span>}
        {r.budget && <span className="font-semibold text-ink-900">{money(r.budget, t)}</span>}
      </div>
      {match?.reasons?.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {match.reasons.slice(1, 4).map((x, i) => reasonText(x) && <span key={i} className="chip bg-ocean-50 text-[0.82rem] text-ocean-800">{reasonText(x)}</span>)}
        </div>
      )}
      {extra}
      <div className="mt-3 flex items-center justify-between text-sm text-ink-500">
        <span>{r.customer?.name ? `${r.customer.name} · ` : ""}{timeAgo(r.createdAt)}</span>
        {footer}
      </div>
    </Link>
  );
}
