import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, X, LocateFixed, Sparkles } from "lucide-react";
import WorkerCard from "../components/WorkerCard";
import QuickRequest from "../components/QuickRequest";
import { EmptyState, SkeletonCard, Alert } from "../components/ui";
import { CATEGORIES, CAT, catName } from "../lib/categories";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useLang } from "../lib/i18n";

const RADII = [["", "Any distance"], ["3", "Within 3 km"], ["5", "Within 5 km"], ["10", "Within 10 km"], ["25", "Within 25 km"]];

export default function FindWorkers() {
  const { user, role } = useAuth();
  const { t, lang } = useLang();
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [target, setTarget] = useState(null);
  const [q, setQ] = useState(params.get("q") || "");
  const [gps, setGps] = useState(null);
  const chipsRef = useRef(null);

  // Default the location to the logged-in customer's own place.
  const query = useMemo(() => {
    const o = Object.fromEntries(params.entries());
    if (!o.city && !o.pincode && user && role === "customer") {
      if (user.city) o.city = user.city;
      if (user.pincode) o.pincode = user.pincode;
    }
    if (gps) Object.assign(o, gps);
    return o;
  }, [params, user, role, gps]);

  useEffect(() => {
    const ctrl = new AbortController();
    setLoading(true);
    setError("");
    api("/workers/search", { query: { ...query, limit: 12 }, signal: ctrl.signal })
      .then((d) => setData(d))
      .catch((e) => e.name !== "AbortError" && setError(e.message))
      .finally(() => setLoading(false));
    return () => ctrl.abort();
  }, [query]);

  const update = (patch) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === "" || v === undefined || v === null || v === false) next.delete(k);
      else next.set(k, v);
    }
    if (!("page" in patch)) next.delete("page");
    setParams(next, { replace: true });
  };

  const category = params.get("category") || "";
  const page = Number(params.get("page") || 1);
  const interpreted = !category && data?.interpretedCategory;

  const useGps = () => {
    navigator.geolocation?.getCurrentPosition(
      (p) => setGps({ lat: p.coords.latitude.toFixed(4), lng: p.coords.longitude.toFixed(4) }),
      () => setError("Location permission was not given. Type your city or PIN code instead."),
      { timeout: 10000 }
    );
  };

  return (
    <div className="pb-10">
      <section className="bg-gradient-to-b from-sea-50 to-sand-50 pb-6 pt-8">
        <div className="container-page">
          <h1 className="text-3xl font-extrabold sm:text-4xl">{category ? `${catName(category, lang)} near you` : t("nav.find")}</h1>
          <p className="mt-1 text-ink-600">Workers are sorted by how well they fit — distance, availability, skills and price. New workers get a fair chance.</p>

          <form
            role="search"
            className="mt-5 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              update({ q: q.trim(), category: "" });
            }}
          >
            <div className="flex flex-1 items-center gap-2 rounded-2xl border-2 border-ink-900/10 bg-white px-3 focus-within:border-ocean-400">
              <Search size={20} className="text-ink-500" aria-hidden="true" />
              <label htmlFor="fw-q" className="sr-only">Search</label>
              <input id="fw-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Describe the job or a name…" className="min-h-[50px] min-w-0 flex-1 bg-transparent outline-none" />
              {q && <button type="button" aria-label="Clear search" onClick={() => { setQ(""); update({ q: "" }); }} className="p-1 text-ink-500"><X size={18} /></button>}
            </div>
            <button className="btn-customer">Search</button>
            <button type="button" onClick={() => setShowFilters((s) => !s)} className="btn-ghost px-3 md:hidden" aria-expanded={showFilters} aria-label="Filters"><SlidersHorizontal size={20} /></button>
          </form>

          {/* Category chips */}
          <div ref={chipsRef} className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
            <button onClick={() => update({ category: "" })} className={`chip min-h-[42px] shrink-0 border-2 px-4 ${!category ? "border-ink-900 bg-ink-900 text-white" : "border-ink-900/10 bg-white"}`}>All</button>
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                onClick={() => update({ category: category === c.key ? "" : c.key, q: "" })}
                aria-pressed={category === c.key}
                className={`chip min-h-[42px] shrink-0 border-2 px-4 transition ${category === c.key ? "text-white shadow" : "border-ink-900/10 bg-white hover:border-ink-900/25"}`}
                style={category === c.key ? { background: c.color, borderColor: c.color } : undefined}
              >
                <c.Icon size={16} style={category === c.key ? undefined : { color: c.color }} /> {lang === "hi" ? c.nameHi : c.name}
              </button>
            ))}
          </div>

          {/* Filters */}
          <div className={`${showFilters ? "grid" : "hidden"} mt-3 gap-3 rounded-3xl bg-white p-4 shadow-card md:grid md:grid-cols-5 md:items-end`}>
            <div>
              <label htmlFor="fw-city" className="label text-sm">City</label>
              <input id="fw-city" className="input" defaultValue={query.city || ""} onBlur={(e) => update({ city: e.target.value.trim() })} placeholder="e.g. Pune" />
            </div>
            <div>
              <label htmlFor="fw-pin" className="label text-sm">PIN code</label>
              <input id="fw-pin" className="input" inputMode="numeric" maxLength={6} defaultValue={query.pincode || ""} onBlur={(e) => update({ pincode: /^[1-9]\d{5}$/.test(e.target.value) ? e.target.value : "" })} />
            </div>
            <div>
              <label htmlFor="fw-radius" className="label text-sm">Distance</label>
              <select id="fw-radius" className="input" value={params.get("radius") || ""} onChange={(e) => update({ radius: e.target.value })}>
                {RADII.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="fw-budget" className="label text-sm">Budget ₹/day</label>
              <input id="fw-budget" className="input" inputMode="numeric" defaultValue={params.get("budget") || ""} onBlur={(e) => update({ budget: e.target.value.replace(/\D/g, ""), budgetUnit: e.target.value ? "day" : "" })} placeholder="any" />
            </div>
            <div className="flex flex-col gap-2">
              <label className="flex min-h-[44px] items-center gap-2 font-semibold">
                <input type="checkbox" className="h-5 w-5 accent-sea-500" checked={params.get("availableOnly") === "true"} onChange={(e) => update({ availableOnly: e.target.checked ? "true" : "" })} />
                Available now
              </label>
              <button type="button" onClick={useGps} className="btn-soft btn-sm"><LocateFixed size={16} /> {gps ? "Using your location" : "Near me"}</button>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page mt-6">
        {interpreted && (
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-ocean-50 px-4 py-3 text-ocean-900 animate-rise">
            <Sparkles size={18} /> We think you need a <b>{CAT[interpreted]?.name}</b>.
            <button className="font-semibold underline" onClick={() => update({ category: interpreted, q: "" })}>Show only {CAT[interpreted]?.name.toLowerCase()}s</button>
            {role === "customer" && <Link to={`/post?text=${encodeURIComponent(params.get("q") || "")}`} className="font-semibold underline">Post this as a job</Link>}
          </div>
        )}
        <Alert>{error}</Alert>
        {loading && !data ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}</div>
        ) : data && data.items.length === 0 ? (
          <EmptyState icon="🔍" title="No workers found here yet" action={role === "customer" ? <Link to="/post" className="btn-customer">Post your job — workers will come to you</Link> : <Link to="/join/customer" className="btn-customer">Post a job for free</Link>}>
            Try a bigger distance, a nearby city, or remove some filters. You can also post your job and let workers respond.
          </EmptyState>
        ) : data ? (
          <>
            <p className="mb-3 text-ink-600" aria-live="polite">{data.total} worker{data.total === 1 ? "" : "s"} found</p>
            <div className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 transition-opacity ${loading ? "opacity-60" : ""}`}>
              {data.items.map((it, i) => (
                <div key={it.worker.id} className="animate-rise" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
                  <WorkerCard worker={it.worker} match={it.match} onRequest={setTarget} />
                </div>
              ))}
            </div>
            {data.pages > 1 && (
              <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Pages">
                <button className="btn-ghost btn-sm" disabled={page <= 1} onClick={() => update({ page: page - 1 })}>← Previous</button>
                <span className="font-display font-semibold">Page {page} of {data.pages}</span>
                <button className="btn-ghost btn-sm" disabled={page >= data.pages} onClick={() => update({ page: page + 1 })}>Next →</button>
              </nav>
            )}
          </>
        ) : null}
      </div>
      {target && <QuickRequest worker={target} defaultCategory={category || interpreted} defaults={{ city: query.city, pincode: query.pincode }} onClose={() => setTarget(null)} />}
    </div>
  );
}
