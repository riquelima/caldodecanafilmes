"use client";

import { useEffect, useState } from "react";
import { createPortal, useFormStatus } from "react-dom";import { Plus } from "@/components/Icons";
import { Marca } from "@/components/Marca";
import { criarPropostaAction } from "@/app/actions/propostas";

function Abrindo() {
  const { pending } = useFormStatus();
  const [montado, setMontado] = useState(false);

  useEffect(() => {
    setMontado(true);
  }, []);

  if (!pending || !montado) return null;

  return createPortal(
    <div className="abrindo" role="status" aria-live="polite">
      <div className="abrindo__marca">
        <Marca tamanho={56} />
      </div>
      <p>Abrindo a proposta</p>
      <span className="abrindo__barra" aria-hidden>
        <i />
      </span>
    </div>,
    document.body,
  );
}

function BotaoInterno() {
  const { pending } = useFormStatus();

  return (
    <>
      <button type="submit" className="botao botao--primario botao--largo" disabled={pending}>
        <Plus size={20} />
        <span>{pending ? "Abrindo" : "Nova proposta"}</span>
      </button>
      <Abrindo />
    </>
  );
}

export function BotaoNova({ largura = false }: { largura?: boolean }) {
  return (
    <form action={criarPropostaAction} className={largura ? "botao-nova botao-nova--largo" : "botao-nova"}>
      <BotaoInterno />
    </form>
  );
}
