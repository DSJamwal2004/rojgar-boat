import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AuthShell, { PasswordInput, PhoneInput } from "../components/AuthShell";
import { Field, Alert } from "../components/ui";
import { RolePicker } from "./Login";
import { api } from "../lib/api";

export default function ForgotPassword() {
  const [params] = useSearchParams();
  const [role, setRole] = useState(params.get("as") || "");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [stage, setStage] = useState("request");
  const [msg, setMsg] = useState({ kind: "", text: "" });
  const [busy, setBusy] = useState(false);

  const run = async (fn) => {
    setBusy(true);
    setMsg({ kind: "", text: "" });
    try {
      await fn();
    } catch (e) {
      setMsg({ kind: "error", text: e.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Reset password" subtitle="We'll send a 6-digit code to your phone">
      {stage === "request" && (
        <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); if (!role) return setMsg({ kind: "error", text: "Choose Worker or Customer." }); run(async () => { const r = await api("/auth/request-otp", { method: "POST", body: { role, phone } }); setStage("verify"); setMsg({ kind: "ok", text: r.message }); }); }}>
          <RolePicker value={role} onChange={setRole} />
          <Field label="Mobile number" id="fp-phone"><PhoneInput id="fp-phone" value={phone} onChange={setPhone} /></Field>
          <Alert kind={msg.kind || "error"}>{msg.text}</Alert>
          <button className="btn-worker w-full" disabled={busy}>{busy ? "Sending…" : "Send code"}</button>
        </form>
      )}
      {stage === "verify" && (
        <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); run(async () => { const r = await api("/auth/reset-password", { method: "POST", body: { role, phone, otp, password } }); setStage("done"); setMsg({ kind: "ok", text: r.message }); }); }}>
          <Alert kind={msg.kind || "error"}>{msg.text}</Alert>
          <Field label="6-digit code" id="fp-otp" hint="SMS sending is not connected yet. In local development the code is printed in the backend console.">
            <input id="fp-otp" className="input text-center text-2xl tracking-[.5em]" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} />
          </Field>
          <Field label="New password" id="fp-pw"><PasswordInput id="fp-pw" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
          <button className="btn-worker w-full" disabled={busy}>{busy ? "Saving…" : "Change password"}</button>
          <button type="button" className="w-full text-sm font-semibold text-ocean-700" onClick={() => setStage("request")}>Send a new code</button>
        </form>
      )}
      {stage === "done" && (
        <div className="space-y-5">
          <Alert kind="ok">{msg.text}</Alert>
          <Link to={`/login?as=${role}`} className="btn-worker w-full">Log in</Link>
        </div>
      )}
    </AuthShell>
  );
}
