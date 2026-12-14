// The original ROJGAR Boat visual elements — sail-boat, sun, clouds and waves —
// redrawn as reusable pieces.

export function BoatMark({ size = 40, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="18" fill="#0ea5e9" />
      <path d="M33 10v30h15z" fill="#ff6b5b" />
      <path d="M31 16v24H19z" fill="#fff" />
      <path d="M33 9l7 3-7 3z" fill="#ffd93d" />
      <path d="M10 42h44l-7 11H17z" fill="#9a5b2e" />
      <path d="M6 56c5 0 5-3 10-3s5 3 10 3 5-3 10-3 5 3 10 3 5-3 10-3" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ className = "" }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BoatMark size={38} />
      <span className="font-display text-[1.35rem] font-extrabold tracking-tight text-ink-900 leading-none">
        ROJGAR <span className="text-ocean-500">Boat</span>
      </span>
    </span>
  );
}

export function Sailboat({ className = "", size = 120 }) {
  return (
    <svg width={size} height={size * 0.8} viewBox="0 0 120 96" className={className} aria-hidden="true">
      <path d="M58 8v58h40z" fill="#ff6b5b" />
      <path d="M58 8v58h40z" fill="url(#sailShade)" opacity=".25" />
      <path d="M54 20v46H24z" fill="#fff" stroke="#e2e8f0" strokeWidth="1.5" />
      <path d="M58 5l13 5-13 5z" fill="#ffd93d" />
      <rect x="55" y="5" width="3.5" height="64" rx="1.5" fill="#7c4a24" />
      <path d="M12 68h96l-14 20H26z" fill="#9a5b2e" />
      <path d="M12 68h96l-3 5H15z" fill="#b87444" />
      <circle cx="40" cy="78" r="3" fill="#ffd93d" />
      <circle cx="60" cy="78" r="3" fill="#ffd93d" />
      <circle cx="80" cy="78" r="3" fill="#ffd93d" />
      <defs>
        <linearGradient id="sailShade" x1="0" x2="1">
          <stop offset="0" stopColor="#000" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function Sun({ size = 92, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} aria-hidden="true">
      <g className="origin-center animate-spinslow" style={{ transformOrigin: "50px 50px" }}>
        {[...Array(12)].map((_, i) => (
          <line key={i} x1="50" y1="4" x2="50" y2="16" stroke="#fdb813" strokeWidth="4" strokeLinecap="round" transform={`rotate(${i * 30} 50 50)`} />
        ))}
      </g>
      <circle cx="50" cy="50" r="24" fill="url(#sunG)" />
      <defs>
        <radialGradient id="sunG">
          <stop offset="0" stopColor="#fff3c4" />
          <stop offset=".6" stopColor="#ffd93d" />
          <stop offset="1" stopColor="#fdb813" />
        </radialGradient>
      </defs>
    </svg>
  );
}

export function Waves({ className = "", color = "#0ea5e9", tone = "#fffcf7" }) {
  return (
    <div className={`pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden ${className}`} aria-hidden="true">
      <svg viewBox="0 0 1440 160" preserveAspectRatio="none" className="relative block h-24 w-[200%] animate-sway-slow sm:h-32">
        <path fill={color} fillOpacity=".25" d="M0,64L60,74.7C120,85,240,107,360,101.3C480,96,600,64,720,58.7C840,53,960,75,1080,85.3C1200,96,1320,96,1380,96L1440,96L1440,160L0,160Z" />
      </svg>
      <svg viewBox="0 0 1440 160" preserveAspectRatio="none" className="absolute bottom-0 block h-20 w-[200%] animate-sway sm:h-24">
        <path fill={color} fillOpacity=".45" d="M0,96L48,90.7C96,85,192,75,288,80C384,85,480,107,576,112C672,117,768,107,864,90.7C960,75,1056,53,1152,58.7C1248,64,1344,96,1392,112L1440,128L1440,160L0,160Z" />
      </svg>
      <svg viewBox="0 0 1440 80" preserveAspectRatio="none" className="absolute bottom-0 block h-10 w-full sm:h-14">
        <path fill={tone} d="M0,40C240,80,480,0,720,26.7C960,53,1200,53,1440,26.7L1440,80L0,80Z" />
      </svg>
    </div>
  );
}

export function Clouds() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="cloud animate-drift" style={{ width: 120, height: 34, top: 70, animationDuration: "70s" }} />
      <div className="cloud animate-drift" style={{ width: 90, height: 28, top: 150, animationDuration: "95s", animationDelay: "-40s" }} />
      <div className="cloud animate-drift hidden sm:block" style={{ width: 140, height: 40, top: 40, animationDuration: "110s", animationDelay: "-70s" }} />
    </div>
  );
}

export function BoatLoader({ label = "Loading…" }) {
  return (
    <div className="flex flex-col items-center justify-center py-16" role="status" aria-live="polite">
      <div className="animate-bob">
        <Sailboat size={84} />
      </div>
      <svg width="140" height="18" viewBox="0 0 140 18" className="-mt-1" aria-hidden="true">
        <path d="M0 9 Q 17.5 2, 35 9 T 70 9 T 105 9 T 140 9" fill="none" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
      </svg>
      <p className="mt-4 font-display text-ink-600">{label}</p>
    </div>
  );
}
