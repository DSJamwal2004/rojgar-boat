import { Sailboat, Waves, Clouds } from "./Brand";

export default function AuthShell({ title, subtitle, children, tone = "ocean" }) {
  return (
    <div className="sky relative min-h-[calc(100vh-4rem)] overflow-hidden pb-40 pt-8 sm:pt-12">
      <Clouds />
      <div className="container-page relative z-10 max-w-xl">
        <div className="card p-6 sm:p-8 animate-pop">
          <div className="mb-5 flex items-center gap-3">
            <div className="animate-bob"><Sailboat size={56} /></div>
            <div>
              <h1 className="text-3xl font-extrabold">{title}</h1>
              {subtitle && <p className="text-ink-600">{subtitle}</p>}
            </div>
          </div>
          {children}
        </div>
      </div>
      <Waves color={tone === "sea" ? "#10b981" : "#0ea5e9"} />
    </div>
  );
}

export function PasswordInput({ id, value, onChange, autoComplete = "current-password" }) {
  return (
    <div className="relative">
      <input id={id} type="password" className="input pr-20" value={value} onChange={onChange} autoComplete={autoComplete} minLength={6} required />
      <button
        type="button"
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xl px-3 py-2 text-sm font-semibold text-ocean-700 hover:bg-ocean-50"
        onClick={(e) => {
          const input = e.currentTarget.previousSibling;
          input.type = input.type === "password" ? "text" : "password";
          e.currentTarget.textContent = input.type === "password" ? "Show" : "Hide";
        }}
      >
        Show
      </button>
    </div>
  );
}

export function PhoneInput({ id, value, onChange }) {
  return (
    <div className="flex items-stretch">
      <span className="inline-flex items-center rounded-l-2xl border-2 border-r-0 border-ink-900/10 bg-sand-100 px-3 font-semibold text-ink-700">+91</span>
      <input
        id={id}
        className="input rounded-l-none"
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        maxLength={10}
        placeholder="10-digit mobile number"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 10))}
        required
      />
    </div>
  );
}
