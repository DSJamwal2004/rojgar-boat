import { useCallback, useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { api } from "../lib/api";
import { timeAgo } from "../lib/format";

const QUICK = {
  customer: ["What time can you come?", "Can you bring your own tools?", "Please share your final price."],
  worker: ["I can come tomorrow.", "Please share photos of the work.", "Material cost is extra."],
};

export default function Chat({ responseId, role, title }) {
  const [data, setData] = useState(null);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  const load = useCallback(async () => {
    try {
      setData(await api(`/responses/${responseId}/messages`));
    } catch (e) {
      setErr(e.message);
    }
  }, [responseId]);

  useEffect(() => {
    load();
    const id = setInterval(() => document.visibilityState === "visible" && load(), 10000);
    return () => clearInterval(id);
  }, [load]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [data?.items?.length]);

  const send = async (msg) => {
    const body = (msg ?? text).trim();
    if (!body) return;
    setSending(true);
    setErr("");
    try {
      const r = await api(`/responses/${responseId}/messages`, { method: "POST", body: { text: body } });
      setData((d) => ({ ...d, items: [...d.items, r.message] }));
      setText("");
    } catch (e) {
      setErr(e.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-[420px] flex-col overflow-hidden rounded-3xl border border-ink-900/10 bg-sand-50">
      <div className="border-b border-ink-900/5 bg-white px-4 py-3 font-display font-bold">{title}</div>
      <div className="flex-1 space-y-2 overflow-y-auto p-4" aria-live="polite">
        {!data ? (
          <p className="text-center text-ink-500">Loading…</p>
        ) : data.items.length === 0 ? (
          <p className="mx-auto max-w-xs py-6 text-center text-ink-500">No messages yet. Say namaste and agree the details — time, work and price.</p>
        ) : (
          data.items.map((m) => (
            <div key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2 shadow-sm animate-pop ${m.mine ? "rounded-br-md bg-ocean-500 text-white" : "rounded-bl-md bg-white text-ink-900"}`}>
                <div className="whitespace-pre-wrap break-words">{m.text}</div>
                <div className={`mt-0.5 text-[0.72rem] ${m.mine ? "text-white/75" : "text-ink-500"}`}>{timeAgo(m.createdAt)}{m.mine && m.readAt ? " · seen" : ""}</div>
              </div>
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>
      {data?.canSend ? (
        <div className="border-t border-ink-900/5 bg-white p-3">
          <div className="mb-2 flex gap-2 overflow-x-auto [scrollbar-width:none]">
            {QUICK[role].map((q) => <button key={q} type="button" onClick={() => send(q)} disabled={sending} className="chip shrink-0 border border-ink-900/10 bg-sand-50 text-sm hover:bg-sand-100">{q}</button>)}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex gap-2">
            <label htmlFor={`chat-${responseId}`} className="sr-only">Message</label>
            <input id={`chat-${responseId}`} className="input min-h-[48px]" maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message…" autoComplete="off" />
            <button className="btn-worker px-4" disabled={sending || !text.trim()} aria-label="Send"><Send size={20} /></button>
          </form>
          {err && <p className="mt-1 text-sm text-coral-700">{err}</p>}
          <p className="mt-1 text-xs text-ink-500">Don't share bank details or OTPs in chat.</p>
        </div>
      ) : (
        <div className="border-t border-ink-900/5 bg-white p-3 text-center text-sm text-ink-500">This conversation is closed.</div>
      )}
    </div>
  );
}
