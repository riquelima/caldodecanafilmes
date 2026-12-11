"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Proposta } from "@/lib/types";
import { brl, totalDasLinhas } from "@/lib/money";
import { mensagemWhatsApp } from "@/lib/defaults";
import { pontoDate } from "@/lib/dates";
import {
  duplicarPropostaAction,
  excluirPropostaAction,
  marcarEnviadaAction,
} from "@/app/actions/propostas";
import { Check, Copy, Download, Duplicate, External, Share, Trash, WhatsApp } from "@/components/Icons";
import { vibrar } from "@/lib/feedback";

const ROTULOS = { rascunho: "Rascunho", enviada: "Enviada", aprovada: "Aprovada" } as const;

export function AcoesProposta({ proposta }: { proposta: Proposta }) {
  const router = useRouter();
  const [copiado, setCopiado] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const total = totalDasLinhas(proposta.linhas);

  const url = () =>
    typeof window === "undefined" ? `/p/${proposta.slug}` : `${window.location.origin}/p/${proposta.slug}`;

  const marcarEnviada = async () => {
    if (proposta.status === "rascunho") {
      await marcarEnviadaAction(proposta.slug);
      router.refresh();
    }
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(url());
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2200);
      await marcarEnviada();
    } catch {
      window.prompt("Copie o link da proposta:", url());
    }
  };

  const whatsapp = async () => {
    await marcarEnviada();
    const texto = `${mensagemWhatsApp(proposta)} ${url()}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
  };

  const pdf = async () => {
    await marcarEnviada();
    window.open(`/p/${proposta.slug}/pdf?auto=1`, "_blank", "noopener");
  };

  /** Folha de compartilhamento do sistema (WhatsApp, e-mail etc.);
      sem suporte, copia o link. */
  const compartilhar = async () => {
    await marcarEnviada();
    const dados = {
      title: `Proposta nº ${proposta.numero} · Caldo de Cana Filmes`,
      text: mensagemWhatsApp(proposta),
      url: url(),
    };
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share(dados);
        vibrar(10);
        return;
      } catch (erro) {
        if ((erro as Error)?.name === "AbortError") return;
      }
    }
    await copiar();
  };

  const duplicar = async () => {
    setOcupado(true);
    const resultado = await duplicarPropostaAction(proposta.slug);
    setOcupado(false);
    if (resultado.ok) router.push(`/propostas/${resultado.slug}`);
  };

  const excluir = async () => {
    if (!confirmar) {
      setConfirmar(true);
      return;
    }
    setOcupado(true);
    await excluirPropostaAction(proposta.slug);
    router.push("/");
  };

  const pendencias = [
    { ok: Boolean(proposta.cliente), texto: "Nome do cliente" },
    { ok: Boolean(proposta.tipo), texto: "Tipo de trabalho" },
    { ok: Boolean(proposta.objetivo), texto: "Objetivo do trabalho" },
    { ok: total > 0, texto: "Valor do investimento" },
    { ok: Boolean(proposta.pix), texto: "Chave Pix" },
    { ok: proposta.cronograma.every((etapa) => Boolean(etapa.data)), texto: "Datas do cronograma" },
  ];
  const faltando = pendencias.filter((item) => !item.ok);

  return (
    <>
      <section className="envio">
        <div className="envio__topo">
          <h2>Enviar para o cliente</h2>
          <span className={`selo selo--${proposta.status}`}>{ROTULOS[proposta.status]}</span>
        </div>

        {proposta.status === "aprovada" && proposta.aprovacao ? (
          <p className="envio__aprovada">
            <Check size={18} />
            Aprovada em {pontoDate(proposta.aprovacao.em.slice(0, 10))}
            {proposta.aprovacao.por ? ` por ${proposta.aprovacao.por}` : ""}.
          </p>
        ) : (
          <p className="envio__explica">
            O link abaixo abre a proposta sem precisar de senha. É por ele que o cliente lê
            e aprova.
          </p>
        )}

        <div className="envio__link">
          <input readOnly value={url()} aria-label="Link público da proposta" onFocus={(e) => e.currentTarget.select()} />
          <button type="button" className="botao botao--secundario" onClick={copiar}>
            <Copy size={18} />
            {copiado ? "Copiado" : "Copiar"}
          </button>
        </div>

        {faltando.length > 0 ? (
          <div className="pendente">
            <p>Antes de enviar, falta preencher:</p>
            <ul>
              {faltando.map((item) => (
                <li key={item.texto}>{item.texto}</li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="pronto">
            <Check size={16} /> Tudo preenchido. Pode enviar.
          </p>
        )}

        <div className="envio__botoes">
          <button type="button" className="botao botao--primario" onClick={pdf}>
            <Download size={19} />
            Gerar PDF
          </button>
          <button type="button" className="botao botao--secundario" onClick={whatsapp}>
            <WhatsApp size={19} />
            WhatsApp
          </button>
          <button type="button" className="botao botao--secundario" onClick={() => void compartilhar()}>
            <Share size={19} />
            Compartilhar
          </button>
          <a href={`/p/${proposta.slug}`} target="_blank" rel="noopener" className="botao botao--fantasma">
            <External size={18} />
            Abrir link
          </a>
        </div>
      </section>

      <details className="gerir">
        <summary>Gerenciar proposta</summary>
        <div className="gerir__corpo">
          <div>
            <p className="gerir__titulo">Duplicar</p>
            <p className="gerir__texto">Cria uma cópia em rascunho, com o próximo número.</p>
            <button type="button" className="botao botao--secundario" onClick={duplicar} disabled={ocupado}>
              <Duplicate size={18} />
              Duplicar proposta
            </button>
          </div>
          <div>
            <p className="gerir__titulo">Excluir</p>
            <p className="gerir__texto">Apaga a proposta, o link e as fotos da equipe.</p>
            {confirmar ? (
              <div className="gerir__confirmar">
                <button type="button" className="botao botao--perigo" onClick={excluir} disabled={ocupado}>
                  Excluir mesmo
                </button>
                <button type="button" className="botao botao--fantasma" onClick={() => setConfirmar(false)}>
                  Cancelar
                </button>
              </div>
            ) : (
              <button type="button" className="botao botao--fantasma" onClick={() => setConfirmar(true)}>
                <Trash size={18} />
                Excluir proposta
              </button>
            )}
          </div>
        </div>
      </details>
    </>
  );
}
