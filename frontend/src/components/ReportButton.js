import { useState } from "react";
import { Flag } from "lucide-react";
import { Modal, Field, Alert } from "./ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useToast } from "./Toast";
import { Link } from "react-router-dom";

export const REASONS = [
  ["fake_profile", "Fake profile or details"],
  ["scam", "Scam or asked for money unfairly"],
  ["harassment", "Harassment or abuse"],
  ["no_show", "Didn't turn up"],
  ["payment_issue", "Payment problem"],
  ["unsafe", "Unsafe work or behaviour"],
  ["inappropriate", "Inappropriate content"],
  ["other", "Something else"],
];

export function ReasonPicker({ value, onChange }) {
  return (
    <div className="grid gap-2">
      {REASONS.map(([k, label]) => (
        <label key={k} className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 transition ${value === k ? "border-coral-400 bg-coral-50" : "border-ink-900/10 hover:border-ink-900/25"}`}>
          <input type="radio" name="reason" value={k} checked={value === k} onChange={() => onChange(k)} className="h-5 w-5 accent-coral-500" />
          {label}
        </label>
      ))}
    </div>
  );
}

export default function ReportButton({ targetType, targetId, label = "Report", className = "" }) {
  const { user } = useAuth();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!reason) return setErr("Please choose a reason.");
    setBusy(true);
    setErr("");
    try {
      const r = await api("/reports", { method: "POST", body: { targetType, targetId, reason, details } });
      toast(r.message);
      setOpen(false);
      setReason("");
      setDetails("");
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-ink-500 hover:bg-coral-50 hover:text-coral-700 ${className}`}>
        <Flag size={16} /> {label}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Report a problem">
        {!user ? (
          <p>
            Please <Link to="/login" className="font-semibold text-ocean-700 underline">log in</Link> to send a report.
          </p>
        ) : (
          <div className="space-y-4">
            <ReasonPicker value={reason} onChange={setReason} />
            <Field label="Tell us more" optional id="report-details">
              <textarea id="report-details" rows={3} className="input" maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} />
            </Field>
            <Alert>{err}</Alert>
            <button onClick={submit} disabled={busy} className="btn-primary w-full">{busy ? "Sending…" : "Send report"}</button>
            <p className="text-sm text-ink-500">If you are in danger, call 112 first.</p>
          </div>
        )}
      </Modal>
    </>
  );
}
