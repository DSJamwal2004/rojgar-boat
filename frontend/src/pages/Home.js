import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, ArrowRight, ShieldCheck, Star, Flag, Scale, MessageCircle, MapPin, ClipboardCheck, UserPlus, BellRing, IndianRupee, Hammer, HandHeart } from "lucide-react";
import { Sailboat, Sun, Waves, Clouds } from "../components/Brand";
import { Reveal, Segmented } from "../components/ui";
import { CATEGORIES } from "../lib/categories";
import { useLang } from "../lib/i18n";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";

const EXAMPLES = ["Plumber for a leaking tap", "Paint my 2BHK", "2 helpers to shift furniture", "Cook for a family function", "बिजली का काम"];

function Hero() {
  const { t } = useLang();
  const { role } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [ex, setEx] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setEx((i) => (i + 1) % EXAMPLES.length), 2800);
    return () => clearInterval(id);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    navigate(q.trim() ? `/find?q=${encodeURIComponent(q.trim())}` : "/find");
  };

  return (
    <section className="sky relative overflow-hidden pb-28 pt-10 sm:pb-36 sm:pt-16">
      <Clouds />
      <div className="absolute left-4 top-4 sm:left-10 sm:top-8"><Sun size={84} /></div>
      <div className="container-page relative">
        <div className="mx-auto max-w-3xl text-center">
          <span className="chip bg-white/80 text-ink-800 shadow-sm animate-rise">⛵ {t("home.kicker")}</span>
          <h1 className="mt-5 text-[2.35rem] font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            <span className="block animate-rise" style={{ animationDelay: "60ms" }}>{t("home.title1")}</span>
            <span className="block text-ocean-700 animate-rise" style={{ animationDelay: "140ms" }}>{t("home.title2")}</span>
            <span className="relative mt-1 inline-block animate-rise" style={{ animationDelay: "220ms" }}>
              <span className="relative z-10">{t("home.title3")}</span>
              <svg className="absolute -bottom-2 left-0 z-0 w-full" viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden="true"><path d="M2 12 Q 75 2, 150 10 T 298 8" stroke="#ff6b5b" strokeWidth="6" fill="none" strokeLinecap="round" /></svg>
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-ink-700 animate-rise" style={{ animationDelay: "300ms" }}>{t("home.sub")}</p>

          <form onSubmit={submit} role="search" className="mx-auto mt-8 flex max-w-2xl items-center gap-2 rounded-3xl bg-white p-2 shadow-lift animate-rise" style={{ animationDelay: "380ms" }}>
            <Search className="ml-3 shrink-0 text-ink-500" size={22} aria-hidden="true" />
            <label htmlFor="hero-q" className="sr-only">{t("home.searchPh")}</label>
            <input id="hero-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`${EXAMPLES[ex]}…`} className="min-h-[52px] min-w-0 flex-1 bg-transparent text-[1.08rem] outline-none placeholder:text-ink-500/70" />
            <button className="btn-primary shrink-0">{t("home.search")}</button>
          </form>
        </div>

        {/* Two doors */}
        <div className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-2">
          <Link to={role === "customer" ? "/post" : role === "worker" ? "/find" : "/find"} className="group relative overflow-hidden rounded-4xl bg-sea-500 p-6 text-white shadow-lift transition duration-300 hover:-translate-y-1 hover:bg-sea-600 animate-rise" style={{ animationDelay: "460ms" }}>
            <div className="absolute -right-6 -top-6 h-32 w-32 rounded-full bg-white/10 transition duration-500 group-hover:scale-150" aria-hidden="true" />
            <HandHeart size={36} className="mb-3" />
            <div className="font-display text-2xl font-bold">{t("home.needWorker")}</div>
            <p className="mt-1 text-white/90">{t("home.needWorkerSub")}</p>
            <ArrowRight className="mt-4 transition group-hover:translate-x-2" />
          </Link>
          <Link to={role === "worker" ? "/work" : "/join/worker"} className="group relative overflow-hidden rounded-4xl bg-ocean-500 p-6 text-white shadow-lift transition duration-300 hover:-translate-y-1 hover:bg-ocean-600 animate-rise" style={{ animationDelay: "540ms" }}>
            <div className="absolute -right-6 -top-6 h-32 w-32 rounded-full bg-white/10 transition duration-500 group-hover:scale-150" aria-hidden="true" />
            <Hammer size={36} className="mb-3" />
            <div className="font-display text-2xl font-bold">{t("home.wantWork")}</div>
            <p className="mt-1 text-white/90">{t("home.wantWorkSub")}</p>
            <ArrowRight className="mt-4 transition group-hover:translate-x-2" />
          </Link>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-10 left-0 z-10 w-full sm:bottom-14" aria-hidden="true">
        <div className="animate-drift" style={{ animationDuration: "45s" }}>
          <div className="animate-bob"><Sailboat size={96} /></div>
        </div>
      </div>
      <Waves color="#0ea5e9" />
    </section>
  );
}

function Services() {
  const { t, lang } = useLang();
  return (
    <section className="container-page mt-6" aria-labelledby="svc-h">
      <Reveal className="mb-6 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h2 id="svc-h" className="text-3xl font-extrabold sm:text-4xl">{t("home.services")}</h2>
          <p className="text-ink-600">{t("home.servicesSub")}</p>
        </div>
        <Link to="/find" className="font-display font-semibold text-ocean-700 hover:underline">See all workers →</Link>
      </Reveal>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {CATEGORIES.map((c, i) => (
          <Reveal key={c.key} delay={(i % 4) * 60}>
            <Link to={`/find?category=${c.key}`} className="group card card-hover flex h-full items-center gap-3 p-4 sm:p-5">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl transition duration-300 group-hover:-rotate-6 group-hover:scale-110" style={{ background: c.color + "1f", color: c.color }}>
                <c.Icon size={28} />
              </span>
              <span className="min-w-0">
                <span className="block font-display text-lg font-bold leading-tight">{lang === "hi" ? c.nameHi : c.name}</span>
                <span className="mt-0.5 line-clamp-2 block text-sm text-ink-600">{lang === "hi" ? c.name : c.description}</span>
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function HowItWorks() {
  const { t } = useLang();
  const [side, setSide] = useState("customer");
  const steps = side === "customer"
    ? [[ClipboardCheck, "home.c1"], [MapPin, "home.c2"], [MessageCircle, "home.c3"], [Star, "home.c4"]]
    : [[UserPlus, "home.w1"], [IndianRupee, "home.w2"], [BellRing, "home.w3"], [Star, "home.w4"]];
  const tone = side === "customer" ? "sea" : "ocean";
  return (
    <section className="container-page mt-20" aria-labelledby="how-h">
      <Reveal className="text-center">
        <h2 id="how-h" className="text-3xl font-extrabold sm:text-4xl">{t("home.how")}</h2>
        <div className="mt-5">
          <Segmented label={t("home.how")} value={side} onChange={setSide} options={[{ value: "customer", label: t("home.forCustomers") }, { value: "worker", label: t("home.forWorkers") }]} />
        </div>
      </Reveal>
      <ol key={side} className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(([Icon, k], i) => (
          <li key={k} className="card relative p-6 animate-rise" style={{ animationDelay: `${i * 90}ms` }}>
            <span className={`absolute right-5 top-4 font-display text-5xl font-extrabold ${tone === "sea" ? "text-sea-100" : "text-ocean-100"}`} aria-hidden="true">{i + 1}</span>
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tone === "sea" ? "bg-sea-50 text-sea-600" : "bg-ocean-50 text-ocean-600"}`}><Icon size={24} /></span>
            <h3 className="mt-4 text-xl font-bold">{t(k)}</h3>
            <p className="mt-1 text-ink-600">{t(`${k}s`)}</p>
          </li>
        ))}
      </ol>
      <div className="mt-6 text-center">
        <Link to={side === "customer" ? "/find" : "/join/worker"} className={side === "customer" ? "btn-customer" : "btn-worker"}>
          {side === "customer" ? t("home.needWorker") : t("home.wantWork")} <ArrowRight size={18} />
        </Link>
      </div>
    </section>
  );
}

function Trust() {
  const { t } = useLang();
  const items = [[ShieldCheck, "home.t1", "#10b981"], [Star, "home.t2", "#fdb813"], [Flag, "home.t3", "#ff6b5b"], [Scale, "home.t4", "#0ea5e9"]];
  return (
    <section className="mt-20 bg-ink-900 py-16 text-white" aria-labelledby="trust-h">
      <div className="container-page">
        <Reveal><h2 id="trust-h" className="text-center text-3xl font-extrabold text-white sm:text-4xl">{t("home.trust")}</h2></Reveal>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map(([Icon, k, color], i) => (
            <Reveal key={k} delay={i * 80} className="rounded-3xl bg-white/5 p-6 ring-1 ring-white/10 transition hover:bg-white/10">
              <Icon size={30} style={{ color }} />
              <h3 className="mt-3 text-xl font-bold text-white">{t(k)}</h3>
              <p className="mt-1 text-white/75">{t(`${k}s`)}</p>
            </Reveal>
          ))}
        </div>
        <p className="mx-auto mt-8 max-w-2xl text-center text-sm text-white/60">
          ROJGAR Boat does not run background checks and does not show "verified" badges unless a check has really been done. Always agree the work and price clearly before starting. <Link to="/safety" className="underline">Safety tips</Link>
        </p>
      </div>
    </section>
  );
}

function Stats() {
  const { t } = useLang();
  const [s, setS] = useState(null);
  useEffect(() => {
    api("/meta/stats").then(setS).catch(() => {});
  }, []);
  if (!s) return null;
  return (
    <Reveal className="container-page -mt-6 relative z-10">
      <div className="mx-auto grid max-w-3xl grid-cols-3 divide-x divide-ink-900/5 rounded-3xl bg-white py-5 text-center shadow-card">
        {[[s.workers, "home.statsWorkers"], [s.completedJobs, "home.statsJobs"], [s.categories, "home.statsServices"]].map(([n, k]) => (
          <div key={k}>
            <div className="font-display text-3xl font-extrabold text-ocean-600">{n.toLocaleString("en-IN")}</div>
            <div className="text-sm text-ink-600">{t(k)}</div>
          </div>
        ))}
      </div>
    </Reveal>
  );
}

function CTA() {
  const { t } = useLang();
  return (
    <section className="container-page mt-20">
      <Reveal className="relative overflow-hidden rounded-4xl bg-gradient-to-br from-coral-500 via-coral-400 to-sun-400 px-6 py-12 text-center text-white shadow-lift sm:px-12">
        <div className="absolute -bottom-6 right-6 opacity-90 animate-bob" aria-hidden="true"><Sailboat size={110} /></div>
        <h2 className="text-3xl font-extrabold text-white sm:text-4xl">{t("home.ctaTitle")}</h2>
        <div className="relative mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/find" className="btn bg-white text-sea-700 hover:-translate-y-0.5">{t("home.needWorker")}</Link>
          <Link to="/join/worker" className="btn bg-ink-900 text-white hover:-translate-y-0.5">{t("home.wantWork")}</Link>
        </div>
      </Reveal>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <Stats />
      <Services />
      <HowItWorks />
      <Trust />
      <CTA />
    </>
  );
}
