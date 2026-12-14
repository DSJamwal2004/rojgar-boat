import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import AuthShell, { PasswordInput, PhoneInput } from "../components/AuthShell";
import { Field, Alert } from "../components/ui";
import { useToast } from "../components/Toast";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useLang } from "../lib/i18n";

// One short form. Customers can browse workers without an account; this is only needed to send requests.
export default function JoinCustomer() {
  const { t } = useLang();
  const { signIn } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [f, setF] = useState({ name: "", phone: "", password: "", city: "", pincode: "", organization: "", agree: false });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const next = params.get("next");

  const submit = async (e) => {
    e.preventDefault();
    if (!f.agree) return setErr("Please accept the terms to continue.");
    setBusy(true);
    setErr("");
    try {
      const data = await api("/auth/register", { method: "POST", body: { role: "customer", ...f } });
      signIn(data);
      toast(`Welcome, ${f.name.split(" ")[0]}!`);
      navigate(next && next.startsWith("/") && !next.startsWith("//") ? next : "/find", { replace: true });
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title={t("home.needWorker")} subtitle="Free account — takes under a minute." tone="sea">
      <form onSubmit={submit} className="space-y-5">
        <Field label={t("c.name")} id="jc-name">
          <input id="jc-name" className="input" autoComplete="name" maxLength={60} value={f.name} onChange={set("name")} required />
        </Field>
        <Field label={t("c.phone")} id="jc-phone" hint="Shared with a worker only after you both agree on a job.">
          <PhoneInput id="jc-phone" value={f.phone} onChange={(v) => setF((x) => ({ ...x, phone: v }))} />
        </Field>
        <Field label={t("c.password")} id="jc-pw" hint="At least 6 letters or numbers.">
          <PasswordInput id="jc-pw" autoComplete="new-password" value={f.password} onChange={set("password")} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("c.city")} optional id="jc-city">
            <input id="jc-city" className="input" value={f.city} onChange={set("city")} placeholder="e.g. Delhi" />
          </Field>
          <Field label={t("c.pincode")} optional id="jc-pin">
            <input id="jc-pin" className="input" inputMode="numeric" maxLength={6} value={f.pincode} onChange={(e) => setF((x) => ({ ...x, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) }))} />
          </Field>
        </div>
        <Field label="Shop / business name" optional id="jc-org">
          <input id="jc-org" className="input" maxLength={100} value={f.organization} onChange={set("organization")} placeholder="Only if hiring for a business" />
        </Field>
        <label className="flex items-start gap-3 rounded-2xl bg-sand-100 p-4">
          <input type="checkbox" className="mt-1 h-5 w-5 accent-sea-500" checked={f.agree} onChange={set("agree")} />
          <span className="text-[0.97rem]">{t("auth.terms")} <Link to="/terms" target="_blank" className="font-semibold text-sea-700 underline">Read terms</Link></span>
        </label>
        <Alert>{err}</Alert>
        <button className="btn-customer w-full" disabled={busy}>{busy ? "Creating…" : "Create account"}</button>
        <p className="text-center text-[0.98rem]">{t("auth.haveAccount")} <Link to={`/login?as=customer${next ? `&next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-sea-700 hover:underline">{t("nav.login")}</Link></p>
      </form>
    </AuthShell>
  );
}
