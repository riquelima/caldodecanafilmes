"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function DocPreview({ children }: { children: ReactNode }) {
  const caixa = useRef<HTMLDivElement>(null);
  const folha = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(0.42);
  const [altura, setAltura] = useState(1123);

  useEffect(() => {
    const externo = caixa.current;
    const interno = folha.current;
    if (!externo || !interno) return;

    const medir = () => {
      const disponivel = externo.clientWidth;
      const largura = interno.offsetWidth || 794;
      const proporcao = Math.min(1, disponivel / largura);
      setEscala(proporcao);
      setAltura(Math.ceil(interno.offsetHeight * proporcao));
    };

    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(externo);
    observador.observe(interno);
    document.fonts?.ready.then(medir).catch(() => {});
    return () => observador.disconnect();
  }, []);

  return (
    <div ref={caixa} className="doc-preview" style={{ height: `${altura}px` }}>
      <div ref={folha} className="doc-preview__folha" style={{ transform: `scale(${escala})` }}>
        {children}
      </div>
    </div>
  );
}
