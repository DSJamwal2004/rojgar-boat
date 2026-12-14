import { useEffect, useState } from "react";
import { LocateFixed, CheckCircle2 } from "lucide-react";
import { Field } from "./ui";
import { useLang } from "../lib/i18n";
import { api } from "../lib/api";

let cityCache = null;

// City + area + PIN, with optional "use my location". GPS is never required.
export default function LocationFields({ value, onChange, showArea = true, idPrefix = "loc", errors = {} }) {
  const { t } = useLang();
  const [cities, setCities] = useState(cityCache || []);
  const [gpsState, setGpsState] = useState(value.latitude != null ? "ok" : "idle");
  const [gpsMsg, setGpsMsg] = useState("");

  useEffect(() => {
    if (cityCache) return;
    api("/meta/cities").then((c) => {
      cityCache = c;
      setCities(c);
    }).catch(() => {});
  }, []);

  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });

  const useGps = () => {
    if (!navigator.geolocation) {
      setGpsMsg("Your phone/browser doesn't support location. Type your city or PIN code instead.");
      return;
    }
    setGpsState("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({ ...value, latitude: +pos.coords.latitude.toFixed(5), longitude: +pos.coords.longitude.toFixed(5) });
        setGpsState("ok");
        setGpsMsg("");
      },
      () => {
        setGpsState("idle");
        setGpsMsg("Location permission was not given. That's okay — your city or PIN code is enough.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("c.city")} id={`${idPrefix}-city`} error={errors.city}>
          <input id={`${idPrefix}-city`} className="input" list={`${idPrefix}-cities`} value={value.city || ""} onChange={set("city")} placeholder="e.g. Pune" autoComplete="address-level2" />
          <datalist id={`${idPrefix}-cities`}>{cities.map((c) => <option key={c} value={c} />)}</datalist>
        </Field>
        <Field label={t("c.pincode")} id={`${idPrefix}-pin`} optional error={errors.pincode}>
          <input id={`${idPrefix}-pin`} className="input" inputMode="numeric" maxLength={6} pattern="[1-9][0-9]{5}" value={value.pincode || ""} onChange={(e) => onChange({ ...value, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) })} placeholder="6 digits" autoComplete="postal-code" />
        </Field>
      </div>
      {showArea && (
        <Field label={t("c.area")} id={`${idPrefix}-area`} optional>
          <input id={`${idPrefix}-area`} className="input" value={value.area || ""} onChange={set("area")} placeholder="e.g. Kothrud" />
        </Field>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={useGps} className="btn-soft btn-sm" disabled={gpsState === "loading"}>
          {gpsState === "ok" ? <CheckCircle2 size={18} className="text-sea-600" /> : <LocateFixed size={18} />}
          {gpsState === "loading" ? "Finding you…" : gpsState === "ok" ? t("c.gpsOk") : t("c.useGps")}
        </button>
        {gpsState === "ok" && (
          <button type="button" className="text-sm font-semibold text-ink-600 underline" onClick={() => { onChange({ ...value, latitude: undefined, longitude: undefined }); setGpsState("idle"); }}>
            Remove
          </button>
        )}
        <span className="text-sm text-ink-500">Optional · used only to measure distance, never shown to others</span>
      </div>
      {gpsMsg && <p className="text-sm text-sun-700">{gpsMsg}</p>}
    </div>
  );
}
