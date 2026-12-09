"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Documento, Pessoas, Relogio } from "@/components/Icons";

const ITENS = [
  { href: "/", rotulo: "Proposta", Icone: Documento },
  { href: "/equipe", rotulo: "Equipe", Icone: Pessoas },
  { href: "/historico", rotulo: "Histórico", Icone: Relogio },
];

export function NavInferior() {
  const caminho = usePathname();
  // o toque acende a aba na hora; quando a rota chega, ela assume o controle
  const [toque, setToque] = useState<number | null>(null);

  useEffect(() => {
    setToque(null);
  }, [caminho]);

  // telas com barra de ação própria no pé (editor, ajustes) não mostram as abas
  const esconder = caminho.startsWith("/propostas/") || caminho.startsWith("/ajustes");
  if (esconder) return null;

  const ativo = ITENS.findIndex(({ href }) =>
    href === "/" ? caminho === "/" : caminho.startsWith(href),
  );
  const indiceAtivo = toque ?? ativo;

  return (
    <nav className="nav-inferior" aria-label="Navegação principal">
      <span
        className="nav-inferior__pilula"
        style={{
          transform: `translateX(calc(${Math.max(0, indiceAtivo)} * (100% + 3px)))`,
          opacity: indiceAtivo >= 0 ? 1 : 0,
        }}
        aria-hidden
      />
      {ITENS.map(({ href, rotulo, Icone }, indice) => {
        const ativoAgora = indice === indiceAtivo;
        return (
          <Link
            key={href}
            href={href}
            prefetch
            className={`nav-inferior__item ${ativoAgora ? "nav-inferior__item--ativo" : ""}`}
            aria-current={ativoAgora ? "page" : undefined}
            onClick={(evento) => {
              if (
                evento.metaKey ||
                evento.ctrlKey ||
                evento.shiftKey ||
                evento.altKey ||
                evento.button !== 0
              ) {
                return;
              }
              // começa o deslize no toque, sem esperar a navegação terminar
              setToque(indice);
              window.dispatchEvent(new CustomEvent("caldo:aba", { detail: indice }));
            }}
          >
            <Icone size={21} />
            <span>{rotulo}</span>
          </Link>
        );
      })}
    </nav>
  );
}
