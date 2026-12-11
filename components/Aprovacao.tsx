"use client";

import { vibrar } from "@/lib/feedback";
import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { aprovarAction } from "@/app/actions/propostas";
import { Check } from "@/components/Icons";

type Estado = { ok: boolean; erro?: string } | null;

export function Aprovacao({
  slug,
  aprovacao,
}: {
  slug: string;
  aprovacao: { em: string; por: string } | null;
}) {
  const router = useRouter();
  const [estado, acao, pendente] = useActionState<Estado, FormData>(async (_anterior, dados) => {
    const nome = String(dados.get("nome") || "").trim();
    const resposta = await aprovarAction(slug, nome);
    if (!resposta.ok) return { ok: false, erro: "Não foi possível registrar agora. Tente de novo." };
    vibrar([25, 40, 25]);
    router.refresh();
    return { ok: true };
  }, null);
  const [nome, setNome] = useState("");

  const aprovada = Boolean(aprovacao) || estado?.ok;

  if (aprovada) {
    return (
      <section className="aprovado" aria-live="polite">
        <span className="aprovado__icone">
          <Check size={22} />
        </span>
        <h2>Proposta aprovada</h2>
        <p>
          {aprovacao?.por ? `${aprovacao.por}, obrigado` : "Obrigado"} pelo sim. A Caldo já
          está com a data reservada e entra em contato para combinar os próximos passos.
        </p>
      </section>
    );
  }

  return (
    <section className="aprovacao" id="aprovar">
      <p className="rotulo">Fechamento</p>
      <h2>Aprovar esta proposta</h2>
      <p>
        Ao aprovar, você confirma o escopo, o valor e as datas acima. A Caldo recebe o
        aviso na hora.
      </p>
      <form action={acao} className="aprovacao__form">
        <label htmlFor="nome">Seu nome</label>
        <input
          id="nome"
          name="nome"
          className="entrada"
          placeholder="Como você quer aparecer no registro"
          value={nome}
          onChange={(evento) => setNome(evento.target.value)}
          autoComplete="name"
          maxLength={100}
        />
        {estado?.erro ? <p className="campo__erro">{estado.erro}</p> : null}
        <button type="submit" className="botao botao--primario botao--largo" disabled={pendente}>
          <Check size={19} />
          {pendente ? "Registrando" : "Aprovar proposta"}
        </button>
      </form>
      <p className="aprovacao__nota">
        O registro guarda seu nome e a data. Nada é cobrado por aqui.
      </p>
    </section>
  );
}
