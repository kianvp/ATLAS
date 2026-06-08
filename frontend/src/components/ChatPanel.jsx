import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { IconSend, IconSparkles, IconBuilding } from "./Icons";

const SUGGESTIONS = [
  "Compare Tower A and Tower B",
  "Which red projects have a labour shortage?",
  "Top 2 most delayed at-risk towers",
  "How many workers on Tower C?",
  "Average progress across the portfolio",
];

// Render **bold** and newlines from the rule-based engine into JSX.
function renderText(text) {
  return text.split("\n").map((line, i) => (
    <p key={i} className={line.trim() === "" ? "h-2" : "mb-0.5"}>
      {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={j} className="font-semibold text-brand-navy">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={j}>{part}</span>
        )
      )}
    </p>
  ));
}

export default function ChatPanel({ open, onClose }) {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([
    {
      role: "bot",
      text:
        "👋 Hi, I'm **Sentinel**, your ATLAS risk assistant. Ask me about project risks, delays and what to do next — I can even combine filters in one question.",
    },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, typing]);

  const send = async (text) => {
    const msg = (text ?? input).trim();
    if (!msg || typing) return;
    setMessages((m) => [...m, { role: "user", text: msg }]);
    setInput("");
    setTyping(true);
    try {
      const res = await api.chat(msg);
      // small delay for a natural "thinking" feel
      await new Promise((r) => setTimeout(r, 450));
      setMessages((m) => [...m, { role: "bot", text: res.text, projectId: res.projectId }]);
    } catch {
      setMessages((m) => [
        ...m,
        { role: "bot", text: "⚠️ I couldn't reach the risk engine. Is the backend running?" },
      ]);
    } finally {
      setTyping(false);
    }
  };

  return (
    <>
      {/* backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/30 backdrop-blur-sm transition-opacity ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
      />
      {/* panel */}
      <div
        className={`fixed right-0 top-0 z-50 flex h-screen w-full max-w-md flex-col bg-white shadow-2xl transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* header */}
        <div className="flex items-center gap-3 border-b border-black/5 bg-brand-navy px-5 py-4 text-white">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-brand-orange">
            <IconSparkles size={18} />
          </div>
          <div className="flex-1">
            <div className="font-bold leading-none">Sentinel</div>
            <div className="mt-1 text-[11px] text-white/50">ATLAS risk assistant</div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-white/60 hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>

        {/* messages */}
        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto bg-brand-gray px-4 py-5">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
                  m.role === "user"
                    ? "rounded-br-sm bg-brand-orange text-white"
                    : "rounded-bl-sm bg-white text-brand-navy/90"
                }`}
              >
                {renderText(m.text)}
                {m.projectId && (
                  <button
                    onClick={() => {
                      navigate(`/project/${m.projectId}`);
                      onClose();
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-brand-navy px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-navyLight"
                  >
                    <IconBuilding size={13} /> Open project
                  </button>
                )}
              </div>
            </div>
          ))}
          {typing && (
            <div className="flex justify-start">
              <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-white px-4 py-3 shadow-sm">
                {[0, 1, 2].map((d) => (
                  <span
                    key={d}
                    className="h-2 w-2 animate-bounce rounded-full bg-brand-navy/30"
                    style={{ animationDelay: `${d * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* suggestions */}
        <div className="flex flex-wrap gap-2 border-t border-black/5 bg-white px-4 pt-3">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => send(s)}
              className="rounded-full border border-black/10 px-3 py-1 text-xs font-medium text-brand-navy/70 transition hover:border-brand-orange hover:text-brand-orange"
            >
              {s}
            </button>
          ))}
        </div>

        {/* input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="flex items-center gap-2 bg-white px-4 py-4"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about risk, delays, actions…"
            className="input"
          />
          <button type="submit" className="btn-primary !px-3" disabled={typing}>
            <IconSend size={18} />
          </button>
        </form>
      </div>
    </>
  );
}
