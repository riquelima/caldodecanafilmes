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

  return (
    <nav className="nav-inferior" aria-label="Navegação principal">
      {ITENS.map(({ href, rotulo, Icone }) => {
        const ativo = href === "/" ? caminho === "/" : caminho.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`nav-inferior__item ${ativo ? "nav-inferior__item--ativo" : ""}`}
            aria-current={ativo ? "page" : undefined}
          >
            <Icone size={21} />
            <span>{rotulo}</span>
          </Link>
        );
      })}
    </nav>
  );
}
