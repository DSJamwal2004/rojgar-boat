import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CalendarDays, Clock, Users, Phone, MessageCircle, CheckCircle2, XCircle, PlayCircle, Flag, PartyPopper, ArrowLeft, UserPlus, Undo2, ShieldAlert, Hourglass } from "lucide-react";
import { Avatar, CategoryBadge, PlaceLine, Rating, StatusPill, EmptyState, Modal, Field, Alert, StarInput, AvailabilityPill } from "../components/ui";
import { BoatLoader } from "../components/Brand";
import Chat from "../components/Chat";
import ReportButton, { ReasonPicker } from "../components/ReportButton";
import { useToast } from "../components/Toast";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useLang } from "../lib/i18n";
import { money, niceDate, place, timeAgo, reasonText } from "../lib/format";

const STEPS = [["open", "Posted"], ["assigned", "Worker confirmed"], ["in_progress", "Work started"], ["completed", "Completed"]];

function Progress({ status }) {
  const idx = Math.max(0, STEPS.findIndex(([s]) => s === status));
  if (status === "cancelled" || status === "disputed") {
    return (
      <div className={`flex items-center gap-3 rounded-2xl p-4 ${status === "cancelled" ? "bg-slate-100 text-slate-700" : "bg-coral-50 text-coral-800"}`}>
        {status === "cancelled" ? <XCircle /> : <ShieldAlert />}
        <span className="font-semibold">{status === "cancelled" ? "This request was cancelled." : "A problem was reported. Our team will review it and contact both sides."}</span>
      </div>
    );
  }
  return (
    <ol className="grid grid-cols-4 gap-1" aria-label="Progress">
      {STEPS.map(([s, label], i) => (
        <li key={s} className="text-center" aria-current={i === idx ? "step" : undefined}>
          <div className="relative mb-2 h-2 overflow-hidden rounded-full bg-sand-200">
            <div className={`absolute inset-y-0 left-0 rounded-full transition-all duration-700 ${i <= idx ? "w-full" : "w-0"} ${i === 3 && i <= idx ? "bg-sea-500" : "bg-ocean-400"}`} style={{ transitionDelay: `${i * 150}ms` }} />
          </div>
          <span className={`text-xs font-semibold sm:text-sm ${i <= idx ? "text-ink-900" : "text-ink-500"}`}>{label}</span>
        </li>
      ))}
    </ol>
  );
}

function Facts({ r }) {
  const { t } = useLang();
  return (
    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {[
        [CalendarDays, "When", r.preferredDate ? niceDate(r.preferredDate) + (r.timeOfDay ? `, ${r.timeOfDay}` : "") : "Flexible"],
        [Clock, "How long", r.duration || "—"],
        [Users, "Workers", `${r.assignedCount}/${r.workersNeeded} confirmed`],
        [null, "Budget", r.budget ? money(r.budget, t) : "Not given"],
      ].map(([Icon, l, v]) => (
        <div key={l} className="rounded-2xl bg-sand-100 px-3 py-2.5">
          <div className="flex items-center gap-1 text-sm text-ink-600">{Icon ? <Icon size={14} /> : "₹"} {l}</div>
          <div className="font-display font-bold">{v}</div>
        </div>
      ))}
    </div>
  );
}

function PhoneReveal({ phone, name }) {
  if (!phone) return null;
  return (
    <a href={`tel:+91${phone}`} className="mt-3 flex items-center gap-3 rounded-2xl bg-sea-50 p-3 text-sea-900 ring-1 ring-sea-200 transition hover:bg-sea-100">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sea-500 text-white"><Phone size={20} /></span>
      <span><span className="block text-sm">Call {name}</span><span className="font-display text-lg font-bold tracking-wide">+91 {phone.replace(/(\d{5})(\d{5})/, "$1 $2")}</span></span>
    </a>
  );
}

function DisputeModal({ open, onClose, onSubmit }) {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [err, setErr] = useState("");
  return (
    <Modal open={open} onClose={onClose} title="Report a problem with this job">
      <div className="space-y-4">
        <p className="text-ink-700">The job will be marked as "problem reported" and our team will review it.</p>
        <ReasonPicker value={reason} onChange={setReason} />
        <Field label="What happened?" id="dp-details"><textarea id="dp-details" rows={3} className="input" value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1000} /></Field>
        <Alert>{err}</Alert>
        <button className="btn-primary w-full" onClick={async () => { if (!reason) return setErr("Choose a reason."); try { await onSubmit(reason, details); onClose(); } catch (e) { setErr(e.message); } }}>Report problem</button>
      </div>
    </Modal>
  );
}

function ReviewForm({ requestId, worker, onDone }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [err, setErr] = useState("");
  const toast = useToast();
  return (
    <div className="mt-3 rounded-2xl bg-sun-50 p-4 ring-1 ring-sun-200">
      <div className="font-display font-bold">How was {worker.name.split(" ")[0]}'s work?</div>
      <StarInput value={rating} onChange={setRating} />
      <label htmlFor={`rv-${worker.id}`} className="sr-only">Comment</label>
      <textarea id={`rv-${worker.id}`} rows={2} className="input mt-2" maxLength={500} placeholder="A few words help others (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
      {err && <p className="mt-1 text-sm text-coral-700">{err}</p>}
      <button
        className="btn-primary btn-sm mt-2"
        onClick={async () => {
          if (!rating) return setErr("Tap the stars to rate.");
          try {
            await api(`/requests/${requestId}/reviews`, { method: "POST", body: { workerId: worker.id, rating, comment } });
            toast("Thanks for your review!");
            onDone();
          } catch (e) {
            setErr(e.message);
          }
        }}
      >
        Submit review
      </button>
    </div>
  );
}

function SuggestedWorkers({ r, excludeIds, onInvited }) {
  const [items, setItems] = useState(null);
  const toast = useToast();
  useEffect(() => {
    api("/workers/search", { query: { category: r.category, city: r.city, pincode: r.pincode, radius: 50, limit: 6 } })
      .then((d) => setItems(d.items))
      .catch(() => setItems([]));
  }, [r.category, r.city, r.pincode]);
  const list = (items || []).filter((x) => !excludeIds.includes(x.worker.id)).slice(0, 4);
  if (!items || list.length === 0) return null;
  return (
    <section className="card p-5">
      <h2 className="text-xl font-bold">Invite workers who fit</h2>
      <p className="text-ink-600">They'll get your request and can accept or decline.</p>
      <ul className="mt-3 divide-y divide-ink-900/5">
        {list.map(({ worker: w, match }) => (
          <li key={w.id} className="flex items-center gap-3 py-3">
            <Avatar name={w.name} url={w.profilePhotoUrl} size={48} />
            <div className="min-w-0 flex-1">
              <Link to={`/workers/${w.id}`} className="font-display font-bold hover:underline">{w.name}</Link>
              <div className="flex flex-wrap items-center gap-2 text-sm"><Rating avg={w.ratingAvg} count={w.ratingCount} compact /><span className="text-ink-600">{match.reasons.slice(1, 3).map(reasonText).filter(Boolean).join(" · ")}</span></div>
            </div>
            <button
              className="btn-customer btn-sm"
              onClick={async () => {
                try {
                  await api(`/requests/${r.id}/invite`, { method: "POST", body: { workerId: w.id } });
                  toast(`Request sent to ${w.name.split(" ")[0]}`);
                  onInvited();
                } catch (e) {
                  toast(e.message, "error");
                }
              }}
            >
              <UserPlus size={16} /> Invite
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CustomerView({ data, reload }) {
  const { t } = useLang();
  const toast = useToast();
  const r = data.request;
  const [chatWith, setChatWith] = useState(null);
  const [dispute, setDispute] = useState(false);
  const [busy, setBusy] = useState("");

  const act = async (key, fn, okMsg) => {
    setBusy(key);
    try {
      await fn();
      if (okMsg) toast(okMsg);
      await reload();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy("");
    }
  };

  const active = data.responses.filter((x) => ["invited", "interested", "accepted"].includes(x.status));
  const closed = data.responses.filter((x) => !["invited", "interested", "accepted"].includes(x.status));
  const confirmed = data.responses.filter((x) => x.status === "accepted");

  return (
    <>
      {r.workerDoneAt && ["assigned", "in_progress"].includes(r.status) && (
        <div className="flex flex-col gap-3 rounded-3xl bg-sea-50 p-5 ring-1 ring-sea-200 sm:flex-row sm:items-center">
          <PartyPopper className="text-sea-600" size={28} />
          <div className="flex-1"><b>The worker says the job is done.</b> Please check the work, then mark it complete.</div>
          <button className="btn-customer btn-sm" disabled={busy} onClick={() => act("complete", () => api(`/requests/${r.id}/complete`, { method: "POST" }), "Marked complete. Please leave a review!")}>Mark complete</button>
        </div>
      )}

      <section className="card p-5">
        <h2 className="text-xl font-bold">Workers on this job</h2>
        {data.responses.length === 0 && (
          <p className="mt-2 text-ink-600">{r.mode === "open" ? "No responses yet. Matching workers nearby can see your job. You can also invite workers below." : "No one invited yet."}</p>
        )}
        <ul className="mt-3 space-y-3">
          {active.map((x) => (
            <li key={x.id} className={`rounded-3xl border-2 p-4 transition ${x.status === "accepted" ? "border-sea-300 bg-sea-50/40" : x.status === "interested" ? "border-ocean-200" : "border-ink-900/10"}`}>
              <div className="flex flex-wrap items-start gap-3">
                <Avatar name={x.worker.name} url={x.worker.profilePhotoUrl} size={56} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/workers/${x.worker.id}`} className="font-display text-lg font-bold hover:underline">{x.worker.name}</Link>
                    <StatusPill status={x.status} kind="rs" />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                    <Rating avg={x.worker.ratingAvg} count={x.worker.ratingCount} compact />
                    <AvailabilityPill status={x.worker.availability.status} />
                    {x.worker.experienceYears > 0 && <span className="text-ink-600">{x.worker.experienceYears} yrs exp.</span>}
                  </div>
                  {x.quote && <div className="mt-2 font-display text-lg font-bold text-ink-900">Quoted: {money(x.quote, t)}</div>}
                  {x.note && <p className="mt-1 rounded-2xl bg-white px-3 py-2 text-ink-800 ring-1 ring-ink-900/5">"{x.note}"</p>}
                  {x.status === "invited" && <p className="mt-2 flex items-center gap-1 text-sm text-ink-600"><Hourglass size={15} /> Waiting for {x.worker.name.split(" ")[0]} to reply — sent {timeAgo(x.createdAt)}</p>}
                  <PhoneReveal phone={x.contactPhone} name={x.worker.name.split(" ")[0]} />
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {x.status === "interested" && r.status === "open" && (
                  <>
                    <button className="btn-customer btn-sm" disabled={!!busy} onClick={() => act(x.id, () => api(`/responses/${x.id}/accept`, { method: "POST" }), `${x.worker.name.split(" ")[0]} is confirmed! Their phone number is now visible.`)}>
                      <CheckCircle2 size={17} /> Choose {x.worker.name.split(" ")[0]}
                    </button>
                    <button className="btn-ghost btn-sm" disabled={!!busy} onClick={() => act(x.id + "d", () => api(`/responses/${x.id}/decline`, { method: "POST" }))}>Not now</button>
                  </>
                )}
                <button className={`btn-sm btn ${chatWith === x.id ? "bg-ocean-500 text-white" : "btn-soft"}`} onClick={() => setChatWith(chatWith === x.id ? null : x.id)}><MessageCircle size={17} /> {chatWith === x.id ? "Hide chat" : "Chat"}</button>
                <ReportButton targetType="worker" targetId={x.worker.id} />
              </div>
              {chatWith === x.id && <div className="mt-3 animate-rise"><Chat responseId={x.id} role="customer" title={`Chat with ${x.worker.name}`} /></div>}
              {r.status === "completed" && x.status === "accepted" && (x.myReview ? (
                <p className="mt-3 rounded-2xl bg-sun-50 px-3 py-2 text-ink-800">You rated {"★".repeat(x.myReview.rating)} {x.myReview.comment && `— "${x.myReview.comment}"`}</p>
              ) : (
                <ReviewForm requestId={r.id} worker={x.worker} onDone={reload} />
              ))}
            </li>
          ))}
        </ul>
        {closed.length > 0 && (
          <details className="mt-4">
            <summary className="cursor-pointer font-semibold text-ink-600">{closed.length} earlier response{closed.length > 1 ? "s" : ""}</summary>
            <ul className="mt-2 space-y-2">
              {closed.map((x) => (
                <li key={x.id} className="flex items-center gap-3 rounded-2xl bg-sand-100 p-3">
                  <Avatar name={x.worker.name} url={x.worker.profilePhotoUrl} size={36} />
                  <span className="flex-1 font-semibold">{x.worker.name}</span>
                  <StatusPill status={x.status} kind="rs" />
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      {r.status === "open" && (
        <SuggestedWorkers r={r} excludeIds={data.responses.map((x) => x.worker.id)} onInvited={reload} />
      )}

      <section className="card flex flex-wrap gap-2 p-5">
        {(r.status === "assigned" || (r.status === "open" && confirmed.length > 0)) && (
          <button className="btn-worker btn-sm" disabled={!!busy} onClick={() => act("start", () => api(`/requests/${r.id}/start`, { method: "POST" }), "Marked as started.")}><PlayCircle size={17} /> Work has started</button>
        )}
        {["assigned", "in_progress"].includes(r.status) && (
          <button className="btn-customer btn-sm" disabled={!!busy} onClick={() => act("complete", () => api(`/requests/${r.id}/complete`, { method: "POST" }), "Marked complete. Please leave a review!")}><CheckCircle2 size={17} /> Mark complete</button>
        )}
        {["open", "assigned"].includes(r.status) && (
          <button className="btn-danger btn-sm" disabled={!!busy} onClick={() => { if (window.confirm("Cancel this request? Workers involved will be told.")) act("cancel", () => api(`/requests/${r.id}/cancel`, { method: "POST", body: {} }), "Request cancelled."); }}><XCircle size={17} /> Cancel request</button>
        )}
        {["assigned", "in_progress", "completed"].includes(r.status) && (
          <button className="btn-ghost btn-sm" onClick={() => setDispute(true)}><Flag size={17} /> Report a problem</button>
        )}
        {r.status === "open" && <Link to="/find" className="btn-ghost btn-sm"><UserPlus size={17} /> Find more workers</Link>}
      </section>
      <DisputeModal open={dispute} onClose={() => setDispute(false)} onSubmit={async (reason, details) => { await api(`/requests/${r.id}/dispute`, { method: "POST", body: { reason, details } }); toast("Problem reported. Our team will review it."); reload(); }} />
    </>
  );
}

function WorkerView({ data, reload }) {
  const { t } = useLang();
  const toast = useToast();
  const r = data.request;
  const mine = data.myResponse;
  const [note, setNote] = useState(mine?.note || "");
  const [quote, setQuote] = useState(mine?.quote?.amount ? String(mine.quote.amount) : "");
  const [unit, setUnit] = useState(mine?.quote?.unit || r.budget?.unit || "job");
  const [busy, setBusy] = useState(false);
  const [dispute, setDispute] = useState(false);
  const [showChat, setShowChat] = useState(Boolean(mine));

  const act = async (fn, okMsg) => {
    setBusy(true);
    try {
      await fn();
      if (okMsg) toast(okMsg);
      await reload();
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="card p-5">
        <div className="flex items-center gap-3">
          <Avatar name={data.customer.name} url={data.customer.profilePhotoUrl} size={52} />
          <div>
            <div className="text-sm text-ink-600">Customer</div>
            <div className="font-display text-lg font-bold">{data.customer.name}{data.customer.organization ? ` · ${data.customer.organization}` : ""}</div>
            <div className="text-sm text-ink-600">{place(data.customer)} · on ROJGAR Boat since {new Date(data.customer.memberSince).getFullYear()}</div>
          </div>
        </div>
        <PhoneReveal phone={data.contactPhone} name={data.customer.name.split(" ")[0]} />
        {!data.contactPhone && mine && mine.status !== "accepted" && <p className="mt-3 text-sm text-ink-600">The customer's phone number will appear here once the job is agreed.</p>}
      </section>

      {/* Respond to an open job */}
      {!mine && r.status === "open" && (
        <section className="card p-5">
          <h2 className="text-xl font-bold">Interested in this job?</h2>
          <p className="text-ink-600">Tell the customer you can do it. Adding your price helps them decide quickly.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
            <Field label="Your price ₹" optional id="wv-quote">
              <div className="flex gap-2">
                <input id="wv-quote" className="input" inputMode="numeric" value={quote} onChange={(e) => setQuote(e.target.value.replace(/\D/g, ""))} placeholder={r.budget ? `Budget ${money(r.budget, t)}` : "e.g. 800"} />
                <select aria-label="Price per" className="input max-w-[8rem]" value={unit} onChange={(e) => setUnit(e.target.value)}>
                  <option value="job">total</option><option value="day">per day</option><option value="hour">per hour</option>
                </select>
              </div>
            </Field>
          </div>
          <Field label="Message" optional id="wv-note">
            <textarea id="wv-note" rows={2} className="input" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. I can come tomorrow at 10. I have my own tools." />
          </Field>
          <button className="btn-worker mt-3 w-full sm:w-auto" disabled={busy} onClick={() => act(() => api(`/requests/${r.id}/respond`, { method: "POST", body: { note, quoteAmount: quote || undefined, quoteUnit: unit } }), "Sent! The customer will see your interest.")}>
            <CheckCircle2 size={18} /> I'm interested
          </button>
        </section>
      )}

      {mine && (
        <section className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold">Your status</h2>
            <StatusPill status={mine.status} kind="rs" />
          </div>
          {mine.status === "invited" && r.status === "open" && (
            <div className="mt-3 rounded-3xl bg-sun-50 p-4 ring-1 ring-sun-200">
              <p className="font-semibold">The customer asked you to do this job.</p>
              {mine.note && <p className="mt-1 text-ink-700">"{mine.note}"</p>}
              <p className="mt-1 text-sm text-ink-600">Not sure? Chat first. Accepting shares your phone numbers with each other.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="btn-customer" disabled={busy} onClick={() => act(() => api(`/responses/${mine.id}/accept`, { method: "POST" }), "Accepted! You can now call the customer.")}><CheckCircle2 size={18} /> Accept job</button>
                <button className="btn-ghost" disabled={busy} onClick={() => act(() => api(`/responses/${mine.id}/decline`, { method: "POST" }), "Declined.")}><XCircle size={18} /> Decline</button>
              </div>
            </div>
          )}
          {mine.status === "interested" && (
            <div className="mt-3 space-y-3">
              <p className="text-ink-700">You've told the customer you're interested{mine.quote ? ` at ${money(mine.quote, t)}` : ""}. Waiting for them to choose.</p>
              <div className="flex flex-wrap items-end gap-2">
                <div>
                  <label htmlFor="wv-q2" className="label text-sm">Change your price ₹</label>
                  <input id="wv-q2" className="input max-w-[10rem]" inputMode="numeric" value={quote} onChange={(e) => setQuote(e.target.value.replace(/\D/g, ""))} />
                </div>
                <button className="btn-soft btn-sm" disabled={busy} onClick={() => act(() => api(`/responses/${mine.id}/quote`, { method: "PUT", body: { quoteAmount: quote || undefined, quoteUnit: unit } }), "Price updated.")}>Update price</button>
                <button className="btn-danger btn-sm" disabled={busy} onClick={() => act(() => api(`/responses/${mine.id}/withdraw`, { method: "POST" }), "Withdrawn.")}><Undo2 size={16} /> Withdraw</button>
              </div>
            </div>
          )}
          {mine.status === "accepted" && (
            <div className="mt-3 flex flex-wrap gap-2">
              {r.status === "assigned" && <button className="btn-worker btn-sm" disabled={busy} onClick={() => act(() => api(`/requests/${r.id}/start`, { method: "POST" }), "Marked as started.")}><PlayCircle size={17} /> I've started</button>}
              {["assigned", "in_progress"].includes(r.status) && !r.workerDoneAt && <button className="btn-customer btn-sm" disabled={busy} onClick={() => act(() => api(`/requests/${r.id}/worker-done`, { method: "POST" }), "The customer has been asked to confirm.")}><CheckCircle2 size={17} /> I've finished the work</button>}
              {r.workerDoneAt && r.status !== "completed" && <span className="chip bg-sea-50 text-sea-800">Waiting for the customer to confirm</span>}
              {["open", "assigned"].includes(r.status) && <button className="btn-danger btn-sm" disabled={busy} onClick={() => { if (window.confirm("Pull out of this job? The customer will be told.")) act(() => api(`/responses/${mine.id}/withdraw`, { method: "POST" }), "You've pulled out of the job."); }}><Undo2 size={16} /> Can't do it anymore</button>}
              {["assigned", "in_progress", "completed"].includes(r.status) && <button className="btn-ghost btn-sm" onClick={() => setDispute(true)}><Flag size={17} /> Report a problem</button>}
              {r.status === "completed" && <p className="w-full rounded-2xl bg-sea-50 p-3 text-sea-900">🎉 Job completed. Great work!</p>}
            </div>
          )}
          {["declined", "not_selected", "withdrawn"].includes(mine.status) && <p className="mt-2 text-ink-600">This job is closed for you. Keep going — more jobs are posted every day.</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <button className={`btn-sm btn ${showChat ? "bg-ocean-500 text-white" : "btn-soft"}`} onClick={() => setShowChat((s) => !s)}><MessageCircle size={17} /> {showChat ? "Hide chat" : "Chat with customer"}</button>
            <ReportButton targetType="request" targetId={r.id} label="Report this job" />
          </div>
          {showChat && <div className="mt-3 animate-rise"><Chat responseId={mine.id} role="worker" title={`Chat with ${data.customer.name}`} /></div>}
        </section>
      )}
      <DisputeModal open={dispute} onClose={() => setDispute(false)} onSubmit={async (reason, details) => { await api(`/requests/${r.id}/dispute`, { method: "POST", body: { reason, details } }); toast("Problem reported. Our team will review it."); reload(); }} />
    </>
  );
}

export default function RequestDetail() {
  const { id } = useParams();
  const { role } = useAuth();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => api(`/requests/${id}`).then(setData).catch((e) => setErr(e.message)), [id]);
  useEffect(() => {
    load();
  }, [load]);

  if (err) return <div className="container-page py-16"><EmptyState icon="🧭" title="Request not found" action={<Link to="/dashboard" className="btn-worker">Back to my jobs</Link>}>{err}</EmptyState></div>;
  if (!data) return <BoatLoader />;
  const r = data.request;

  return (
    <div className="container-page max-w-4xl py-8">
      <Link to={role === "worker" && !data.myResponse ? "/work" : "/dashboard"} className="inline-flex items-center gap-1 font-semibold text-ink-600 hover:text-ink-900"><ArrowLeft size={16} /> Back</Link>
      <section className="card mt-3 p-6">
        <div className="flex flex-wrap items-center gap-2">
          <CategoryBadge k={r.category} />
          <StatusPill status={r.status} />
          {r.mode === "direct" && <span className="chip bg-sand-100 text-ink-700">Private request</span>}
        </div>
        <h1 className="mt-3 text-3xl font-extrabold">{r.title}</h1>
        <div className="mt-2"><PlaceLine text={place(r)} /></div>
        {r.description && <p className="mt-3 whitespace-pre-line text-[1.05rem] text-ink-800">{r.description}</p>}
        {r.skills.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{r.skills.map((s) => <span key={s} className="chip bg-sand-100">{s}</span>)}</div>}
        <Facts r={r} />
        <div className="mt-6"><Progress status={r.status} /></div>
        <p className="mt-3 text-sm text-ink-500">Posted {timeAgo(r.createdAt)}. ROJGAR Boat does not handle payments — pay the worker directly once the work is done.</p>
      </section>
      <div className="mt-4 space-y-4">
        {data.viewer === "customer" ? <CustomerView data={data} reload={load} /> : <WorkerView data={data} reload={load} />}
      </div>
    </div>
  );
}
