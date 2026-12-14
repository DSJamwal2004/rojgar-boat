import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Hammer, HandHeart } from "lucide-react";
import AuthShell, { PasswordInput, PhoneInput } from "../components/AuthShell";
import { Field, Alert } from "../components/ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useLang } from "../lib/i18n";

export function RolePicker({ value, onChange }) {
  const { t } = useLang();
  const opts = [
    { v: "worker", Icon: Hammer, label: t("auth.worker"), hint: t("auth.workerHint"), on: "border-ocean-400 bg-ocean-50 text-ocean-900" },
    { v: "customer", Icon: HandHeart, label: t("auth.customer"), hint: t("auth.customerHint"), on: "border-sea-400 bg-sea-50 text-sea-900" },
  ];
  return (
    <div role="radiogroup" aria-label={t("auth.iam")} className="grid grid-cols-2 gap-3">
      {opts.map(({ v, Icon, label, hint, on }) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)} className={`flex min-h-[84px] flex-col items-start gap-1 rounded-2xl border-2 p-3 text-left transition active:scale-95 ${value === v ? on : "border-ink-900/10 bg-white hover:border-ink-900/25"}`}>
          <Icon size={24} />
          <span className="font-display text-lg font-bold leading-none">{label}</span>
          <span className="text-sm opacity-80">{hint}</span>
        </button>
      ))}
    </div>
  );
}

export default function Login() {
  const { t } = useLang();
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [role, setRole] = useState(params.get("as") === "worker" ? "worker" : params.get("as") === "customer" ? "customer" : "");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const next = params.get("next");

  const submit = async (e) => {
    e.preventDefault();
    if (!role) return setErr("Choose Worker or Customer first.");
    setBusy(true);
    setErr("");
    try {
      const data = await api("/auth/login", { method: "POST", body: { role, phone, password } });
      signIn(data);
      navigate(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard", { replace: true });
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title={t("auth.loginTitle")} subtitle="Log in with your mobile number">
      <form onSubmit={submit} className="space-y-5">
        <div>
          <span className="label">{t("auth.iam")}</span>
          <RolePicker value={role} onChange={setRole} />
        </div>
        <Field label={t("c.phone")} id="li-phone">
          <PhoneInput id="li-phone" value={phone} onChange={setPhone} />
        </Field>
        <Field label={t("c.password")} id="li-pw">
          <PasswordInput id="li-pw" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Alert>{err}</Alert>
        <button className={role === "customer" ? "btn-customer w-full" : "btn-worker w-full"} disabled={busy}>{busy ? "Logging in…" : t("nav.login")}</button>
        <div className="flex flex-wrap justify-between gap-2 text-[0.98rem]">
          <Link to={`/forgot${role ? `?as=${role}` : ""}`} className="font-semibold text-ocean-700 hover:underline">{t("auth.forgot")}</Link>
          <span>{t("auth.noAccount")} <Link to={`/join${role ? `/${role}` : ""}${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-coral-600 hover:underline">{t("nav.join")}</Link></span>
        </div>
      </form>
    </AuthShell>
  );
}
