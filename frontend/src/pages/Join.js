import { Link, useSearchParams } from "react-router-dom";
import { Hammer, HandHeart, ArrowRight } from "lucide-react";
import AuthShell from "../components/AuthShell";
import { useLang } from "../lib/i18n";

export default function Join() {
  const { t } = useLang();
  const [params] = useSearchParams();
  const q = params.toString() ? `?${params}` : "";
  return (
    <AuthShell title={t("auth.joinTitle")} subtitle={t("auth.joinSub")}>
      <div className="grid gap-3">
        <Link to={`/join/worker${q}`} className="group flex items-center gap-4 rounded-3xl border-2 border-ocean-200 bg-ocean-50 p-5 transition hover:-translate-y-0.5 hover:border-ocean-400">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ocean-500 text-white"><Hammer size={28} /></span>
          <span className="flex-1">
            <span className="block font-display text-xl font-bold">{t("home.wantWork")}</span>
            <span className="text-ink-600">{t("home.wantWorkSub")}</span>
          </span>
          <ArrowRight className="text-ocean-600 transition group-hover:translate-x-1" />
        </Link>
        <Link to={`/join/customer${q}`} className="group flex items-center gap-4 rounded-3xl border-2 border-sea-200 bg-sea-50 p-5 transition hover:-translate-y-0.5 hover:border-sea-400">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sea-500 text-white"><HandHeart size={28} /></span>
          <span className="flex-1">
            <span className="block font-display text-xl font-bold">{t("home.needWorker")}</span>
            <span className="text-ink-600">{t("home.needWorkerSub")}</span>
          </span>
          <ArrowRight className="text-sea-600 transition group-hover:translate-x-1" />
        </Link>
      </div>
      <p className="mt-5 text-center">{t("auth.haveAccount")} <Link to={`/login${q}`} className="font-semibold text-ocean-700 hover:underline">{t("nav.login")}</Link></p>
    </AuthShell>
  );
}
