"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/** Ordem das abas da navbar: define o lado de onde a tela desliza. */
const ABAS = ["/", "/equipe", "/historico"];

function indiceAba(caminho: string): number {
  if (caminho === "/") return 0;
  return ABAS.findIndex((aba, i) => i > 0 && caminho.startsWith(aba));
}

export function Tela({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const anterior = useRef(pathname);
  const [entra, setEntra] = useState(true);
  const [movimento, setMovimento] = useState<"frente" | "tras" | "fade" | "parado">("fade");

  useEffect(() => {
    const de = indiceAba(anterior.current);
    const para = indiceAba(pathname);
    anterior.current = pathname;

    // entre as abas quem desliza é o pager (<Abas />); aqui não anima
    if (de >= 0 && para >= 0) {
      setMovimento("parado");
      setEntra(true);
      return;
    }

    setMovimento("fade");
    setEntra(false);
    const id = requestAnimationFrame(() => setEntra(true));
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  return (
    <div className={`tela tela--${movimento} ${entra ? "tela--entra" : ""}`}>{children}</div>
  );
}
