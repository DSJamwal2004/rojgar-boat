import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Bell, Search, Briefcase, Home, User, PlusCircle, LogOut, Languages, Shield, ClipboardList } from "lucide-react";
import { Logo } from "./Brand";
import { useAuth } from "../lib/auth";
import { useLang } from "../lib/i18n";
import { api } from "../lib/api";
import { timeAgo } from "../lib/format";

function useNotifications(enabled) {
  const [data, setData] = useState({ unread: 0, items: [] });
  const load = useCallback(async () => {
    if (!enabled || document.visibilityState === "hidden") return;
    try {
      setData(await api("/notifications"));
    } catch {
      /* ignore transient errors */
    }
  }, [enabled]);
  useEffect(() => {
    if (!enabled) { setData({ unread: 0, items: [] }); return undefined; }
    load();
    const id = setInterval(load, 30000); // every 30 s, only while the tab is visible
    const onVis = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [enabled, load]);
  return { ...data, reload: load, setData };
}

function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <button
      type="button"
      onClick={() => setLang(lang === "en" ? "hi" : "en")}
      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 font-display font-semibold text-ink-700 hover:bg-sand-100"
      aria-label={lang === "en" ? "हिन्दी में देखें" : "View in English"}
    >
      <Languages size={18} /> {lang === "en" ? "हिन्दी" : "English"}
    </button>
  );
}

function NotificationBell({ notes }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && notes.unread) {
      try {
        await api("/notifications/read-all", { method: "PUT" });
        notes.setData((d) => ({ ...d, unread: 0 }));
      } catch {
        /* ignore */
      }
    }
  };
  return (
    <div className="relative" ref={ref}>
      <button onClick={toggle} className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl text-ink-700 hover:bg-sand-100" aria-label={`${t("nav.notifications")}${notes.unread ? ` (${notes.unread} new)` : ""}`} aria-expanded={open}>
        <Bell size={21} className={notes.unread ? "animate-bob" : ""} />
        {notes.unread > 0 && (
          <span className="absolute right-1 top-1 inline-flex min-w-[20px] items-center justify-center rounded-full bg-coral-500 px-1 text-[11px] font-bold text-white ring-2 ring-white">{notes.unread > 9 ? "9+" : notes.unread}</span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-40 mt-2 w-[min(92vw,360px)] overflow-hidden rounded-3xl border border-ink-900/5 bg-white shadow-lift animate-pop">
          <div className="border-b border-ink-900/5 px-5 py-3 font-display text-lg font-bold">{t("nav.notifications")}</div>
          <div className="max-h-[60vh] overflow-y-auto">
            {notes.items.length === 0 && <p className="px-5 py-8 text-center text-ink-600">No notifications yet.</p>}
            {notes.items.map((n) => (
              <button
                key={n.id}
                onClick={() => {
                  setOpen(false);
                  if (n.link) navigate(n.link);
                }}
                className={`block w-full border-b border-ink-900/5 px-5 py-3 text-left transition hover:bg-sand-50 ${n.isRead ? "" : "bg-ocean-50/60"}`}
              >
                <div className="text-[0.97rem] text-ink-900">{n.message}</div>
                <div className="mt-0.5 text-xs text-ink-500">{timeAgo(n.createdAt)}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { user, role, logout } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const location = useLocation();
  const notes = useNotifications(Boolean(user));
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  // Refresh notifications on navigation (cheap, keeps the badge honest).
  useEffect(() => {
    notes.reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const link = ({ isActive }) =>
    `inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 font-display font-semibold transition ${isActive ? "bg-ocean-50 text-ocean-800" : "text-ink-700 hover:bg-sand-100"}`;

  const doLogout = () => {
    logout({ manual: true }); // protected pages then redirect home, not to /login
    navigate("/");
  };

  return (
    <>
      <header className={`sticky top-0 z-40 transition ${scrolled ? "bg-white/90 shadow-[0_6px_24px_-12px_rgba(15,37,64,.25)] backdrop-blur" : "bg-white/70 backdrop-blur-sm"}`}>
        <nav className="container-page flex h-16 items-center justify-between gap-3" aria-label="Main">
          <Link to="/" className="shrink-0 rounded-xl" aria-label="ROJGAR Boat home">
            <Logo />
          </Link>

          <div className="hidden items-center gap-1 md:flex">
            {role !== "worker" && <NavLink to="/find" className={link}><Search size={18} /> {t("nav.find")}</NavLink>}
            {role === "worker" && <NavLink to="/work" className={link}><Search size={18} /> {t("nav.findWork")}</NavLink>}
            {role === "customer" && <NavLink to="/post" className={link}><PlusCircle size={18} /> {t("nav.post")}</NavLink>}
            {user && <NavLink to="/dashboard" className={link}><ClipboardList size={18} /> {t("nav.dashboard")}</NavLink>}
            {user?.isAdmin && <NavLink to="/admin" className={link}><Shield size={18} /> {t("nav.admin")}</NavLink>}
          </div>

          <div className="flex items-center gap-1">
            <LangToggle />
            {user ? (
              <>
                <NotificationBell notes={notes} />
                <NavLink to="/profile" className={(p) => `${link(p)} hidden md:inline-flex`}><User size={18} /> {user.name.split(" ")[0]}</NavLink>
                <button onClick={doLogout} className="hidden min-h-[44px] items-center gap-1.5 rounded-xl px-3 font-display font-semibold text-ink-600 hover:bg-coral-50 hover:text-coral-700 md:inline-flex">
                  <LogOut size={18} /> {t("nav.logout")}
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="hidden min-h-[44px] items-center rounded-xl px-3 font-display font-semibold text-ink-700 hover:bg-sand-100 sm:inline-flex">{t("nav.login")}</Link>
                <Link to="/join" className="btn-primary btn-sm">{t("nav.join")}</Link>
              </>
            )}
          </div>
        </nav>
      </header>

      {/* Mobile bottom tab bar — big, icon-first targets */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-900/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Quick">
        <div className="grid grid-cols-4">
          {[
            { to: "/", icon: Home, label: t("nav.home"), end: true },
            role === "worker" ? { to: "/work", icon: Search, label: t("nav.findWork") } : { to: "/find", icon: Search, label: t("nav.find") },
            role === "worker" ? { to: "/dashboard", icon: Briefcase, label: t("nav.dashboard") } : { to: role ? "/post" : "/join", icon: PlusCircle, label: role ? t("nav.post") : t("nav.join") },
            user ? { to: role === "worker" ? "/profile" : "/dashboard", icon: role === "worker" ? User : ClipboardList, label: role === "worker" ? t("nav.profile") : t("nav.dashboard") } : { to: "/login", icon: User, label: t("nav.login") },
          ].map(({ to, icon: Icon, label, end }) => (
            <NavLink key={to + label} to={to} end={end} className={({ isActive }) => `flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[0.78rem] font-semibold ${isActive ? "text-ocean-600" : "text-ink-600"}`}>
              {({ isActive }) => (
                <>
                  <span className={`rounded-full px-4 py-1 transition ${isActive ? "bg-ocean-50" : ""}`}><Icon size={22} /></span>
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </>
  );
}
