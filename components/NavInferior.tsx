"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Documento, Pessoas, Relogio } from "@/components/Icons";

const ITENS = [
  { href: "/", rotulo: "Proposta", Icone: Documento },
  { href: "/equipe", rotulo: "Equipe", Icone: Pessoas },
  { href: "/historico", rotulo: "Histórico", Icone: Relogio },
];

export function NavInferior() {
  const caminho = usePathname();
  const nav = useRef<HTMLElement>(null);
  // o toque acende a aba na hora; quando a rota chega, ela assume o controle
  const [toque, setToque] = useState<number | null>(null);
  // rolando para baixo a nav encolhe (só ícones); para cima ela volta inteira
  const [compacta, setCompacta] = useState(false);

  useEffect(() => {
    setToque(null);
  }, [caminho]);

  useEffect(() => {
    const el = nav.current;
    if (!el) return;
    const medir = () => {
      document.documentElement.style.setProperty(
        "--nav-altura",
        `${Math.ceil(el.getBoundingClientRect().height)}px`,
      );
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  // teclado aberto: a nav sobe junto e os campos ganham folga embaixo
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const medir = () => {
      const bruto = Math.max(0, window.innerHeight - vv.height);
      const teclado = bruto > 80 ? bruto : 0;
      document.documentElement.style.setProperty("--teclado", `${Math.round(teclado)}px`);
      document.documentElement.classList.toggle("teclado-aberto", teclado > 120);
    };
    medir();
    vv.addEventListener("resize", medir);
    vv.addEventListener("scroll", medir);
    return () => {
      vv.removeEventListener("resize", medir);
      vv.removeEventListener("scroll", medir);
      document.documentElement.style.removeProperty("--teclado");
      document.documentElement.classList.remove("teclado-aberto");
    };
  }, []);

  useEffect(() => {
    let anterior = window.scrollY;
    let acumulado = 0;    const aoRolar = () => {
      const y = window.scrollY;
      const delta = y - anterior;
      anterior = y;
      if (y <= 60) {
        acumulado = 0;
        setCompacta(false);
        return;
      }
      if (Math.sign(delta) !== Math.sign(acumulado)) acumulado = 0;
      acumulado += delta;
      if (acumulado > 48) setCompacta(true);
      else if (acumulado < -24) setCompacta(false);
    };
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => window.removeEventListener("scroll", aoRolar);
  }, []);

  const ativo = ITENS.findIndex(({ href }) =>
    href === "/" ? caminho === "/" : caminho.startsWith(href),
  );
  const indiceAtivo = toque ?? Math.max(0, ativo);

  return (
    <nav
      ref={nav}
      className={`nav-inferior ${compacta ? "nav-inferior--compacta" : ""}`}
      aria-label="Navegação principal"
    >
      <span
        className="nav-inferior__pilula"
        style={{
          transform: `translateX(calc(${indiceAtivo} * (100% + 3px)))`,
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
            aria-label={rotulo}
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
