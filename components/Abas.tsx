"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Equipamento, Profissional, Proposta, Studio } from "@/lib/types";
import { Dashboard } from "@/components/Dashboard";
import { Equipe } from "@/components/Equipe";
import { Marca } from "@/components/Marca";
import { SplashInicio } from "@/components/Splash";
import { Settings } from "@/components/Icons";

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
  const alvo = indiceDe(caminho);
  const [atual, setAtual] = useState(alvo);
  const [altura, setAltura] = useState<number | null>(null);
  const [bemVindo, setBemVindo] = useState(false);
  const paineis = useRef<(HTMLElement | null)[]>([]);
  const anterior = useRef(alvo);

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
  }, []);

  useLayout(() => {
    const painel = paineis.current[atual];
    if (!painel) return;
    const medir = () => setAltura(painel.offsetHeight);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(painel);
    return () => observador.disconnect();
  }, [atual, propostas, profissionais, equipamentos]);

  return (
    <>
      <SplashInicio ativo={bemVindo} />

      <header className="topo">
        <Link href="/" className="topo__marca" aria-label="Início">
          <Marca tamanho={26} />
          <span>{TELAS[atual].titulo}</span>
        </Link>
        <Link href="/ajustes" className="icone-botao" aria-label="Ajustes da produtora">
          <Settings size={22} />
        </Link>
      </header>

      <div className="abas" style={altura ? { height: `${altura}px` } : undefined}>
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
