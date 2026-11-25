"use client";

export default function FloatingSupport() {
  return (
    <div className="floating-support">
      <a
        className="floating-support-launcher"
        href="mailto:suporte.gingapes@gmail.com?subject=Suporte%20Ginga%20PES"
        aria-label="Enviar e-mail para o suporte Ginga PES"
      >
        <span aria-hidden="true">✉</span>
        <b>Falar com o suporte</b>
      </a>
    </div>
  );
}
