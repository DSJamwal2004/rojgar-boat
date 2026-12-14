import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Star, BadgeCheck, X, MapPin } from "lucide-react";
import { useLang } from "../lib/i18n";
import { CAT, catName } from "../lib/categories";
import { assetUrl } from "../lib/api";

// ---------- Status pills ----------
const REQ_STYLE = {
  open: "bg-ocean-50 text-ocean-800 ring-ocean-200",
  assigned: "bg-sea-50 text-sea-800 ring-sea-200",
  in_progress: "bg-sun-50 text-sun-700 ring-sun-200",
  completed: "bg-sea-100 text-sea-800 ring-sea-300",
  cancelled: "bg-slate-100 text-slate-600 ring-slate-200",
  disputed: "bg-coral-50 text-coral-800 ring-coral-200",
  invited: "bg-sun-50 text-sun-700 ring-sun-200",
  interested: "bg-ocean-50 text-ocean-800 ring-ocean-200",
  accepted: "bg-sea-50 text-sea-800 ring-sea-200",
  declined: "bg-slate-100 text-slate-600 ring-slate-200",
  not_selected: "bg-slate-100 text-slate-600 ring-slate-200",
  withdrawn: "bg-slate-100 text-slate-600 ring-slate-200",
};
const LIVE = ["open", "in_progress", "invited", "interested"];

export function StatusPill({ status, kind = "st" }) {
  const { t } = useLang();
  return (
    <span className={`chip ring-1 ${REQ_STYLE[status] || "bg-slate-100 text-slate-700 ring-slate-200"}`}>
      <span className="relative flex h-2 w-2">
        {LIVE.includes(status) && <span className="absolute inline-flex h-full w-full rounded-full bg-current opacity-60 animate-ping2" />}
        <span className="relative inline-flex h-2 w-2 rounded-full bg-current" />
      </span>
      {t(`${kind}.${status}`)}
    </span>
  );
}

const AV_STYLE = { available: "bg-sea-50 text-sea-800 ring-sea-200", busy: "bg-sun-50 text-sun-700 ring-sun-200", away: "bg-slate-100 text-slate-600 ring-slate-200" };
export function AvailabilityPill({ status = "available" }) {
  const { t } = useLang();
  return (
    <span className={`chip ring-1 ${AV_STYLE[status]}`}>
      <span className="relative flex h-2 w-2">
        {status === "available" && <span className="absolute inline-flex h-full w-full rounded-full bg-sea-500 opacity-60 animate-ping2" />}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${status === "available" ? "bg-sea-500" : status === "busy" ? "bg-sun-500" : "bg-slate-400"}`} />
      </span>
      {t(`av.${status}`)}
    </span>
  );
}

// ---------- Avatar ----------
const AV_BG = ["#0ea5e9", "#10b981", "#ff6b5b", "#f59e0b", "#8b5cf6", "#ec4899", "#14b8a6"];
export function Avatar({ name = "", url, size = 56, className = "" }) {
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((s) => s[0]).join("").toUpperCase();
  const bg = AV_BG[(name.charCodeAt(0) || 0) % AV_BG.length];
  const [broken, setBroken] = useState(false);
  if (url && !broken) {
    return <img src={assetUrl(url)} alt="" width={size} height={size} loading="lazy" onError={() => setBroken(true)} className={`rounded-2xl object-cover ${className}`} style={{ width: size, height: size }} />;
  }
  return (
    <span aria-hidden="true" className={`inline-flex items-center justify-center rounded-2xl font-display font-bold text-white ${className}`} style={{ width: size, height: size, background: bg, fontSize: size * 0.38 }}>
      {initials || "?"}
    </span>
  );
}

// ---------- Rating ----------
export function Rating({ avg, count, compact = false }) {
  const { t } = useLang();
  if (!count) return <span className="chip bg-sun-50 text-sun-700 ring-1 ring-sun-200">✨ {t("c.new")}</span>;
  return (
    <span className="inline-flex items-center gap-1 text-[0.95rem] font-semibold text-ink-800" aria-label={`${avg} out of 5 from ${count} review${count === 1 ? "" : "s"}`}>
      <Star size={16} className="fill-sun-400 text-sun-500" />
      {avg}
      {!compact && <span className="font-normal text-ink-600">({count} {t(count === 1 ? "c.review" : "c.reviews")})</span>}
    </span>
  );
}

export function StarInput({ value, onChange }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => onChange(n)} className="rounded-lg p-1 transition hover:scale-110">
          <Star size={34} className={n <= value ? "fill-sun-400 text-sun-500" : "text-slate-300"} />
        </button>
      ))}
    </div>
  );
}

// ---------- Category badge ----------
export function CategoryBadge({ k, size = "md" }) {
  const { lang } = useLang();
  const c = CAT[k];
  if (!c) return null;
  const Icon = c.Icon;
  return (
    <span className={`chip ${size === "sm" ? "text-[0.8rem] px-2.5 py-0.5" : ""}`} style={{ background: c.color + "1a", color: c.color }}>
      <Icon size={size === "sm" ? 13 : 15} /> <span className="text-ink-800">{catName(k, lang)}</span>
    </span>
  );
}

export function PlaceLine({ text, distance, approx }) {
  const { t } = useLang();
  if (!text && distance == null) return null;
  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-x-1 text-ink-600">
      <MapPin size={15} className="shrink-0 text-coral-500" />
      <span className="min-w-0 truncate">{text}</span>
      {distance != null && (
        <span className="whitespace-nowrap font-semibold text-ink-800">
          · {approx ? `${t("c.approx")} ` : ""}{distance >= 20 ? Math.round(distance) : distance} {t("c.km")}
        </span>
      )}
    </span>
  );
}

// ---------- Empty / error ----------
export function EmptyState({ icon = "⛵", title, children, action }) {
  return (
    <div className="card mx-auto max-w-lg px-6 py-12 text-center animate-pop">
      <div className="mb-3 text-5xl" aria-hidden="true">{icon}</div>
      <h3 className="text-xl font-bold">{title}</h3>
      {children && <p className="mt-2 text-ink-600">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Alert({ kind = "error", children }) {
  if (!children) return null;
  const s = kind === "error" ? "bg-coral-50 text-coral-800 border-coral-200" : kind === "ok" ? "bg-sea-50 text-sea-800 border-sea-200" : "bg-ocean-50 text-ocean-800 border-ocean-200";
  return <div role={kind === "error" ? "alert" : "status"} className={`rounded-2xl border px-4 py-3 text-[0.98rem] ${s}`}>{children}</div>;
}

export function SkeletonCard() {
  return (
    <div className="card p-5" aria-hidden="true">
      <div className="flex gap-4">
        <div className="skeleton h-16 w-16" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-5 w-2/3" />
          <div className="skeleton h-4 w-1/2" />
          <div className="skeleton h-4 w-1/3" />
        </div>
      </div>
      <div className="skeleton mt-5 h-11 w-full" />
    </div>
  );
}

// ---------- Form bits ----------
export function Field({ label, hint, error, optional, children, id }) {
  const { t } = useLang();
  return (
    <div>
      {label && (
        <label htmlFor={id} className="label">
          {label} {optional && <span className="font-body text-sm font-normal text-ink-500">({t("c.optional")})</span>}
        </label>
      )}
      {children}
      {error ? <p className="mt-1 text-sm font-medium text-coral-700">{error}</p> : hint ? <p className="hint">{hint}</p> : null}
    </div>
  );
}

export function ChipToggle({ selected, onClick, children, color }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`chip min-h-[42px] border-2 px-4 text-[0.98rem] transition active:scale-95 ${
        selected ? "border-transparent text-white shadow-sm" : "border-ink-900/10 bg-white text-ink-800 hover:border-ink-900/25"
      }`}
      style={selected ? { background: color || "#0ea5e9" } : undefined}
    >
      {selected && <BadgeCheck size={16} />}
      {children}
    </button>
  );
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-2xl bg-sand-100 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`min-h-[42px] rounded-xl px-4 font-display font-semibold transition ${value === o.value ? "bg-white text-ink-900 shadow" : "text-ink-600 hover:text-ink-900"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ---------- Reveal on scroll ----------
export function Reveal({ as: Tag = "div", delay = 0, className = "", children, ...rest }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setVisible(true); return undefined; }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`reveal ${visible ? "is-visible" : ""} ${className}`} style={{ transitionDelay: `${delay}ms` }} {...rest}>
      {children}
    </Tag>
  );
}

// ---------- Modal ----------
export function Modal({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-900/40 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className="max-h-[92vh] w-full overflow-y-auto rounded-t-4xl bg-white p-6 shadow-lift animate-rise sm:max-w-lg sm:rounded-4xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-2xl font-bold">{title}</h2>
          <button onClick={onClose} className="rounded-xl p-2 text-ink-600 hover:bg-sand-100" aria-label="Close">
            <X size={22} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}
