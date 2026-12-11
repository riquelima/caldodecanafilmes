"use client";

import { useState, useTransition } from "react";
import type { Passkey, Studio } from "@/lib/types";
import { salvarStudioAction } from "@/app/actions/propostas";
import { sair } from "@/app/actions/auth";
import { Campo, CampoArea, CampoTexto } from "@/components/Campos";
import { AtivarNotificacoes } from "@/components/AtivarNotificacoes";
import { GerenciarPasskeys } from "@/components/GerenciarPasskeys";
import { Check } from "@/components/Icons";

export function Ajustes({
  studio,
  chavePush,
  passkeys,
}: {
  studio: Studio;
  chavePush: string;
  passkeys: Passkey[];
}) {
  const [s, setS] = useState<Studio>(studio);
  const [estado, setEstado] = useState<"parado" | "salvo" | "erro">("parado");
  const [salvando, iniciar] = useTransition();

  const alterar = <K extends keyof Studio>(campo: K, valor: Studio[K]) => {
    setS((atual) => ({ ...atual, [campo]: valor }));
    setEstado("parado");
  };

  const salvar = () => {
    iniciar(async () => {
      try {
        const resposta = await salvarStudioAction(s);
        setEstado(resposta.ok ? "salvo" : "erro");
      } catch {
        setEstado("erro");
      }
    });
  };

  return (
    <main className="ajustes">
      <header className="ajustes__cabecalho">
        <p className="rotulo">Caldo de Cana Filmes</p>
        <h1>Ajustes</h1>
        <p>
          O que é da produtora fica aqui. O que muda de cliente para cliente fica na
          proposta.
        </p>
      </header>

      <div className="ajustes__form">
        <section className="bloco">
          <div className="bloco__topo">
            <h2>Identidade</h2>
            <span>Como a Caldo assina e é encontrada.</span>
          </div>
          <CampoTexto
            id="nome"
            label="Nome"
            value={s.nome}
            onChange={(e) => alterar("nome", e.target.value)}
          />
          <CampoTexto
            id="tagline"
            label="Assinatura"
            value={s.tagline}
            onChange={(e) => alterar("tagline", e.target.value)}
          />
          <div className="grade grade--2">
            <CampoTexto
              id="instagram"
              label="Instagram"
              hint="sem @"
              value={s.instagram}
              onChange={(e) => alterar("instagram", e.target.value)}
              autoCapitalize="none"
            />
            <CampoTexto
              id="telefone"
              label="Telefone"
              value={s.telefone}
              onChange={(e) => alterar("telefone", e.target.value)}
              inputMode="tel"
            />
          </div>
          <CampoTexto
            id="email"
            label="E-mail"
            value={s.email}
            onChange={(e) => alterar("email", e.target.value)}
            inputMode="email"
            autoCapitalize="none"
          />
          <CampoTexto
            id="rodape"
            label="Linha do rodapé"
            hint="aparece no pé do documento"
            value={s.rodape}
            onChange={(e) => alterar("rodape", e.target.value)}
          />
        </section>

        <section className="bloco">
          <div className="bloco__topo">
            <h2>Sobre a Caldo</h2>
            <span>O texto que apresenta a produtora em toda proposta.</span>
          </div>
          <CampoArea
            id="sobre"
            label="Texto de apresentação"
            rows={7}
            value={s.sobre}
            onChange={(e) => alterar("sobre", e.target.value)}
          />
        </section>

        <section className="bloco">
          <div className="bloco__topo">
            <h2>Textos padrão</h2>
            <span>Entram prontos em cada proposta e podem ser ajustados nela.</span>
          </div>
          <CampoArea
            id="pagamentoNota"
            label="Observação de pagamento"
            rows={3}
            value={s.pagamentoNota}
            onChange={(e) => alterar("pagamentoNota", e.target.value)}
          />
          <CampoArea
            id="cancelamento"
            label="Cancelamento"
            rows={3}
            value={s.cancelamento}
            onChange={(e) => alterar("cancelamento", e.target.value)}
          />
        </section>

        <section className="bloco">
          <div className="bloco__topo">
            <h2>Fechamento</h2>
            <span>Pix e prazo de validade usados como padrão.</span>
          </div>
          <CampoTexto
            id="pix"
            label="Chave Pix padrão"
            hint="opcional"
            value={s.pix}
            onChange={(e) => alterar("pix", e.target.value)}
            autoCapitalize="none"
          />
          <Campo
            id="validadeDias"
            label="Validade da proposta"
            hint="em dias"
          >
            <input
              id="validadeDias"
              className="entrada"
              type="number"
              min={1}
              max={90}
              inputMode="numeric"
              value={s.validadeDias}
              onChange={(e) =>
                alterar(
                  "validadeDias",
                  Math.min(90, Math.max(1, Number(e.target.value) || 7)),
                )
              }
            />
          </Campo>
        </section>

        <section className="bloco">
          <div className="bloco__topo">
            <h2>Notificações</h2>
            <span>Avisamos no celular quando o cliente aprovar uma proposta.</span>
          </div>
          <AtivarNotificacoes chavePublica={chavePush} />
        </section>

        <section className="bloco">
          <div className="bloco__topo">
            <h2>Face ID</h2>
            <span>Entre sem digitar a senha, com o rosto ou a impressão digital.</span>
          </div>
          <GerenciarPasskeys passkeys={passkeys} />
        </section>

        <section className="bloco">
          <div className="bloco__topo">
            <h2>Sessão</h2>
            <span>
              A senha é única para a produtora e fica na variável <code>APP_PASSWORD</code>.
            </span>
          </div>
          <form action={sair}>
            <button type="submit" className="botao botao--secundario">
              Sair do sistema
            </button>
          </form>
        </section>

        <div className="ajustes__barra">
          <span className="ajustes__estado" aria-live="polite">
            {salvando ? (
              "Salvando"
            ) : estado === "salvo" ? (
              <>
                <Check size={14} /> Salvo
              </>
            ) : estado === "erro" ? (
              "Não foi possível salvar"
            ) : (
              "Alterações ficam salvas neste servidor"
            )}
          </span>
          <button type="button" className="botao botao--primario" disabled={salvando} onClick={salvar}>
            {salvando ? "Salvando" : "Salvar ajustes"}
          </button>
        </div>
      </div>
    </main>
  );
}
