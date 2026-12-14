import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Camera, ImagePlus, Trash2, Eye } from "lucide-react";
import { Avatar, Field, Alert, ChipToggle } from "../components/ui";
import LocationFields from "../components/LocationFields";
import { useToast } from "../components/Toast";
import { CATEGORIES, CAT, LANGUAGES } from "../lib/categories";
import { api, assetUrl } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useLang } from "../lib/i18n";
import { DAYS } from "../lib/format";

function PhotoUpload({ url, name, endpoint, onUploaded }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const pick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return toast("Photo is too large (max 3 MB).", "error");
    const form = new FormData();
    form.append("photo", file);
    setBusy(true);
    try {
      const r = await api(endpoint, { method: "POST", form });
      onUploaded(r);
      toast("Photo updated");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex items-center gap-4">
      <div className="relative">
        <Avatar name={name} url={url} size={96} />
        {busy && <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-white/70 text-sm font-semibold">Uploading…</div>}
      </div>
      <div>
        <button type="button" className="btn-soft btn-sm" onClick={() => input.current?.click()} disabled={busy}><Camera size={17} /> Change photo</button>
        <p className="hint">JPG, PNG or WEBP · max 3 MB</p>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />
      </div>
    </div>
  );
}

function WorkerProfile() {
  const { user, updateUser } = useAuth();
  const { lang } = useLang();
  const toast = useToast();
  const [f, setF] = useState({
    name: user.name,
    services: user.services || [],
    skills: user.skills || [],
    experienceYears: String(user.experienceYears ?? ""),
    bio: user.bio || "",
    languages: user.languages || [],
    chargeAmount: user.charge ? String(user.charge.amount) : "",
    chargeUnit: user.charge?.unit || "day",
    travelRadiusKm: user.travelRadiusKm || 10,
  });
  const [loc, setLoc] = useState({ city: user.city, area: user.area, pincode: user.pincode });
  const [days, setDays] = useState(user.availability?.days || [0, 1, 2, 3, 4, 5, 6]);
  const [availNote, setAvailNote] = useState(user.availability?.note || "");
  const [workPhotos, setWorkPhotos] = useState(user.workPhotos || []);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const toggle = (k, v) => setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));
  const workInput = useRef(null);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const body = { ...f, ...loc, experienceYears: f.experienceYears || 0, chargeAmount: f.chargeAmount === "" ? null : f.chargeAmount };
      // "Remove" in the location picker clears saved GPS; untouched means keep it.
      if ("latitude" in loc && loc.latitude === undefined) body.clearGps = true;
      const r = await api("/workers/me", { method: "PUT", body });
      await api("/workers/me/availability", { method: "PUT", body: { days, note: availNote } });
      updateUser({ ...r.worker, availability: { ...r.worker.availability, days, note: availNote } });
      toast("Profile saved");
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  const addWorkPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const form = new FormData();
    form.append("photo", file);
    try {
      const r = await api("/workers/me/work-photos", { method: "POST", form });
      setWorkPhotos(r.workPhotos);
      updateUser({ workPhotos: r.workPhotos });
    } catch (e2) {
      toast(e2.message, "error");
    }
  };
  const removeWorkPhoto = async (i) => {
    try {
      const r = await api(`/workers/me/work-photos/${i}`, { method: "DELETE" });
      setWorkPhotos(r.workPhotos);
      updateUser({ workPhotos: r.workPhotos });
    } catch (e2) {
      toast(e2.message, "error");
    }
  };

  const skillOptions = [...new Set([...f.services.flatMap((s) => CAT[s]?.skills || []), ...f.skills])];

  return (
    <form onSubmit={save} className="space-y-6">
      <section className="card space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PhotoUpload url={user.profilePhotoUrl} name={user.name} endpoint="/workers/me/photo" onUploaded={(r) => updateUser({ profilePhotoUrl: r.url })} />
          <Link to={`/workers/${user.id}`} className="btn-ghost btn-sm"><Eye size={17} /> See how customers see you</Link>
        </div>
        <Field label="Name" id="pf-name"><input id="pf-name" className="input" maxLength={60} value={f.name} onChange={(e) => set("name", e.target.value)} /></Field>
        <Field label="About you" optional id="pf-bio" hint="1–3 lines. What you do well, tools you bring. Please don't add qualifications you don't have.">
          <textarea id="pf-bio" rows={3} className="input" maxLength={500} value={f.bio} onChange={(e) => set("bio", e.target.value)} />
        </Field>
        <p className="text-sm text-ink-600">Mobile: <b>+91 {user.phone}</b> · private, shared only after a job is agreed.</p>
      </section>

      <section className="card space-y-5 p-6">
        <h2 className="text-xl font-bold">Your work</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CATEGORIES.map((c) => {
            const on = f.services.includes(c.key);
            return (
              <button type="button" key={c.key} aria-pressed={on} onClick={() => toggle("services", c.key)} disabled={!on && f.services.length >= 6}
                className={`flex min-h-[56px] items-center gap-2 rounded-2xl border-2 p-3 text-left transition disabled:opacity-40 ${on ? "" : "border-ink-900/10 bg-white"}`}
                style={on ? { borderColor: c.color, background: c.color + "14" } : undefined}>
                <c.Icon size={20} style={{ color: c.color }} className="shrink-0" />
                <span className="font-display font-semibold leading-tight">{lang === "hi" ? c.nameHi : c.name}</span>
              </button>
            );
          })}
        </div>
        {skillOptions.length > 0 && (
          <div>
            <span className="label">Skills</span>
            <div className="flex flex-wrap gap-2">{skillOptions.map((s) => <ChipToggle key={s} selected={f.skills.includes(s)} onClick={() => toggle("skills", s)}>{s}</ChipToggle>)}</div>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Years of experience" id="pf-exp"><input id="pf-exp" className="input" inputMode="numeric" value={f.experienceYears} onChange={(e) => set("experienceYears", e.target.value.replace(/\D/g, "").slice(0, 2))} /></Field>
          <Field label="Usual charge ₹" optional id="pf-charge" hint="A guide only. You agree the final price with each customer.">
            <div className="flex gap-2">
              <input id="pf-charge" className="input" inputMode="numeric" value={f.chargeAmount} onChange={(e) => set("chargeAmount", e.target.value.replace(/\D/g, ""))} />
              <select aria-label="Charge per" className="input max-w-[8.5rem]" value={f.chargeUnit} onChange={(e) => set("chargeUnit", e.target.value)}>
                <option value="day">per day</option><option value="hour">per hour</option><option value="job">per job</option>
              </select>
            </div>
          </Field>
        </div>
        <div>
          <span className="label">Languages</span>
          <div className="flex flex-wrap gap-2">{LANGUAGES.map((l) => <ChipToggle key={l} selected={f.languages.includes(l)} onClick={() => toggle("languages", l)}>{l}</ChipToggle>)}</div>
        </div>
      </section>

      <section className="card space-y-5 p-6">
        <h2 className="text-xl font-bold">When & where</h2>
        <div>
          <span className="label">Days you usually work</span>
          <div className="flex flex-wrap gap-2">
            {DAYS.map((d, i) => (
              <button key={d} type="button" aria-pressed={days.includes(i)} onClick={() => setDays(days.includes(i) ? days.filter((x) => x !== i) : [...days, i].sort())} className={`h-12 w-14 rounded-2xl font-display font-bold transition ${days.includes(i) ? "bg-sea-500 text-white shadow" : "bg-sand-100 text-ink-600"}`}>{d}</button>
            ))}
          </div>
        </div>
        <Field label="Note for customers" optional id="pf-avnote"><input id="pf-avnote" className="input" maxLength={120} value={availNote} onChange={(e) => setAvailNote(e.target.value)} placeholder="e.g. Free after 4 pm on weekdays" /></Field>
        <LocationFields value={loc} onChange={setLoc} idPrefix="pf" />
        {user.hasGps && !("latitude" in loc) && <p className="text-sm text-sea-700">📍 Your exact location is saved (used only to measure distance). Tap "Use my location" to update it.</p>}
        <Field label={`How far will you travel? ${f.travelRadiusKm} km`} id="pf-radius">
          <input id="pf-radius" type="range" min={1} max={50} value={f.travelRadiusKm} onChange={(e) => set("travelRadiusKm", Number(e.target.value))} className="w-full accent-ocean-500" />
        </Field>
      </section>

      <section className="card p-6">
        <h2 className="text-xl font-bold">Photos of your work</h2>
        <p className="text-ink-600">Up to 8 photos. Real photos of your own work only.</p>
        <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {workPhotos.map((u, i) => (
            <div key={u} className="group relative">
              <img src={assetUrl(u)} alt={`Work ${i + 1}`} className="aspect-square w-full rounded-2xl object-cover" loading="lazy" />
              <button type="button" onClick={() => removeWorkPhoto(i)} className="absolute right-1 top-1 rounded-xl bg-white/90 p-2 text-coral-600 shadow" aria-label="Remove photo"><Trash2 size={16} /></button>
            </div>
          ))}
          {workPhotos.length < 8 && (
            <button type="button" onClick={() => workInput.current?.click()} className="flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-ink-900/20 text-ink-600 hover:border-ocean-400 hover:text-ocean-700">
              <ImagePlus size={26} /> <span className="text-sm font-semibold">Add photo</span>
            </button>
          )}
          <input ref={workInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={addWorkPhoto} />
        </div>
      </section>

      <Alert>{err}</Alert>
      <div className="sticky bottom-20 z-10 md:static">
        <button className="btn-worker w-full text-lg" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>
      </div>
    </form>
  );
}

function CustomerProfile() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ name: user.name, organization: user.organization || "", email: user.email || "" });
  const [loc, setLoc] = useState({ city: user.city, area: user.area, pincode: user.pincode });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const r = await api("/customers/me", { method: "PUT", body: { ...f, city: loc.city, area: loc.area, pincode: loc.pincode } });
      updateUser(r.customer);
      toast("Profile saved");
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={save} className="card space-y-5 p-6">
      <PhotoUpload url={user.profilePhotoUrl} name={user.name} endpoint="/customers/me/photo" onUploaded={(r) => updateUser({ profilePhotoUrl: r.url })} />
      <Field label="Name" id="cp-name"><input id="cp-name" className="input" maxLength={60} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <Field label="Shop / business" optional id="cp-org"><input id="cp-org" className="input" maxLength={100} value={f.organization} onChange={(e) => setF({ ...f, organization: e.target.value })} /></Field>
      <Field label="Email" optional id="cp-email"><input id="cp-email" type="email" className="input" maxLength={120} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
      <p className="text-sm text-ink-600">Mobile: <b>+91 {user.phone}</b> · shared with a worker only after you both agree on a job.</p>
      <div>
        <span className="label">Your usual location</span>
        <p className="hint mb-3">Used to show workers near you. Only area and city are ever shown to workers.</p>
        <LocationFields value={loc} onChange={setLoc} idPrefix="cp" />
      </div>
      <Alert>{err}</Alert>
      <button className="btn-customer w-full" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
    </form>
  );
}

export default function Profile() {
  const { role } = useAuth();
  return (
    <div className="container-page max-w-3xl py-8">
      <h1 className="mb-6 text-3xl font-extrabold sm:text-4xl">My profile</h1>
      {role === "worker" ? <WorkerProfile /> : <CustomerProfile />}
    </div>
  );
}
