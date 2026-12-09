"use client";

import { useEffect, useState } from "react";

function instalado(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as any).standalone === true
  );
}

/**
 * Lembrete curto na tela de login: no iPhone o web app só existe quando
 * é adicionado pelo Safari. Chrome e navegadores de outros apps abrem
 * a página com a barra do navegador.
 */
export function DicaApp() {
  const [mostrar, setMostrar] = useState(false);
  const [safari, setSafari] = useState(true);

  useEffect(() => {
    if (instalado()) return;
    const ua = navigator.userAgent;
    const forcar = new URLSearchParams(location.search).get("pwa");
    const iphone =
      forcar === "ios" ||
      /iPhone|iPod/.test(ua) ||
      (/iPad/.test(ua) && !/Macintosh/.test(ua));
    if (!iphone) return;
    setSafari(
      forcar === "ios" ||
        (!/CriOS|FxiOS|EdgiOS|OPiOS|Instagram|FBAN|FBAV|WhatsApp/.test(ua) &&
          !ua.includes("Line/")),
    );
    setMostrar(true);
  }, []);

  if (!mostrar) return null;

  return (
    <p className="dica-app">
      {safari ? (
        <>
          Para abrir como app: <strong>Compartilhar</strong> → <strong>Adicionar à Tela de Início</strong>
        </>
      ) : (
        <>
          No iPhone só o <strong>Safari</strong> instala como app. Abra este endereço no Safari e toque em
          Compartilhar → Adicionar à Tela de Início.
        </>
      )}
    </p>
  );
}
