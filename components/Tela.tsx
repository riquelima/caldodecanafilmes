"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * Entrada de tela estilo app: quando a rota muda, o conteúdo
 * entra com um fade-through suave (Material) — funciona no
 * toque de qualquer navegador e respeita reduced-motion.
 */
export function Tela({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [entra, setEntra] = useState(true);

  useEffect(() => {
    setEntra(false);
    const id = requestAnimationFrame(() => setEntra(true));
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  return <div className={`tela ${entra ? "tela--entra" : ""}`}>{children}</div>;
}
