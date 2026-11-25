"use client";

import { FormEvent, useState } from "react";

type Message = { role: "user" | "assistant"; content: string };

export default function FloatingAISupport() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: "Olá! 👋 Sou a Ginga IA. Posso ajudar com produtos, compatibilidade, instalação, pagamentos e dúvidas sobre a loja." },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const message = input.trim();
    if (!message || busy) return;
    const next: Message[] = [...messages, { role: "user", content: message }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const response = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-10) }),
      });
      const data = await response.json();
      setMessages((current) => [...current, {
        role: "assistant",
        content: data.reply || "Não consegui responder agora. Tente novamente mais tarde.",
      }]);
    } catch {
      setMessages((current) => [...current, {
        role: "assistant",
        content: "Não consegui conectar ao atendimento neste momento. Tente novamente em instantes.",
      }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="floating-ai">
      {open && (
        <section className="floating-ai-panel" aria-label="Atendimento virtual Ginga IA">
          <header className="floating-ai-header">
            <span className="floating-ai-avatar">✦</span>
            <div><b>GINGA IA</b><small>ATENDIMENTO VIRTUAL</small></div>
            <button type="button" className="floating-ai-close" onClick={() => setOpen(false)} aria-label="Fechar atendimento">×</button>
          </header>
          <div className="floating-ai-messages" aria-live="polite" aria-relevant="additions">
            {messages.map((item, index) => (
              <div className={`floating-ai-message ${item.role}`} key={index}>
                <small>{item.role === "user" ? "VOCÊ" : "GINGA IA"}</small>
                <p>{item.content}</p>
              </div>
            ))}
            {busy && <div className="floating-ai-message assistant"><small>GINGA IA</small><p>Preparando resposta…</p></div>}
          </div>
          <form className="floating-ai-form" onSubmit={send}>
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Digite sua dúvida..." maxLength={1000} aria-label="Sua mensagem" />
            <button type="submit" disabled={busy || !input.trim()} aria-label="Enviar mensagem">➤</button>
          </form>
          <p className="floating-ai-disclaimer">Não envie senhas, códigos ou dados bancários. A IA não confirma pagamentos nem consulta pedidos.</p>
        </section>
      )}
      <button type="button" className={`floating-ai-launcher ${open ? "is-open" : ""}`} onClick={() => setOpen((value) => !value)} aria-label={open ? "Fechar Ginga IA" : "Abrir atendimento Ginga IA"} aria-expanded={open}>
        {open ? "×" : <><span>✦</span><b>Fale com a Ginga IA</b></>}
      </button>
    </div>
  );
}
