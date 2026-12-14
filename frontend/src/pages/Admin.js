import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Alert, Segmented, EmptyState } from "../components/ui";
import { useToast } from "../components/Toast";
import { REASONS } from "../components/ReportButton";
import { api } from "../lib/api";
import { timeAgo } from "../lib/format";

const REASON = Object.fromEntries(REASONS);

export default function Admin() {
  const toast = useToast();
  const [overview, setOverview] = useState(null);
  const [status, setStatus] = useState("open");
  const [items, setItems] = useState(null);
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    api("/admin/overview").then(setOverview).catch((e) => setErr(e.message));
    api("/admin/reports", { query: { status } }).then((d) => setItems(d.items)).catch((e) => setErr(e.message));
  }, [status]);
  useEffect(() => {
    load();
  }, [load]);

  const act = async (fn, msg) => {
    try {
      await fn();
      toast(msg);
      load();
    } catch (e) {
      toast(e.message, "error");
    }
  };

  return (
    <div className="container-page py-8">
      <h1 className="text-3xl font-extrabold">Admin · Trust & safety</h1>
      {overview && (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[["Workers", overview.workers], ["Customers", overview.customers], ["Requests", overview.requests], ["Open reports", overview.openReports]].map(([l, v]) => (
            <div key={l} className="card p-4"><div className="font-display text-3xl font-extrabold">{v}</div><div className="text-ink-600">{l}</div></div>
          ))}
        </div>
      )}
      <div className="mt-6"><Segmented label="Status" value={status} onChange={setStatus} options={["open", "reviewing", "resolved", "dismissed"].map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))} /></div>
      <Alert>{err}</Alert>
      <div className="mt-4 space-y-3">
        {items && items.length === 0 && <EmptyState icon="🌤️" title="Nothing to review" />}
        {(items || []).map((r) => (
          <div key={r.id} className="card p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`chip ${r.isDispute ? "bg-coral-50 text-coral-800" : "bg-sun-50 text-sun-700"}`}>{r.isDispute ? "Dispute" : "Report"}</span>
              <span className="font-semibold">{REASON[r.reason] || r.reason}</span>
              <span className="text-sm text-ink-500">· by a {r.reporterRole} · {timeAgo(r.createdAt)}</span>
            </div>
            <div className="mt-2">
              Target: <b>{r.targetType}</b> —{" "}
              {r.targetType === "worker" ? <Link className="text-ocean-700 underline" to={`/workers/${r.target}`}>{r.targetName || r.target}</Link> : <span>{r.targetName || r.target}</span>}
            </div>
            {r.details && <p className="mt-1 rounded-2xl bg-sand-100 p-3 text-ink-800">{r.details}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {status !== "reviewing" && <button className="btn-soft btn-sm" onClick={() => act(() => api(`/admin/reports/${r.id}`, { method: "PUT", body: { status: "reviewing" } }), "Marked reviewing")}>Start review</button>}
              <button className="btn-customer btn-sm" onClick={() => act(() => api(`/admin/reports/${r.id}`, { method: "PUT", body: { status: "resolved" } }), "Resolved")}>Resolve</button>
              <button className="btn-ghost btn-sm" onClick={() => act(() => api(`/admin/reports/${r.id}`, { method: "PUT", body: { status: "dismissed" } }), "Dismissed")}>Dismiss</button>
              {(r.targetType === "worker" || r.targetType === "customer") && (
                <button className="btn-danger btn-sm" onClick={() => window.confirm("Suspend this account?") && act(() => api(`/admin/users/${r.targetType}/${r.target}/suspend`, { method: "PUT", body: { suspended: true } }), "Account suspended")}>Suspend account</button>
              )}
              {r.isDispute && (
                <>
                  <button className="btn-ghost btn-sm" onClick={() => act(() => api(`/admin/requests/${r.request}/resolve`, { method: "PUT", body: { status: "completed" } }), "Job settled as completed")}>Settle as completed</button>
                  <button className="btn-ghost btn-sm" onClick={() => act(() => api(`/admin/requests/${r.request}/resolve`, { method: "PUT", body: { status: "cancelled" } }), "Job settled as cancelled")}>Settle as cancelled</button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
