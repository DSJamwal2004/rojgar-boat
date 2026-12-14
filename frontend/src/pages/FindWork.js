import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import RequestCard from "../components/RequestCard";
import { EmptyState, SkeletonCard, Alert } from "../components/ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useLang } from "../lib/i18n";
import { CAT, catName } from "../lib/categories";

export default function FindWork() {
  const { user } = useAuth();
  const { t, lang } = useLang();
  const [cat, setCat] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    setData(null);
    api("/workers/me/opportunities", { query: { category: cat, page, limit: 12 } }).then(setData).catch((e) => setErr(e.message));
  }, [cat, page]);

  return (
    <div className="pb-10">
      <section className="bg-gradient-to-b from-ocean-50 to-sand-50 pb-6 pt-8">
        <div className="container-page">
          <h1 className="text-3xl font-extrabold sm:text-4xl">{t("wd.findWork")}</h1>
          <p className="mt-1 text-ink-600">Open jobs that match your work{user.city ? ` around ${user.city}` : ""}. Tap a job to see details and say you're interested.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={() => { setCat(""); setPage(1); }} className={`chip min-h-[42px] border-2 px-4 ${!cat ? "border-ink-900 bg-ink-900 text-white" : "border-ink-900/10 bg-white"}`}>All my services</button>
            {(user.services || []).map((k) => {
              const c = CAT[k];
              return (
                <button key={k} onClick={() => { setCat(k); setPage(1); }} className={`chip min-h-[42px] border-2 px-4 ${cat === k ? "text-white" : "border-ink-900/10 bg-white"}`} style={cat === k ? { background: c.color, borderColor: c.color } : undefined}>
                  <c.Icon size={16} /> {catName(k, lang)}
                </button>
              );
            })}
          </div>
        </div>
      </section>
      <div className="container-page mt-6">
        <Alert>{err}</Alert>
        {!data ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{[...Array(3)].map((_, i) => <SkeletonCard key={i} />)}</div>
        ) : data.items.length === 0 ? (
          <EmptyState icon="🌊" title="No open jobs near you right now" action={<Link to="/profile" className="btn-worker">Add more services</Link>}>
            New jobs appear here as customers post them. Keep your status "Available" so customers can also find you and send requests directly.
          </EmptyState>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {data.items.map((o, i) => (
                <div key={o.request.id} className="animate-rise" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
                  <RequestCard request={o.request} match={o.match} footer={o.myResponse && <span className="chip bg-sea-100 font-semibold text-sea-800">You responded</span>} />
                </div>
              ))}
            </div>
            {data.pages > 1 && (
              <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Pages">
                <button className="btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Previous</button>
                <span className="font-display font-semibold">Page {page} of {data.pages}</span>
                <button className="btn-ghost btn-sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next →</button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}
