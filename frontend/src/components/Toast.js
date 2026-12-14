import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, AlertCircle, Info } from "lucide-react";

const ToastCtx = createContext(() => {});

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((message, kind = "ok") => {
    const id = Math.random().toString(36).slice(2);
    setItems((xs) => [...xs, { id, message, kind }]);
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 sm:bottom-6" aria-live="polite">
        {items.map((x) => {
          const Icon = x.kind === "error" ? AlertCircle : x.kind === "info" ? Info : CheckCircle2;
          const tone = x.kind === "error" ? "bg-coral-600" : x.kind === "info" ? "bg-ink-800" : "bg-sea-600";
          return (
            <div key={x.id} className={`pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl px-5 py-3 text-white shadow-lift animate-rise ${tone}`}>
              <Icon size={20} className="shrink-0" />
              <span className="font-medium">{x.message}</span>
            </div>
          );
        })}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
