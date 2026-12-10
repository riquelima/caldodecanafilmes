"use client";

import { useEffect, useRef } from "react";

/**
 * A marca em movimento (o mesmo render da splash), em um selo redondo.
 * O vídeo é maior que o selo e fica centralizado: o copo aparece inteiro,
 * sem a moldura creme sobrando.
 */
export function MarcaAnimada({ tamanho = 54 }: { tamanho?: number }) {
  const video = useRef<HTMLVideoElement>(null);
  const videoTamanho = Math.round(tamanho * 1.18);

  useEffect(() => {
    const el = video.current;
    if (!el) return;

    // no iPhone, o modo de economia de energia bloqueia o autoplay:
    // tenta de novo no primeiro toque da pessoa
    const tocar = () => {
      el.play().catch(() => {});
    };
    el.play().catch(() => {
      window.addEventListener("pointerdown", tocar, { once: true });
    });
    return () => window.removeEventListener("pointerdown", tocar);
  }, []);

  return (
    <span
      className="marca-animada"
      style={{ width: tamanho, height: tamanho }}
      aria-hidden
    >
      <video
        ref={video}
        className="marca-animada__video"
        style={{ width: videoTamanho, height: videoTamanho }}
        src="/animacao/caldo-logo-1080.mp4"
        poster="/animacao/caldo-logo-poster.jpg"
        autoPlay
        muted
        playsInline
        loop
        preload="auto"
      />
    </span>
  );
}
