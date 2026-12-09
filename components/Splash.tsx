"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export function SplashInicio({ ativo }: { ativo: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [visivel, setVisivel] = useState(true);
  const [saindo, setSaindo] = useState(false);
  const [montado, setMontado] = useState(false);

  useEffect(() => {
    setMontado(true);
  }, []);

  useEffect(() => {
    if (!ativo) return;
    // rede de segurança: se o vídeo não rodar, a splash sai do mesmo jeito
    const timer = window.setTimeout(sair, 5600);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativo]);

  function sair() {
    if (saindo) return;
    setSaindo(true);
    window.setTimeout(() => {
      setVisivel(false);
      window.history.replaceState({}, "", "/");
    }, 380);
  }

  if (!ativo || !visivel || !montado) return null;

  // fora do <Tela>: a animação de entrada da tela cria um contexto de
  // transform que quebraria o position: fixed da splash (ela esticava
  // junto com o documento inteiro).
  return createPortal(
    <div
      className={`splash ${saindo ? "splash--saindo" : ""}`}
      role="status"
      aria-label="Caldo de Cana Filmes"
      onClick={sair}
      onKeyDown={(e) => {
        if (e.key === "Escape" || e.key === "Enter") sair();
      }}
    >
      <video
        ref={video}
        className="splash__video"
        poster="/animacao/caldo-logo-poster.jpg"
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={sair}
      >
        <source src="/animacao/caldo-logo-9x16.mp4" media="(max-aspect-ratio: 4/5)" />
        <source src="/animacao/caldo-logo-1080.mp4" />
      </video>
      <p className="splash__pular">toque para entrar</p>
    </div>,
    document.body,
  );
}
