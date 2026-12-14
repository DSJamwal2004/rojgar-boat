// Optional voice typing using the browser's built-in speech recognition.
// Shown only where the browser supports it (e.g. Chrome on Android). Free; no server involved.
import { useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { useLang } from "../lib/i18n";

const SR = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

export default function VoiceButton({ onText }) {
  const { lang } = useLang();
  const [on, setOn] = useState(false);
  const rec = useRef(null);
  if (!SR) return null;

  const toggle = () => {
    if (on) {
      rec.current?.stop();
      return;
    }
    const r = new SR();
    r.lang = lang === "hi" ? "hi-IN" : "en-IN";
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (e) => onText(Array.from(e.results).map((x) => x[0].transcript).join(" "));
    r.onend = () => setOn(false);
    r.onerror = () => setOn(false);
    rec.current = r;
    setOn(true);
    r.start();
  };

  return (
    <button type="button" onClick={toggle} className={`btn-sm btn ${on ? "bg-coral-500 text-white" : "bg-white text-ink-800 border-2 border-ink-900/10"}`} aria-pressed={on}>
      {on ? <MicOff size={18} /> : <Mic size={18} />} {on ? "Listening… tap to stop" : lang === "hi" ? "बोलकर लिखें" : "Speak"}
    </button>
  );
}
