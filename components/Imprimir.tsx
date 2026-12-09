"use client";

import { useEffect, useState } from "react";
import { Check, Download } from "@/components/Icons";

export function Imprimir() {
  return (
    <button type="button" className="botao botao--primario" onClick={() => window.print()}>
      <Download size={18} />
      Salvar PDF
    </button>
  );
}

export function AutoPrint({ ativo }: { ativo: boolean }) {
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    if (!ativo) return;
    let cancelado = false;

    const esperarImagens = () =>
      Promise.all(
        Array.from(document.images).map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise<void>((resolve) => {
                img.onload = () => resolve();
                img.onerror = () => resolve();
              }),
        ),
      );

    const rodar = async () => {
      try {
        await document.fonts?.ready;
        await esperarImagens();
      } catch {
        /* segue mesmo assim */
      }
      if (cancelado) return;
      window.setTimeout(() => {
        if (cancelado) return;
        setPronto(true);
        window.print();
      }, 350);
    };

    void rodar();
    return () => {
      cancelado = true;
    };
  }, [ativo]);

  if (!ativo) return null;

  return (
    <div className="auto-print" role="status">
      <Check size={16} />
      {pronto ? "Janela de impressão aberta" : "Preparando o PDF…"}
    </div>
  );
}
