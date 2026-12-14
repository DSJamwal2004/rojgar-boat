import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import AuthShell, { PasswordInput, PhoneInput } from "../components/AuthShell";
import LocationFields from "../components/LocationFields";
import { Field, Alert, ChipToggle } from "../components/ui";
import { useToast } from "../components/Toast";
import { CATEGORIES, CAT, LANGUAGES } from "../lib/categories";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useLang } from "../lib/i18n";

// Three short steps. Only name, phone, password, one service and city/PIN are required.
export default function JoinWorker() {
  const { t, lang } = useLang();
  const { signIn } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ name: "", phone: "", password: "", services: [], skills: [], experienceYears: "", languages: lang === "hi" ? ["Hindi"] : [], chargeAmount: "", chargeUnit: "day", agree: false });
  const [loc, setLoc] = useState({ city: "", area: "", pincode: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const toggle = (k, v) => setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));

  const steps = [t("wj.step1"), t("wj.step2"), t("wj.step3")];

  const validate = (s) => {
    if (s === 0) {
      if (!f.name.trim()) return "Please enter your name.";
      if (!/^[6-9]\d{9}$/.test(f.phone)) return "Please enter a valid 10-digit mobile number.";
      if (f.password.length < 6) return "Password must be at least 6 letters or numbers.";
    }
    if (s === 1 && !f.services.length) return "Tap at least one type of work you do.";
    if (s === 2) {
      if (!loc.city && !loc.pincode) return "Add your city or PIN code so customers nearby can find you.";
      if (!f.agree) return "Please accept the terms to continue.";
    }
    return "";
  };

  const next = async (e) => {
    e.preventDefault();
    const v = validate(step);
    if (v) return setErr(v);
    setErr("");
    if (step < 2) return setStep(step + 1);
    setBusy(true);
    try {
      const data = await api("/auth/register", {
        method: "POST",
        body: { role: "worker", ...f, experienceYears: f.experienceYears || 0, chargeAmount: f.chargeAmount || undefined, ...loc },
      });
      signIn(data);
      toast(`Welcome aboard, ${f.name.split(" ")[0]}! Your profile is live.`);
      navigate("/dashboard", { replace: true });
    } catch (e2) {
      setErr(e2.message);
      if (/mobile|phone|password|name/i.test(e2.message)) setStep(0);
    } finally {
      setBusy(false);
    }
  };

  const skillOptions = [...new Set(f.services.flatMap((s) => CAT[s].skills))];

  return (
    <AuthShell title={t("home.wantWork")} subtitle="Free profile in 3 quick steps. No resume needed.">
      {/* Progress */}
      <ol className="mb-6 flex items-center gap-2" aria-label="Steps">
        {steps.map((s, i) => (
          <li key={s} className="flex flex-1 items-center gap-2">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display font-bold transition ${i < step ? "bg-sea-500 text-white" : i === step ? "bg-ocean-500 text-white ring-4 ring-ocean-100" : "bg-sand-100 text-ink-500"}`} aria-current={i === step ? "step" : undefined}>
              {i < step ? <Check size={18} /> : i + 1}
            </span>
            <span className={`hidden text-sm font-semibold sm:block ${i === step ? "text-ink-900" : "text-ink-500"}`}>{s}</span>
            {i < 2 && <span className={`h-1 flex-1 rounded-full ${i < step ? "bg-sea-400" : "bg-sand-200"}`} />}
          </li>
        ))}
      </ol>

      <form onSubmit={next} className="space-y-5" noValidate>
        {step === 0 && (
          <div key="s0" className="space-y-5 animate-rise">
            <Field label={t("c.name")} id="jw-name">
              <input id="jw-name" className="input" autoComplete="name" maxLength={60} value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Ramesh Kumar" />
            </Field>
            <Field label={t("c.phone")} id="jw-phone" hint="Customers can't see it until you accept their job.">
              <PhoneInput id="jw-phone" value={f.phone} onChange={(v) => set("phone", v)} />
            </Field>
            <Field label={t("c.password")} id="jw-pw" hint="At least 6 letters or numbers. Easy to remember, hard to guess.">
              <PasswordInput id="jw-pw" autoComplete="new-password" value={f.password} onChange={(e) => set("password", e.target.value)} />
            </Field>
          </div>
        )}

        {step === 1 && (
          <div key="s1" className="space-y-5 animate-rise">
            <fieldset>
              <legend className="label">{t("wj.pickServices")} <span className="font-body text-sm font-normal text-ink-500">— {t("wj.pickServicesHint")}</span></legend>
              <div className="grid grid-cols-2 gap-2">
                {CATEGORIES.map((c) => {
                  const on = f.services.includes(c.key);
                  return (
                    <button type="button" key={c.key} aria-pressed={on} onClick={() => toggle("services", c.key)} disabled={!on && f.services.length >= 6}
                      className={`flex min-h-[60px] items-center gap-2 rounded-2xl border-2 p-3 text-left transition active:scale-95 disabled:opacity-40 ${on ? "shadow-card" : "border-ink-900/10 bg-white"}`}
                      style={on ? { borderColor: c.color, background: c.color + "14" } : undefined}>
                      <c.Icon size={22} style={{ color: c.color }} className="shrink-0" />
                      <span className="font-display font-semibold leading-tight">{lang === "hi" ? c.nameHi : c.name}</span>
                      {on && <Check size={18} className="ml-auto shrink-0" style={{ color: c.color }} />}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            {skillOptions.length > 0 && (
              <div>
                <span className="label">{t("wj.skills")} <span className="font-body text-sm font-normal text-ink-500">({t("c.optional")})</span></span>
                <div className="flex flex-wrap gap-2">
                  {skillOptions.map((s) => <ChipToggle key={s} selected={f.skills.includes(s)} onClick={() => toggle("skills", s)}>{s}</ChipToggle>)}
                </div>
              </div>
            )}
            <Field label={t("wj.experience")} optional id="jw-exp">
              <div className="flex flex-wrap gap-2">
                {[["0", "New"], ["1", "1 yr"], ["3", "2–4"], ["5", "5–9"], ["10", "10+"]].map(([v, l]) => (
                  <ChipToggle key={v} selected={f.experienceYears === v} onClick={() => set("experienceYears", f.experienceYears === v ? "" : v)}>{l}</ChipToggle>
                ))}
              </div>
            </Field>
          </div>
        )}

        {step === 2 && (
          <div key="s2" className="space-y-5 animate-rise">
            <fieldset>
              <legend className="label">Where do you work?</legend>
              <LocationFields value={loc} onChange={setLoc} idPrefix="jw" />
            </fieldset>
            <Field label={t("wj.charge")} optional id="jw-charge" hint={t("wj.chargeHint")}>
              <div className="flex gap-2">
                <input id="jw-charge" className="input" inputMode="numeric" value={f.chargeAmount} onChange={(e) => set("chargeAmount", e.target.value.replace(/\D/g, ""))} placeholder="₹ e.g. 600" />
                <select aria-label="Charge per" className="input max-w-[8.5rem]" value={f.chargeUnit} onChange={(e) => set("chargeUnit", e.target.value)}>
                  <option value="day">per day</option>
                  <option value="hour">per hour</option>
                  <option value="job">per job</option>
                </select>
              </div>
            </Field>
            <div>
              <span className="label">{t("wj.languages")} <span className="font-body text-sm font-normal text-ink-500">({t("c.optional")})</span></span>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.slice(0, 10).map((l) => <ChipToggle key={l} selected={f.languages.includes(l)} onClick={() => toggle("languages", l)}>{l}</ChipToggle>)}
              </div>
            </div>
            <label className="flex items-start gap-3 rounded-2xl bg-sand-100 p-4">
              <input type="checkbox" className="mt-1 h-5 w-5 accent-ocean-500" checked={f.agree} onChange={(e) => set("agree", e.target.checked)} />
              <span className="text-[0.97rem]">{t("auth.terms")} <Link to="/terms" target="_blank" className="font-semibold text-ocean-700 underline">Read terms</Link></span>
            </label>
          </div>
        )}

        <Alert>{err}</Alert>
        <div className="flex gap-3">
          {step > 0 && <button type="button" onClick={() => { setErr(""); setStep(step - 1); }} className="btn-ghost"><ArrowLeft size={18} /> {t("c.back")}</button>}
          <button className="btn-worker flex-1" disabled={busy}>
            {step < 2 ? <>{t("c.next")} <ArrowRight size={18} /></> : busy ? "Creating…" : t("wj.done")}
          </button>
        </div>
        <p className="text-center text-[0.98rem]">{t("auth.haveAccount")} <Link to="/login?as=worker" className="font-semibold text-ocean-700 hover:underline">{t("nav.login")}</Link></p>
      </form>
    </AuthShell>
  );
}
