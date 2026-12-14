import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PlusCircle, Search, Inbox, Hammer, CheckCircle2, Star, ArrowRight, Camera, MapPin, IndianRupee, FileText } from "lucide-react";
import RequestCard from "../components/RequestCard";
import { EmptyState, Segmented, SkeletonCard, Alert, Rating } from "../components/ui";
import { useToast } from "../components/Toast";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useLang } from "../lib/i18n";

function StatTile({ icon: Icon, label, value, tone = "ocean" }) {
  const tones = { ocean: "bg-ocean-50 text-ocean-700", sea: "bg-sea-50 text-sea-700", sun: "bg-sun-50 text-sun-700", coral: "bg-coral-50 text-coral-700" };
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tones[tone]}`}><Icon size={22} /></span>
      <div>
        <div className="font-display text-2xl font-extrabold leading-none">{value}</div>
        <div className="text-sm text-ink-600">{label}</div>
      </div>
    </div>
  );
}

function AvailabilitySwitch() {
  const { user, updateUser } = useAuth();
  const { t } = useLang();
  const toast = useToast();
  const [status, setStatus] = useState(user.availability?.status || "available");
  const change = async (s) => {
    const prev = status;
    setStatus(s);
    try {
      await api("/workers/me/availability", { method: "PUT", body: { status: s } });
      updateUser({ availability: { ...user.availability, status: s } });
      toast(s === "available" ? "You're visible as available." : s === "busy" ? "Marked as busy." : "You won't get new requests for now.", "info");
    } catch (e) {
      setStatus(prev);
      toast(e.message, "error");
    }
  };
  return (
    <div className="card p-5">
      <div className="mb-3 font-display text-lg font-bold">{t("wd.status")}</div>
      <Segmented label={t("wd.status")} value={status} onChange={change} options={[{ value: "available", label: `🟢 ${t("av.available")}` }, { value: "busy", label: `🟡 ${t("av.busy")}` }, { value: "away", label: `⚪ ${t("av.away")}` }]} />
    </div>
  );
}

function ProfileNudges({ user }) {
  const tips = [
    !user.profilePhotoUrl && { icon: Camera, text: "Add a profile photo — customers trust a face" },
    !user.bio && { icon: FileText, text: "Write 1–2 lines about your work" },
    !user.charge && { icon: IndianRupee, text: "Add your usual charge" },
    !user.hasGps && { icon: MapPin, text: "Add your location to show distance to customers" },
  ].filter(Boolean);
  if (!tips.length) return null;
  return (
    <div className="rounded-3xl border-2 border-dashed border-sun-300 bg-sun-50 p-5">
      <div className="font-display text-lg font-bold">Get more work: complete your profile</div>
      <ul className="mt-2 space-y-1.5">
        {tips.map(({ icon: Icon, text }) => <li key={text} className="flex items-center gap-2 text-ink-800"><Icon size={18} className="text-sun-600" /> {text}</li>)}
      </ul>
      <Link to="/profile" className="btn-sm btn mt-3 bg-sun-400 text-ink-900 hover:bg-sun-300">Update profile</Link>
    </div>
  );
}

function WorkerDash() {
  const { user } = useAuth();
  const { t } = useLang();
  const [bucket, setBucket] = useState("new");
  const [items, setItems] = useState(null);
  const [stats, setStats] = useState(null);
  const [opps, setOpps] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api("/workers/me/stats").then(setStats).catch(() => {});
    api("/workers/me/opportunities", { query: { limit: 3 } }).then(setOpps).catch(() => {});
  }, []);
  useEffect(() => {
    setItems(null);
    api("/requests/worker", { query: { bucket } }).then((d) => setItems(d.items)).catch((e) => setErr(e.message));
  }, [bucket]);

  return (
    <div className="container-page py-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-display text-lg text-ocean-700">{t("wd.hello")} 🙏</p>
          <h1 className="text-3xl font-extrabold sm:text-4xl">{user.name}</h1>
        </div>
        <div className="flex gap-2">
          <Link to="/work" className="btn-worker"><Search size={18} /> {t("nav.findWork")}</Link>
          <Link to={`/workers/${user.id}`} className="btn-ghost">My public profile</Link>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_1fr]">
        <AvailabilitySwitch />
        <ProfileNudges user={user} />
      </div>

      {stats && (
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatTile icon={Inbox} label="New requests" value={stats.invitations} tone="sun" />
          <StatTile icon={Hammer} label="Confirmed jobs" value={stats.accepted} tone="ocean" />
          <StatTile icon={CheckCircle2} label="Jobs completed" value={stats.completedJobs} tone="sea" />
          <div className="card flex items-center gap-3 p-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-coral-50 text-coral-600"><Star size={22} /></span>
            <div><Rating avg={stats.ratingAvg} count={stats.ratingCount} /><div className="text-sm text-ink-600">Your rating</div></div>
          </div>
        </div>
      )}

      <section className="mt-8">
        <Segmented label="Requests" value={bucket} onChange={setBucket} options={[{ value: "new", label: t("wd.newRequests") }, { value: "active", label: t("wd.active") }, { value: "past", label: t("wd.past") }]} />
        <div className="mt-4">
          <Alert>{err}</Alert>
          {!items ? (
            <div className="grid gap-4 md:grid-cols-2"><SkeletonCard /><SkeletonCard /></div>
          ) : items.length === 0 ? (
            <EmptyState icon={bucket === "new" ? "📭" : bucket === "active" ? "🛠️" : "📜"} title={bucket === "new" ? "No new requests yet" : bucket === "active" ? "No active jobs" : "Nothing here yet"} action={bucket === "new" && <Link to="/work" className="btn-worker">See jobs near you</Link>}>
              {bucket === "new" ? "When a customer sends you a request, it shows up here. You can also respond to jobs posted near you." : ""}
            </EmptyState>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {items.map((x) => (
                <RequestCard key={x.id} request={x.request} status={x.status} statusKind="rs" footer={x.status === "invited" && <span className="chip bg-sun-100 font-semibold text-sun-700">Reply needed</span>} />
              ))}
            </div>
          )}
        </div>
      </section>

      {opps && opps.items.length > 0 && (
        <section className="mt-10">
          <div className="mb-3 flex items-end justify-between">
            <h2 className="text-2xl font-extrabold">{t("wd.findWork")}</h2>
            <Link to="/work" className="inline-flex items-center gap-1 font-display font-semibold text-ocean-700">All {opps.total} <ArrowRight size={16} /></Link>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {opps.items.map((o) => <RequestCard key={o.request.id} request={o.request} match={o.match} />)}
          </div>
        </section>
      )}
    </div>
  );
}

const CUST_TABS = {
  active: ["open", "assigned", "in_progress", "disputed"],
  completed: ["completed"],
  cancelled: ["cancelled"],
};

function CustomerDash() {
  const { user } = useAuth();
  const { t } = useLang();
  const [items, setItems] = useState(null);
  const [tab, setTab] = useState("active");
  const [err, setErr] = useState("");
  const load = useCallback(() => api("/requests/customer").then((d) => setItems(d.items)).catch((e) => setErr(e.message)), []);
  useEffect(() => {
    load();
  }, [load]);

  const shown = (items || []).filter((r) => CUST_TABS[tab].includes(r.status));
  const count = (k) => (items || []).filter((r) => CUST_TABS[k].includes(r.status)).length;

  return (
    <div className="container-page py-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-display text-lg text-sea-700">{t("wd.hello")}, {user.name?.split(" ")[0]} 👋</p>
          <h1 className="text-3xl font-extrabold sm:text-4xl">{t("cd.myRequests")}</h1>
        </div>
        <div className="flex gap-2">
          <Link to="/post" className="btn-customer"><PlusCircle size={18} /> {t("cd.newRequest")}</Link>
          <Link to="/find" className="btn-ghost"><Search size={18} /> {t("nav.find")}</Link>
        </div>
      </div>

      <div className="mt-6">
        <Segmented label="Filter" value={tab} onChange={setTab} options={[{ value: "active", label: `Active (${count("active")})` }, { value: "completed", label: `Completed (${count("completed")})` }, { value: "cancelled", label: `Cancelled (${count("cancelled")})` }]} />
      </div>
      <div className="mt-4">
        <Alert>{err}</Alert>
        {!items ? (
          <div className="grid gap-4 md:grid-cols-2"><SkeletonCard /><SkeletonCard /></div>
        ) : shown.length === 0 ? (
          <EmptyState icon="🧰" title={tab === "active" ? "No active jobs" : "Nothing here yet"} action={tab === "active" && <Link to="/post" className="btn-customer">{t("cd.newRequest")}</Link>}>
            {tab === "active" ? `Post a job, or find a worker and send them a request directly${user.city ? ` in ${user.city}` : ""}.` : ""}
          </EmptyState>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {shown.map((r) => {
              const c = r.responseCounts || {};
              const bits = [c.interested && `${c.interested} interested`, c.invited && `${c.invited} waiting for reply`, c.accepted && `${c.accepted} agreed`].filter(Boolean);
              return (
                <RequestCard key={r.id} request={r} footer={bits.length > 0 && <span className={`chip font-semibold ${c.interested ? "bg-ocean-100 text-ocean-800" : "bg-sand-100 text-ink-700"}`}>{bits.join(" · ")}</span>} />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { role } = useAuth();
  return role === "worker" ? <WorkerDash /> : <CustomerDash />;
}
