"use client";

import { useFormStatus } from "react-dom";
import { Plus } from "@/components/Icons";
import { criarPropostaAction } from "@/app/actions/propostas";

export function BotaoNova({ largura = false }: { largura?: boolean }) {
  const { pending } = useFormStatus();

  return (
    <form action={criarPropostaAction} className={largura ? "botao-nova botao-nova--largo" : "botao-nova"}>
      <button type="submit" className="botao botao--primario botao--largo" disabled={pending}>
        <Plus size={20} />
        <span>{pending ? "Abrindo" : "Nova proposta"}</span>
      </button>
    </form>
  );
}
