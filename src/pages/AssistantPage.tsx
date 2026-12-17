import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Bot, RotateCcw, Send, Sparkles, User } from "lucide-react";
import { useApp } from "../store/AppStore";
import {
  askAssistant,
  assistantWelcome,
  type AssistantAnswer,
  type AssistantItem,
} from "../lib/assistant";
import { cn } from "../lib/helpers";

interface ChatMessage extends AssistantAnswer {
  id: number;
  role: "user" | "assistant";
}

function RichLine({ line }: { line: string }) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={i} className="font-semibold text-slate-100">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

function RichText({ text }: { text: string }) {
  return (
    <div className="space-y-1.5 text-[12.5px] leading-relaxed text-slate-300">
      {text.split("\n").map((line, i) =>
        line.trim() ? (
          <p key={i}>
            <RichLine line={line} />
          </p>
        ) : (
          <div key={i} className="h-1" />
        )
      )}
    </div>
  );
}

function ItemCard({ item }: { item: AssistantItem }) {
  const isWeapon = item.image?.startsWith("weapons/");
  const inner = (
    <>
      {item.image ? (
        <div
          className={cn(
            "h-10 w-16 shrink-0 overflow-hidden rounded-md border border-ridge/50",
            isWeapon ? "bg-gradient-to-br from-white/[0.12] to-white/[0.03]" : "bg-black/30"
          )}
        >
          <img
            src={`${import.meta.env.BASE_URL}${item.image}`}
            alt=""
            loading="lazy"
            decoding="async"
            className={cn("h-full w-full", isWeapon ? "object-contain px-0.5" : "object-cover")}
          />
        </div>
      ) : null}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[12px] font-semibold text-slate-100">{item.title}</span>
          {item.href && <ArrowUpRight size={11} className="shrink-0 text-slate-600" />}
        </div>
        {item.subtitle && <div className="truncate text-[10.5px] text-slate-500">{item.subtitle}</div>}
        {item.meta && (
          <div className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-slate-400">{item.meta}</div>
        )}
      </div>
    </>
  );
  const cls =
    "flex items-start gap-2.5 rounded-lg border border-ridge/60 bg-black/20 p-2.5 text-left transition hover:border-ridge hover:bg-white/[0.03]";
  if (item.href) {
    return (
      <Link to={item.href} className={cls}>
        {inner}
      </Link>
    );
  }
  return <div className={cls}>{inner}</div>;
}

export function AssistantPage() {
  const { time, settings } = useApp();
  const idRef = useRef(2);
  const timerRef = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    { id: 1, role: "assistant", ...assistantWelcome() },
  ]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const lastQuestionRef = useRef<string | undefined>(undefined);
  const lastAnswerRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, thinking]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const send = (raw: string) => {
    const question = raw.trim();
    if (!question || thinking) return;
    const userId = idRef.current++;
    setMessages((prev) => [...prev, { id: userId, role: "user", text: question }]);
    setInput("");
    setThinking(true);
    inputRef.current?.focus();

    timerRef.current = window.setTimeout(() => {
      const answer = askAssistant(question, {
        time,
        weightUnit: settings.weightUnit,
        lastUserQuestion: lastQuestionRef.current,
        lastAssistantText: lastAnswerRef.current,
      });
      lastQuestionRef.current = question;
      lastAnswerRef.current = answer.text;
      setMessages((prev) => [...prev, { id: idRef.current++, role: "assistant", ...answer }]);
      setThinking(false);
      timerRef.current = null;
    }, 380);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    send(input);
  };

  const reset = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setThinking(false);
    setInput("");
    lastQuestionRef.current = undefined;
    lastAnswerRef.current = undefined;
    idRef.current = 2;
    setMessages([{ id: 1, role: "assistant", ...assistantWelcome() }]);
    inputRef.current?.focus();
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label mb-1">Offline-KI</div>
          <h1 className="font-display text-3xl text-slate-50">Jagd-Assistent</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">
            Frag in normaler Sprache nach Waffen, Zeiten, Trophäen, Fellen oder Reservaten – der Assistent antwortet
            direkt aus den lokalen Daten, ohne Internet.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className="chip border-moss/30 text-moss">
            <Sparkles size={10} /> Lokale KI
          </span>
          <span className="chip">Keine Cloud</span>
        </div>
      </header>

      <section className="card flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-ridge/60 bg-black/20 px-4 py-2.5">
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-moss opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-moss" />
            </span>
            <span>Bereit · antwortet aus 131 Arten, 20 Reservaten und 20 Waffen</span>
          </div>
          <button
            type="button"
            onClick={reset}
            className="btn btn-ghost btn-sm shrink-0 text-[10px] text-slate-500 hover:text-slate-200"
            title="Unterhaltung neu starten"
          >
            <RotateCcw size={11} /> Neu starten
          </button>
        </div>

        <div
          ref={scrollRef}
          className="min-h-[380px] max-h-[56vh] space-y-4 overflow-y-auto p-4 sm:p-5"
          aria-live="polite"
        >
          {messages.map((message) => {
            const isUser = message.role === "user";
            return (
              <div key={message.id} className={cn("flex items-start gap-2.5", isUser && "flex-row-reverse")}>
                <span
                  className={cn(
                    "mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border",
                    isUser
                      ? "border-brass/30 bg-brass/10 text-brass-soft"
                      : "border-moss/30 bg-moss/10 text-moss"
                  )}
                  aria-hidden
                >
                  {isUser ? <User size={13} /> : <Bot size={14} />}
                </span>

                <div className={cn("min-w-0 max-w-[88%] sm:max-w-[82%]", isUser && "flex flex-col items-end")}>
                  <div
                    className={cn(
                      "rounded-2xl border px-3.5 py-2.5",
                      isUser
                        ? "rounded-tr-sm border-brass/25 bg-brass/[0.09] text-[12.5px] leading-relaxed text-slate-100"
                        : "rounded-tl-sm border-ridge/60 bg-black/25"
                    )}
                  >
                    {isUser ? <p>{message.text}</p> : <RichText text={message.text} />}

                    {message.items && message.items.length > 0 && (
                      <div
                        className={cn(
                          "mt-3 grid gap-1.5",
                          message.items.length > 1 && "sm:grid-cols-2"
                        )}
                      >
                        {message.items.map((item, i) => (
                          <ItemCard key={`${item.title}-${i}`} item={item} />
                        ))}
                      </div>
                    )}

                    {message.links && message.links.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {message.links.map((link) => (
                          <Link
                            key={link.href + link.label}
                            to={link.href}
                            className="inline-flex items-center gap-1 rounded-md border border-ridge/70 px-2 py-1 text-[10.5px] font-semibold text-slate-300 transition hover:border-brass/40 hover:text-brass-soft"
                          >
                            {link.label} <ArrowUpRight size={10} />
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>

                  {!isUser && message.suggestions && message.suggestions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {message.suggestions.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          onClick={() => send(suggestion)}
                          disabled={thinking}
                          className="rounded-full border border-ridge/60 bg-white/[0.02] px-2.5 py-1 text-[10.5px] text-slate-400 transition hover:border-brass/40 hover:text-brass-soft disabled:opacity-50"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {thinking && (
            <div className="flex items-start gap-2.5">
              <span
                className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border border-moss/30 bg-moss/10 text-moss"
                aria-hidden
              >
                <Bot size={14} />
              </span>
              <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-ridge/60 bg-black/25 px-4 py-3.5">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-500 [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-500 [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-500" />
                <span className="ml-1 text-[10.5px] text-slate-500">durchsucht die lokalen Daten …</span>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={onSubmit} className="flex items-center gap-2 border-t border-ridge/60 bg-black/20 p-3">
          <div className="relative min-w-0 flex-1">
            <Sparkles
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brass/70"
            />
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Frage stellen, z. B. „Welche Waffe für Rothirsch?“"
              className="input h-10 pl-9 pr-3 text-[12.5px]"
              aria-label="Frage an den Jagd-Assistenten"
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <button
            type="submit"
            disabled={!input.trim() || thinking}
            className="btn btn-primary h-10 shrink-0 px-3.5"
            aria-label="Frage senden"
          >
            <Send size={14} /> <span className="hidden sm:inline">Senden</span>
          </button>
        </form>
      </section>

      <div className="flex items-start gap-2.5 rounded-xl border border-ridge/60 bg-white/[0.02] px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-500">
        <Bot size={14} className="mt-0.5 shrink-0 text-moss" />
        <p>
          <span className="font-semibold text-slate-300">So funktioniert’s:</span> Der Assistent ist eine lokale
          Regel- und Daten-KI (kein Sprachmodell in der Cloud). Er versteht Tiernamen, Reservate, Waffen, Klassen und
          Schlüsselwörter wie „Waffe“, „wann“, „wo“, „Trophäe“ oder „Fell“ – und antwortet mit den Werten aus deinem
          Offline-Feldhandbuch.
        </p>
      </div>
    </div>
  );
}
