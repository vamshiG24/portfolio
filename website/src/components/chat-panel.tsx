"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Send, Sparkles, X } from "lucide-react";

type Message = { role: "user" | "assistant"; text: string; sources?: { title: string; href: string }[] };
export default function ChatPanel({ onClose }: { onClose: () => void }) {
  const [messages, setMessages] = useState<Message[]>([{ role: "assistant", text: "Hey! I’m your guide to Vamshi’s portfolio. Ask me about his projects, IIT Madras research, skills, or background." }]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState("Portfolio guide");
  const input = useRef<HTMLInputElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => { input.current?.focus(); return () => abort.current?.abort(); }, []);
  useEffect(() => { if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight; }, [messages, busy]);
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
  return (
    <aside className="chat-panel" id="portfolio-chat" role="dialog" aria-labelledby="chat-title">
      <div className="chat-header"><div className="chat-mark"><Sparkles size={18} /></div><div><h2 id="chat-title">A little guidance.</h2><span>{mode} · Only Vamshi&apos;s portfolio</span></div><button className="icon-button" onClick={onClose} aria-label="Close portfolio assistant"><X size={20} /></button></div>
      <div className="chat-messages" ref={scroll} aria-live="polite" aria-relevant="additions">{messages.map((message, i) => <div key={i} className={"chat-message " + message.role}><span className="chat-speaker">{message.role === "assistant" ? "PORTFOLIO GUIDE" : "YOU"}</span><p>{message.text}</p>{message.sources && message.sources.length > 0 && <div className="chat-sources">{message.sources.map(source => <a key={source.href} href={source.href} onClick={onClose}>{source.title}</a>)}</div>}</div>)}{busy && <div className="chat-thinking" role="status"><i /><i /><i /><span>Looking through the portfolio…</span></div>}{messages.length === 1 && <div className="chat-suggestions">{["What did he research at IIT Madras?", "Show me his projects", "What technologies does he use?"].map(text => <button key={text} onClick={() => void send(text)}>{text}<PlusSmall /></button>)}</div>}</div>
      <form className="chat-input" onSubmit={submit}><label className="sr-only" htmlFor="chat-question">Ask about Vamshi&apos;s portfolio</label><input id="chat-question" ref={input} value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask about the work…" autoComplete="off" maxLength={600} disabled={busy} /><button type="submit" disabled={busy || !question.trim()} aria-label="Send question"><Send size={17} /></button></form><p className="chat-footnote">Answers are grounded in this portfolio.</p>
    </aside>
  );
}
function PlusSmall() { return <span aria-hidden="true">+</span>; }
