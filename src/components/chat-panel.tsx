"use client";

import { AnimatePresence, motion, useReducedMotion, type Variants } from "motion/react";
import { FormEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Send, Sparkles, X } from "lucide-react";

type Message = { role: "user" | "assistant"; text: string; sources?: { title: string; href: string }[] };
export const AI_CHAT = { rise: 0.3, part: 0.65, fade: 0.4, shut: 0.45, sink: 0.25 } as const;
const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;
const noop = () => () => {};

/** Door-split animation variants matching the portfolio's seam reveal. */
function variants(reduced: boolean) {
  const { rise, part, fade, shut, sink } = AI_CHAT;
  if (reduced) {
    const fadeOnly: Variants = {
      hidden: { opacity: 0 },
      open: { opacity: 1, transition: { duration: 0.2 } },
      closed: { opacity: 0, transition: { duration: 0.15 } },
    };
    return {
      door: fadeOnly,
      panel: {} as Variants,
      edge: () => ({ hidden: { opacity: 0 }, open: { opacity: 0 }, closed: { opacity: 0 } }) as Variants,
    };
  }
  const shutClip = "inset(0% 50% 0% 50% round 14px)";
  return {
    door: {
      hidden: {},
      open: {},
      closed: { opacity: 0, transition: { when: "afterChildren", duration: 0.01 } },
    } as Variants,
    panel: {
      hidden: { clipPath: shutClip },
      open: { clipPath: "inset(0% 0% 0% 0% round 14px)", transition: { delay: rise, duration: part, ease: EASE_OUT } },
      closed: { clipPath: shutClip, transition: { duration: shut, ease: EASE_IN_OUT } },
    } as Variants,
    edge: (to: string): Variants => ({
      hidden: { left: "50%", scaleY: 0, opacity: 1 },
      open: {
        left: to,
        scaleY: 1,
        opacity: 0,
        transition: {
          scaleY: { duration: rise, ease: EASE_OUT },
          left: { delay: rise, duration: part, ease: EASE_OUT },
          opacity: { delay: rise + part * 0.75, duration: fade },
        },
      },
      closed: {
        left: "50%",
        scaleY: 0,
        opacity: 1,
        transition: {
          opacity: { duration: 0.12 },
          left: { duration: shut, ease: EASE_IN_OUT },
          scaleY: { delay: shut, duration: sink, ease: EASE_IN_OUT },
        },
      },
    }),
  };
}

export default function ChatPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", text: "Hey! I’m your guide to Vamshi’s portfolio. Ask me about his projects, IIT Madras research, skills, or background." }]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState("Portfolio guide");
  const input = useRef<HTMLInputElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const reduced = (useReducedMotion() ?? false) && mounted;

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => { if (open) input.current?.focus({ preventScroll: true }); }, [open]);
  useEffect(() => { if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight; }, [open, messages, busy]);

  const send = async (text: string) => {
    if (!text.trim() || busy) return;
    const previousQuestion = [...messages].reverse().find(message => message.role === "user")?.text;
    setMessages(current => [...current, { role: "user", text: text.trim() }]);
    setQuestion("");
    setBusy(true);
    abort.current = new AbortController();
    try {
      const response = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: text.trim(), previousQuestion }), signal: abort.current.signal });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "That request didn’t go through. Please try again.");
      setMode(data.mode === "generated" ? "Portfolio AI" : "Portfolio search");
      setMessages(current => [...current, { role: "assistant", text: data.answer, sources: data.sources }]);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setMessages(current => [...current, { role: "assistant", text: error instanceof Error ? error.message : "I couldn’t connect. Please try again." }]);
    } finally { setBusy(false); input.current?.focus(); }
  };
  const submit = (event: FormEvent) => { event.preventDefault(); void send(question); };
  const v = variants(reduced);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="panel"
          className="chat-door"
          initial="hidden"
          animate="open"
          exit="closed"
          variants={v.door}
          onKeyDown={e => { if (e.key === "Escape") onClose(); }}
        >
          <motion.aside className="chat-panel" id="portfolio-chat" role="dialog" aria-labelledby="chat-title" variants={v.panel}>
            <div className="chat-header"><div className="chat-mark"><Sparkles size={18} /></div><div><h2 id="chat-title">A little guidance.</h2><span>{mode} · Only Vamshi&apos;s portfolio</span></div><button className="icon-button" onClick={onClose} aria-label="Close portfolio assistant"><X size={20} /></button></div>
            <div className="chat-messages" ref={scroll} aria-live="polite" aria-relevant="additions">{messages.map((message, i) => <div key={i} className={"chat-message " + message.role}><span className="chat-speaker">{message.role === "assistant" ? "PORTFOLIO GUIDE" : "YOU"}</span><p>{message.text}</p>{message.sources && message.sources.length > 0 && <div className="chat-sources">{message.sources.map(source => <a key={source.href} href={source.href} onClick={onClose}>{source.title}</a>)}</div>}</div>)}{busy && <div className="chat-thinking" role="status"><i /><i /><i /><span>Looking through the portfolio…</span></div>}{messages.length === 1 && <div className="chat-suggestions">{["What did he research at IIT Madras?", "Show me his projects", "What technologies does he use?"].map(text => <button key={text} onClick={() => void send(text)}>{text}<PlusSmall /></button>)}</div>}</div>
            <form className="chat-input" onSubmit={submit}><label className="sr-only" htmlFor="chat-question">Ask about Vamshi&apos;s portfolio</label><input id="chat-question" ref={input} value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask about the work…" autoComplete="off" maxLength={600} disabled={busy} /><button type="submit" disabled={busy || !question.trim()} aria-label="Send question"><Send size={17} /></button></form><p className="chat-footnote">Answers are grounded in this portfolio.</p>
          </motion.aside>
          <motion.i className="chat-edge" aria-hidden="true" variants={v.edge("0%")} />
          <motion.i className="chat-edge" aria-hidden="true" variants={v.edge("100%")} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
function PlusSmall() { return <span aria-hidden="true">+</span>; }
