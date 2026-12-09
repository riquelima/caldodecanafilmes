"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Documento, Pessoas, Relogio } from "@/components/Icons";

const ITENS = [
  { href: "/", rotulo: "Proposta", Icone: Documento },
  { href: "/equipe", rotulo: "Equipe", Icone: Pessoas },
  { href: "/historico", rotulo: "Histórico", Icone: Relogio },
];

export function NavInferior() {
  const caminho = usePathname();

  // telas com barra de ação própria no pé (editor, ajustes) não mostram as abas
  const esconder = caminho.startsWith("/propostas/") || caminho.startsWith("/ajustes");
  if (esconder) return null;

  const ativo = ITENS.findIndex(({ href }) =>
    href === "/" ? caminho === "/" : caminho.startsWith(href),
  );

  return (
    <nav className="nav-inferior" aria-label="Navegação principal">
      <span
        className="nav-inferior__pilula"
        style={{ transform: `translateX(calc(${Math.max(0, ativo)} * (100% + 3px)))`, opacity: ativo >= 0 ? 1 : 0 }}
        aria-hidden
      />
      {ITENS.map(({ href, rotulo, Icone }, indice) => {
        const ativoAgora = indice === ativo;
        return (
          <Link
            key={href}
            href={href}
            prefetch
            className={`nav-inferior__item ${ativoAgora ? "nav-inferior__item--ativo" : ""}`}
            aria-current={ativoAgora ? "page" : undefined}
          >
            <Icone size={21} />
            <span>{rotulo}</span>
          </Link>
        );
      })}
    </nav>
  );
}
