"use client";

import { useEffect, useState } from "react";
import { Close } from "@/components/Icons";

type EventoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

type Plataforma = "android" | "iphone" | null;

const CHAVE_RECUSA = "caldo:pwa:recusado";
// guarda só na sessão: enquanto não instalar, o convite volta na próxima
const guardarRecusa = () => sessionStorage.setItem(CHAVE_RECUSA, "1");
const recusouAntes = () => sessionStorage.getItem(CHAVE_RECUSA) === "1";

function detectar(): Plataforma {
  // teste manual (?pwa=android / ?pwa=ios) e detecção real
  const forcar = new URLSearchParams(location.search).get("pwa");
  if (forcar === "android") return "android";
  if (forcar === "ios") return "iphone";

  const ua = navigator.userAgent;
  const iphone = /iPhone|iPod/.test(ua);
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  if (iphone || ipad) return "iphone";
  if (android) return "android";
  return null;
}

function instalado() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as any).standalone === true
  );
}

function Compartilhar() {
  return (
    <svg width="17" height="20" viewBox="0 0 17 20" fill="none" aria-hidden focusable="false">
      <path
        d="M8.5 1v11.2M8.5 1L5.2 4.3M8.5 1l3.3 3.3"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3 7.6H2.2C1.5 7.6 1 8.1 1 8.8v8.4c0 .7.5 1.2 1.2 1.2h12.6c.7 0 1.2-.5 1.2-1.2V8.8c0-.7-.5-1.2-1.2-1.2H13"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BannerInstalar() {
  const [plataforma, setPlataforma] = useState<Plataforma>(null);
  const [visivel, setVisivel] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const [evento, setEvento] = useState<EventoInstalar | null>(null);
  const [instalando, setInstalando] = useState(false);
  const [safari, setSafari] = useState(true);

  useEffect(() => {
    const instaladoAgora = instalado();
    const recusou = recusouAntes();
    const plataformaDetectada = detectar();
    // no iPhone só o Safari consegue instalar como app; Chrome e
    // navegadores de dentro de outros apps abrem como aba
    const ua = navigator.userAgent;
    const foraDoSafari =
      /CriOS|FxiOS|EdgiOS|OPiOS|Instagram|FBAN|FBAV|WhatsApp/.test(ua) || ua.includes("Line/");
    setSafari(!foraDoSafari);

    setPlataforma(plataformaDetectada);
    if (!plataformaDetectada || instaladoAgora || recusou) return;

    const t = window.setTimeout(() => setVisivel(true), 1400);
    const aoInstalar = () => setVisivel(false);
    window.addEventListener("appinstalled", aoInstalar);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("appinstalled", aoInstalar);
    };
  }, []);

  useEffect(() => {
    const capturar = (e: Event) => {
      e.preventDefault();
      setEvento(e as EventoInstalar);
    };
    window.addEventListener("beforeinstallprompt", capturar);
    return () => window.removeEventListener("beforeinstallprompt", capturar);
  }, []);

  if (!visivel || !plataforma) return null;

  const dispensar = () => {
    if (saindo) return;
    setSaindo(true);
    guardarRecusa();
    window.setTimeout(() => setVisivel(false), 260);
  };

  const instalar = async () => {
    if (!evento) return;
    setInstalando(true);
    try {
      await evento.prompt();
      const escolha = await evento.userChoice;
      if (escolha.outcome === "accepted") {
        guardarRecusa();
        setVisivel(false);
      }
    } catch {
      /* usuário fechou o diálogo */
    }
    setInstalando(false);
  };

  return (
    <aside className={`instalar ${saindo ? "instalar--saindo" : ""}`} aria-label="Instalar o sistema na tela de início">
      <span className="instalar__icone" aria-hidden>
        <img src="/icones/icon-192.png" alt="" width={44} height={44} />
      </span>

      <div className="instalar__texto">
        <strong>Instalar o sistema</strong>
        {plataforma === "android" ? (
          <p>
            {evento
              ? "Abre na tela de início, cheio e sem navegador."
              : "No Chrome: menu ⋮ → “Instalar aplicativo”. Não é “Adicionar à tela inicial”."}
          </p>
        ) : safari ? (
          <p>
            No Safari: toque em <Compartilhar /> e escolha{" "}
            <em>“Adicionar à Tela de Início”</em>.
          </p>
        ) : (
          <p>
            No iPhone só o Safari instala como app: abra{" "}
            <em>caldicanapropostas.vercel.app</em> no Safari e toque em{" "}
            <Compartilhar /> → <em>“Adicionar à Tela de Início”</em>.
          </p>
        )}
      </div>

      {plataforma === "android" && evento ? (
        <button
          type="button"
          className="instalar__botao"
          onClick={instalar}
          disabled={instalando}
        >
          {instalando ? "Instalando" : "Instalar"}
        </button>
      ) : (
        <button
          type="button"
          className="instalar__botao instalar__botao--fantasma"
          onClick={dispensar}
          aria-label="Dispensar aviso de instalação"
        >
          <Close size={15} />
        </button>
      )}
    </aside>
  );
}
