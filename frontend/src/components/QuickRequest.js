// Send a work request straight to one worker (direct request).
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Modal, Field, Alert, Avatar } from "./ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useToast } from "./Toast";
import { CAT } from "../lib/categories";

const today = () => new Date().toISOString().slice(0, 10);

export default function QuickRequest({ worker, defaultCategory, defaults = {}, onClose }) {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const cats = worker?.services || [];
  const [f, setF] = useState(() => ({
    category: cats.includes(defaultCategory) ? defaultCategory : cats[0],
    title: "",
    description: "",
    preferredDate: "",
    timeOfDay: "",
    budgetAmount: "",
    budgetUnit: "job",
    city: defaults.city || user?.city || "",
    area: defaults.area || user?.area || "",
    pincode: defaults.pincode || user?.pincode || "",
    alsoOpen: false,
  }));
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  if (!worker) return null;

  const next = encodeURIComponent(window.location.pathname + window.location.search);
  const body = !user ? (
    <div className="space-y-4">
      <p className="text-ink-700">To send a request to <b>{worker.name}</b>, create a free customer account. It takes less than a minute.</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Link to={`/join/customer?next=${next}`} className="btn-customer flex-1">Create free account</Link>
        <Link to={`/login?as=customer&next=${next}`} className="btn-ghost flex-1">Log in</Link>
      </div>
    </div>
  ) : role !== "customer" ? (
    <p className="text-ink-700">You're logged in as a worker. To hire someone, log out and log in with a customer account.</p>
  ) : (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setErr("");
        if (!f.city && !f.pincode) return setErr("Please add your city or PIN code.");
        setBusy(true);
        try {
          const r = await api("/requests", {
            method: "POST",
            body: {
              category: f.category,
              title: f.title || `${CAT[f.category]?.name || "Work"} needed`,
              description: f.description,
              preferredDate: f.preferredDate || undefined,
              timeOfDay: f.timeOfDay,
              budgetAmount: f.budgetAmount || undefined,
              budgetUnit: f.budgetUnit,
              city: f.city,
              area: f.area,
              pincode: f.pincode,
              inviteWorkerId: worker.id,
              mode: f.alsoOpen ? "open" : "direct",
            },
          });
          toast(`Request sent to ${worker.name.split(" ")[0]}! You'll be notified when they reply.`);
          onClose();
          navigate(`/requests/${r.request.id}`);
        } catch (e2) {
          setErr(e2.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="flex items-center gap-3 rounded-2xl bg-sea-50 p-3">
        <Avatar name={worker.name} url={worker.profilePhotoUrl} size={44} />
        <div className="text-sm text-ink-700">To <b className="text-ink-900">{worker.name}</b>. Your phone number is shared only if they accept.</div>
      </div>
      {cats.length > 1 && (
        <Field label="Type of work" id="qr-cat">
          <select id="qr-cat" className="input" value={f.category} onChange={set("category")}>
            {cats.map((c) => <option key={c} value={c}>{CAT[c]?.name || c}</option>)}
          </select>
        </Field>
      )}
      <Field label="What needs to be done?" id="qr-title">
        <input id="qr-title" className="input" maxLength={100} value={f.title} onChange={set("title")} placeholder={`e.g. ${CAT[f.category]?.skills[0] || "Repair"}`} />
      </Field>
      <Field label="Details" optional id="qr-desc">
        <textarea id="qr-desc" rows={2} className="input" maxLength={1500} value={f.description} onChange={set("description")} placeholder="Anything the worker should know" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="When?" optional id="qr-date">
          <input id="qr-date" type="date" min={today()} className="input" value={f.preferredDate} onChange={set("preferredDate")} />
        </Field>
        <Field label="Budget ₹" optional id="qr-budget">
          <input id="qr-budget" inputMode="numeric" className="input" value={f.budgetAmount} onChange={(e) => setF((x) => ({ ...x, budgetAmount: e.target.value.replace(/\D/g, "") }))} placeholder="e.g. 500" />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="City" id="qr-city">
          <input id="qr-city" className="input" value={f.city} onChange={set("city")} />
        </Field>
        <Field label="PIN code" optional id="qr-pin">
          <input id="qr-pin" inputMode="numeric" maxLength={6} className="input" value={f.pincode} onChange={(e) => setF((x) => ({ ...x, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) }))} />
        </Field>
      </div>
      <label className="flex items-start gap-3 rounded-2xl border-2 border-ink-900/10 p-3">
        <input type="checkbox" className="mt-1 h-5 w-5 accent-sea-500" checked={f.alsoOpen} onChange={set("alsoOpen")} />
        <span className="text-[0.97rem]">Also show this job to other matching workers nearby <span className="block text-sm text-ink-500">More chances to find someone quickly</span></span>
      </label>
      <Alert>{err}</Alert>
      <button className="btn-customer w-full" disabled={busy}>{busy ? "Sending…" : "Send request"}</button>
    </form>
  );

  return (
    <Modal open onClose={onClose} title="Send a work request">
      {body}
    </Modal>
  );
}
