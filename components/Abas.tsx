"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Equipamento, Profissional, Proposta, Studio } from "@/lib/types";
import { Dashboard } from "@/components/Dashboard";
import { Equipe } from "@/components/Equipe";
import { Marca } from "@/components/Marca";
import { SplashInicio } from "@/components/Splash";
import { Settings } from "@/components/Icons";
import { criarPropostaAction } from "@/app/actions/propostas";
import { vibrar } from "@/lib/feedback";

const TELAS = [
  { href: "/", titulo: "Propostas" },
  { href: "/equipe", titulo: "Equipe" },
  { href: "/historico", titulo: "Histórico" },
];

function indiceDe(caminho: string): number {
  if (caminho.startsWith("/equipe")) return 1;
  if (caminho.startsWith("/historico")) return 2;
  return 0;
}

// o efeito de medição roda antes da pintura no navegador (sem "pulo" de altura)
const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function Abas({
  propostas,
  studio,
  profissionais,
  equipamentos,
}: {
  propostas: Proposta[];
  studio: Studio;
  profissionais: Profissional[];
  equipamentos: Equipamento[];
}) {
  const caminho = usePathname();
  const router = useRouter();
  const alvo = indiceDe(caminho);
  const [atual, setAtual] = useState(alvo);
  const [altura, setAltura] = useState<number | null>(null);
  const [bemVindo, setBemVindo] = useState(false);
  const [puxando, setPuxando] = useState(0);
  const paineis = useRef<(HTMLElement | null)[]>([]);
  const anterior = useRef(alvo);
  const toqueInicio = useRef<{ y: number; x: number } | null>(null);
  const criandoRef = useRef(false);

  useEffect(() => {
    if (anterior.current === alvo) return;
    anterior.current = alvo;
    setAtual(alvo);
    window.scrollTo(0, 0);
  }, [alvo]);

  useEffect(() => {
    const aoTrocar = (evento: Event) => {
      const indice = (evento as CustomEvent<number>).detail;
      if (!Number.isInteger(indice) || indice < 0 || indice > 2) return;
      setAtual(indice);
      window.scrollTo(0, 0);
    };
    window.addEventListener("caldo:aba", aoTrocar);
    return () => window.removeEventListener("caldo:aba", aoTrocar);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const bruto = sessionStorage.getItem("caldo:bem-vindo");
    if (bruto) sessionStorage.removeItem("caldo:bem-vindo");
    const recente = bruto ? Date.now() - Number(bruto) < 120_000 : false;
    if (window.location.pathname === "/" && (recente || params.get("bem-vindo") === "1")) {
      setBemVindo(true);
    }

    // atalho da tela de início: "Nova proposta" chega com ?criar=1
    if (params.get("criar") === "1" && !criandoRef.current) {
      criandoRef.current = true;
      window.history.replaceState({}, "", "/");
      void criarPropostaAction();
    }
  }, []);

  // badge no ícone do app: propostas enviadas aguardando resposta
  useEffect(() => {
    const nav = navigator as Navigator & {
      setAppBadge?: (n?: number) => Promise<void>;
      clearAppBadge?: () => Promise<void>;
    };
    if (!("setAppBadge" in nav)) return;
    const pendentes = propostas.filter((p) => p.status === "enviada").length;
    if (pendentes > 0) void nav.setAppBadge?.(pendentes).catch(() => {});
    else void nav.clearAppBadge?.().catch(() => {});
  }, [propostas]);

  useLayout(() => {
    const painel = paineis.current[atual];
    if (!painel) return;
    const medir = () => setAltura(painel.offsetHeight);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(painel);
    return () => observador.disconnect();
  }, [atual, propostas, profissionais, equipamentos]);

  /** Pull-to-refresh: arrastar para baixo no topo da tela recarrega os dados. */
  const aoTocar = (evento: React.TouchEvent) => {
    if (window.scrollY > 0) return;
    const toque = evento.touches[0];
    toqueInicio.current = { y: toque.clientY, x: toque.clientX };
  };

  const aoArrastar = (evento: React.TouchEvent) => {
    const inicio = toqueInicio.current;
    if (!inicio || window.scrollY > 0) return;
    const toque = evento.touches[0];
    const dy = toque.clientY - inicio.y;
    const dx = Math.abs(toque.clientX - inicio.x);
    if (dy > 0 && dx < dy * 0.6) {
      setPuxando(Math.min(dy * 0.55, 84));
    }
  };

  const aoSoltar = () => {
    if (puxando > 64) {
      vibrar(10);
      router.refresh();
    }
    toqueInicio.current = null;
    setPuxando(0);
  };

  return (
    <>
      <SplashInicio ativo={bemVindo} />

      <div
        className="puxar"
        style={{ transform: `translateY(${puxando - 44}px)`, opacity: puxando > 8 ? 1 : 0 }}
        aria-hidden
      >
        <Marca tamanho={22} />
      </div>

      <header className="topo">
        <Link href="/" className="topo__marca" aria-label="Início">
          <Marca tamanho={26} />
          <span>{TELAS[atual].titulo}</span>
        </Link>
        <Link href="/ajustes" className="icone-botao" aria-label="Ajustes da produtora">
          <Settings size={22} />
        </Link>
      </header>

      <div
        className="abas"
        style={altura ? { height: `${altura}px` } : undefined}
        onTouchStart={aoTocar}
        onTouchMove={aoArrastar}
        onTouchEnd={aoSoltar}
        onTouchCancel={aoSoltar}
      >
        <div className="abas__trilho" style={{ transform: `translateX(-${atual * 100}%)` }}>
          <section
            className="aba"
            ref={(el) => {
              paineis.current[0] = el;
            }}
            aria-hidden={atual !== 0}
            inert={atual !== 0}
          >
            <Dashboard propostas={propostas} studio={studio} />
          </section>

          <section
            className="aba"
            ref={(el) => {
              paineis.current[1] = el;
            }}
            aria-hidden={atual !== 1}
            inert={atual !== 1}
          >
            <Equipe profissionais={profissionais} equipamentos={equipamentos} />
          </section>

          <section
            className="aba"
            ref={(el) => {
              paineis.current[2] = el;
            }}
            aria-hidden={atual !== 2}
            inert={atual !== 2}
          >
            <Dashboard propostas={propostas} studio={studio} modo="historico" />
          </section>
        </div>
      </div>
    </>
  );
}
