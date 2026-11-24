"use client";

import { FormEvent, useState } from "react";

export default function Home() {
  const [serial, setSerial] = useState("");
  const [deviceId, setDeviceId] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  async function activate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("");
    setLoading(true);
    try {
      const response = await fetch("/api/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serial: serial.trim(), deviceId: deviceId.trim() }),
      });
      const result = await response.json();
      setStatus(result.message ?? (response.ok ? "Ativação concluída." : "Não foi possível ativar."));
    } catch {
      setStatus("Falha de conexão. Verifique sua internet e tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="shell">
      <nav className="topbar"><a className="brand" href="/" aria-label="Ginga PES início"><span className="brand-mark">G</span><span>GINGA <b>PES</b></span></a><span className="secure"><i /> CENTRAL DE ATIVAÇÃO</span></nav>
      <section className="hero">
        <div className="eyebrow"><span /> LICENÇA DIGITAL</div>
        <h1>Seu jogo.<br /><em>Sua paixão.</em></h1>
        <p className="intro">Ative sua licença Ginga PES para liberar o acesso ao seu patch.</p>
        <div className="panel">
          <div className="panel-head"><div><span className="step">01 / ATIVAÇÃO</span><h2>Ativar produto</h2></div><span className="lock">⌑</span></div>
          <form onSubmit={activate}>
            <label htmlFor="serial">SERIAL DE ATIVAÇÃO</label>
            <input id="serial" autoComplete="off" placeholder="XXXX-XXXX-XXXX-XXXX" value={serial} onChange={e => setSerial(e.target.value)} required minLength={4} />
            <label htmlFor="device">ID DO DISPOSITIVO</label>
            <input id="device" autoComplete="off" placeholder="Informe o ID exibido no instalador" value={deviceId} onChange={e => setDeviceId(e.target.value)} required minLength={4} />
            <button disabled={loading}>{loading ? "VALIDANDO..." : "ATIVAR LICENÇA"} <span>→</span></button>
            {status && <p className="status" role="status">{status}</p>}
          </form>
          <p className="privacy">Seus dados são utilizados somente para validar e vincular sua licença ao dispositivo informado.</p>
        </div>
        <div className="bottom-note"><span>GINGA PES</span><span>FEITO PARA QUEM VIVE FUTEBOL.</span></div>
      </section>
    </main>
  );
}
