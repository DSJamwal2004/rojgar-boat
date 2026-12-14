import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Wand2, Minus, Plus, CheckCircle2, AlertTriangle, Lightbulb } from "lucide-react";
import { Field, Alert, ChipToggle } from "../components/ui";
import LocationFields from "../components/LocationFields";
import VoiceButton from "../components/VoiceButton";
import { useToast } from "../components/Toast";
import { CATEGORIES, CAT, catName } from "../lib/categories";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useLang } from "../lib/i18n";
import { niceDate, rupees } from "../lib/format";

const today = () => new Date().toISOString().slice(0, 10);

export default function PostRequest() {
  const { user } = useAuth();
  const { t, lang } = useLang();
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [text, setText] = useState(params.get("text") || "");
  const [parsed, setParsed] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [f, setF] = useState({
    category: params.get("category") || "",
    title: "",
    description: "",
    skills: [],
    preferredDate: "",
    timeOfDay: "",
    duration: "",
    workersNeeded: 1,
    budgetAmount: "",
    budgetUnit: "job",
  });
  const [loc, setLoc] = useState({ city: user?.city || "", area: user?.area || "", pincode: user?.pincode || "" });
  const [err, setErr] = useState("");
  const [fieldErr, setFieldErr] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));

  const understand = async (input = text) => {
    if (!input.trim()) return;
    setParsing(true);
    setErr("");
    try {
      const r = await api("/assist/parse", { method: "POST", body: { text: input } });
      if (!r.ok) throw new Error(r.error);
      setParsed(r);
      // Fill only what was found; never overwrite with blanks.
      setF((x) => ({
        ...x,
        category: r.category || x.category,
        title: r.title || x.title,
        description: r.description || x.description,
        skills: r.skills?.length ? r.skills : x.skills,
        preferredDate: r.preferredDate || x.preferredDate,
        timeOfDay: r.timeOfDay || x.timeOfDay,
        duration: r.duration || x.duration,
        workersNeeded: r.workersNeededFound ? r.workersNeeded : x.workersNeeded,
        budgetAmount: r.budget ? String(r.budget.amount) : x.budgetAmount,
        budgetUnit: r.budget ? r.budget.unit : x.budgetUnit,
      }));
      setLoc((l) => ({ ...l, city: r.city || l.city, area: r.area || l.area, pincode: r.pincode || l.pincode }));
    } catch (e) {
      setErr(e.message);
    } finally {
      setParsing(false);
    }
  };

  useEffect(() => {
    if (params.get("text")) understand(params.get("text"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    const fe = {};
    if (!f.category) fe.category = "Choose the type of work";
    if (!loc.city && !loc.pincode && loc.latitude == null) fe.city = "Add a city or PIN code";
    setFieldErr(fe);
    if (Object.keys(fe).length) {
      setErr("Please fill the highlighted fields.");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      const r = await api("/requests", {
        method: "POST",
        body: {
          ...f,
          title: f.title || `${CAT[f.category].name} needed`,
          budgetAmount: f.budgetAmount || undefined,
          preferredDate: f.preferredDate || undefined,
          ...loc,
          mode: "open",
        },
      });
      toast("Job posted! Matching workers nearby can now see it.");
      navigate(`/requests/${r.request.id}`);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  const cat = CAT[f.category];

  return (
    <div className="container-page max-w-3xl py-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">{t("cd.newRequest")}</h1>
      <p className="mt-1 text-ink-600">Free. Workers near you will see it and respond. Your phone number stays private until you choose someone.</p>

      {/* Assistant */}
      <section className="mt-6 overflow-hidden rounded-4xl bg-gradient-to-br from-ocean-500 to-sea-500 p-1 shadow-lift">
        <div className="rounded-[1.8rem] bg-white p-5 sm:p-6">
          <label htmlFor="pr-text" className="flex items-center gap-2 font-display text-xl font-bold"><Wand2 className="text-ocean-500" /> {t("rq.describe")}</label>
          <p className="text-sm text-ink-600">Write or speak in English, Hindi or Hinglish. We'll fill the form below — you check it before posting.</p>
          <textarea id="pr-text" rows={3} className="input mt-3" value={text} onChange={(e) => setText(e.target.value)} placeholder={t("rq.describePh")} maxLength={1500} />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => understand()} disabled={!text.trim() || parsing} className="btn-worker btn-sm">
              <Wand2 size={18} /> {parsing ? "Reading…" : t("rq.understand")}
            </button>
            <VoiceButton onText={(s) => { const v = (text ? text + " " : "") + s; setText(v); understand(v); }} />
          </div>
          {parsed && (
            <div className="mt-4 space-y-2 animate-rise" aria-live="polite">
              <div className="flex flex-wrap gap-2">
                {parsed.category ? (
                  <span className="chip bg-sea-50 text-sea-800"><CheckCircle2 size={15} /> {catName(parsed.category, lang)}{parsed.categoryConfidence === "low" ? " (please check)" : ""}</span>
                ) : (
                  <span className="chip bg-sun-50 text-sun-700"><AlertTriangle size={15} /> Type of work not clear</span>
                )}
                {parsed.preferredDate && <span className="chip bg-sea-50 text-sea-800"><CheckCircle2 size={15} /> {niceDate(parsed.preferredDate)}{parsed.timeOfDay ? `, ${parsed.timeOfDay}` : ""}</span>}
                {parsed.workersNeededFound && <span className="chip bg-sea-50 text-sea-800"><CheckCircle2 size={15} /> {parsed.workersNeeded} worker{parsed.workersNeeded > 1 ? "s" : ""}</span>}
                {parsed.budget && <span className="chip bg-sea-50 text-sea-800"><CheckCircle2 size={15} /> {rupees(parsed.budget.amount)}/{parsed.budget.unit}</span>}
                {(parsed.city || parsed.pincode) && <span className="chip bg-sea-50 text-sea-800"><CheckCircle2 size={15} /> {[parsed.area, parsed.city, parsed.pincode].filter(Boolean).join(", ")}</span>}
                {parsed.duration && <span className="chip bg-sea-50 text-sea-800"><CheckCircle2 size={15} /> {parsed.duration}</span>}
              </div>
              {parsed.tips.length > 0 && (
                <ul className="space-y-1 text-sm text-ink-700">
                  {parsed.tips.map((tip) => <li key={tip} className="flex gap-2"><Lightbulb size={16} className="mt-0.5 shrink-0 text-sun-600" />{tip}</li>)}
                </ul>
              )}
              {parsed.alternatives?.length > 0 && parsed.categoryConfidence !== "high" && (
                <div className="text-sm">Or did you mean: {parsed.alternatives.map((a) => <button key={a} type="button" onClick={() => set("category", a)} className="ml-1 font-semibold text-ocean-700 underline">{catName(a, lang)}</button>)}</div>
              )}
            </div>
          )}
        </div>
      </section>

      <form onSubmit={submit} className="mt-8 space-y-7" noValidate>
        <fieldset>
          <legend className="label text-xl">{t("rq.whatNeed")}</legend>
          {fieldErr.category && <p className="mb-2 text-sm font-medium text-coral-700">{fieldErr.category}</p>}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {CATEGORIES.map((c) => (
              <button
                type="button"
                key={c.key}
                aria-pressed={f.category === c.key}
                onClick={() => setF((x) => ({ ...x, category: c.key, skills: x.category === c.key ? x.skills : [] }))}
                className={`flex min-h-[64px] items-center gap-2 rounded-2xl border-2 p-3 text-left transition active:scale-95 ${f.category === c.key ? "shadow-card" : "border-ink-900/10 bg-white hover:border-ink-900/25"}`}
                style={f.category === c.key ? { borderColor: c.color, background: c.color + "14" } : undefined}
              >
                <c.Icon size={22} style={{ color: c.color }} className="shrink-0" />
                <span className="font-display font-semibold leading-tight">{lang === "hi" ? c.nameHi : c.name}</span>
              </button>
            ))}
          </div>
        </fieldset>

        {cat && (
          <div className="animate-rise">
            <span className="label">What exactly? <span className="font-body text-sm font-normal text-ink-500">(tap any)</span></span>
            <div className="flex flex-wrap gap-2">
              {cat.skills.map((s) => (
                <ChipToggle key={s} color={cat.color} selected={f.skills.includes(s)} onClick={() => set("skills", f.skills.includes(s) ? f.skills.filter((x) => x !== s) : [...f.skills, s])}>{s}</ChipToggle>
              ))}
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("rq.title")} id="pr-title" hint="Shown to workers in the job list">
            <input id="pr-title" className="input" maxLength={100} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder={cat ? `${cat.name} needed` : "e.g. Fix leaking tap"} />
          </Field>
          <Field label={t("rq.when")} optional id="pr-date">
            <div className="flex gap-2">
              <input id="pr-date" type="date" min={today()} className="input" value={f.preferredDate} onChange={(e) => set("preferredDate", e.target.value)} />
              <select aria-label="Time of day" className="input max-w-[9.5rem]" value={f.timeOfDay} onChange={(e) => set("timeOfDay", e.target.value)}>
                <option value="">Any time</option>
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="evening">Evening</option>
              </select>
            </div>
          </Field>
        </div>

        <Field label={t("rq.details")} optional id="pr-desc">
          <textarea id="pr-desc" rows={3} className="input" maxLength={1500} value={f.description} onChange={(e) => set("description", e.target.value)} placeholder="Size of the job, materials, floor, anything useful" />
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <span className="label" id="pr-people-l">{t("rq.people")}</span>
            <div className="flex items-center gap-2" role="group" aria-labelledby="pr-people-l">
              <button type="button" className="btn-ghost h-[52px] w-[52px] p-0" aria-label="Fewer" onClick={() => set("workersNeeded", Math.max(1, f.workersNeeded - 1))}><Minus size={20} /></button>
              <span className="w-12 text-center font-display text-2xl font-bold" aria-live="polite">{f.workersNeeded}</span>
              <button type="button" className="btn-ghost h-[52px] w-[52px] p-0" aria-label="More" onClick={() => set("workersNeeded", Math.min(50, f.workersNeeded + 1))}><Plus size={20} /></button>
            </div>
          </div>
          <Field label={t("rq.duration")} optional id="pr-dur">
            <input id="pr-dur" className="input" maxLength={60} value={f.duration} onChange={(e) => set("duration", e.target.value)} placeholder="e.g. Half day, 3 days" />
          </Field>
          <Field label={t("rq.budget")} optional id="pr-budget" hint="Only a guide. You agree the final price with the worker.">
            <div className="flex gap-2">
              <input id="pr-budget" className="input" inputMode="numeric" value={f.budgetAmount} onChange={(e) => set("budgetAmount", e.target.value.replace(/\D/g, ""))} placeholder="₹" />
              <select aria-label="Budget per" className="input max-w-[7.5rem]" value={f.budgetUnit} onChange={(e) => set("budgetUnit", e.target.value)}>
                <option value="job">total</option>
                <option value="day">per day</option>
                <option value="hour">per hour</option>
              </select>
            </div>
          </Field>
        </div>

        <fieldset>
          <legend className="label text-xl">Where is the work?</legend>
          <LocationFields value={loc} onChange={setLoc} idPrefix="pr" errors={fieldErr} />
          <p className="hint">Workers see only the area and city — never your full address.</p>
        </fieldset>

        <Alert>{err}</Alert>
        <div className="sticky bottom-20 z-10 md:static">
          <button className="btn-customer w-full text-lg" disabled={busy}>{busy ? "Posting…" : t("rq.post")}</button>
        </div>
      </form>
    </div>
  );
}
