"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import type { Proposta, Studio } from "@/lib/types";
import { brl, totalDasLinhas } from "@/lib/money";
import { pontoDate } from "@/lib/dates";
import { Duplicate, Search, Settings, Trash } from "@/components/Icons";
import { Marca } from "@/components/Marca";
import { BotaoNova } from "@/components/BotaoNova";
import { BannerInstalar } from "@/components/BannerInstalar";
import { NavInferior } from "@/components/NavInferior";
import {
  duplicarPropostaAction,
  excluirPropostaAction,
  marcarEnviadaAction,
} from "@/app/actions/propostas";
import { SplashInicio } from "@/components/Splash";

type Filtro = "todas" | Proposta["status"];

const ROTULOS: Record<Proposta["status"], string> = {
  rascunho: "Rascunho",
  enviada: "Enviada",
  aprovada: "Aprovada",
};

const normalizar = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const rotuloMes = (chave: string) => {
  const [ano, mes] = chave.split("-").map(Number);
  const texto = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(
    new Date(ano, (mes || 1) - 1, 2),
  );
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

function Cartao({
  proposta,
  aberto,
  onAbrirMenu,
  onExcluir,
  onDuplicar,
  onLink,
  copiado,
}: {
  proposta: Proposta;
  aberto: boolean;
  onAbrirMenu: () => void;
  onExcluir: () => void;
  onDuplicar: () => void;
  onLink: () => void;
  copiado: boolean;
}) {
  const total = totalDasLinhas(proposta.linhas);

  return (
    <article className={`cartao cartao--${proposta.status}`}>
      <div className="cartao__topo">
        <span className="cartao__numero">Nº {proposta.numero}</span>
        <span className={`selo selo--${proposta.status}`}>{ROTULOS[proposta.status]}</span>
      </div>

      <Link href={`/propostas/${proposta.slug}`} className="cartao__corpo">
        <h2>{proposta.cliente || "Sem cliente ainda"}</h2>
        <p className="cartao__tipo">
          {proposta.tipo || "Tipo de trabalho a definir"}
          {proposta.projeto ? <span> · {proposta.projeto}</span> : null}
        </p>
        <p className="cartao__meta">
          Emitida em {pontoDate(proposta.emitidaEm)}
          {proposta.status !== "rascunho" ? ` · válida até ${pontoDate(proposta.validadeEm)}` : ""}
        </p>
      </Link>

      <div className="cartao__base">
        <span className="cartao__total">{brl(total)}</span>
        <span className="cartao__contato">{proposta.contato || "—"}</span>
      </div>

      <div className="cartao__acoes">
        <Link href={`/p/${proposta.slug}/pdf?auto=1`} target="_blank" className="acao">
          PDF
        </Link>
        <button type="button" className="acao" onClick={onLink}>
          {copiado ? "Copiado" : "Link"}
        </button>
        <Link href={`/propostas/${proposta.slug}/proposta`} className="acao">
          Ver
        </Link>
        <button
          type="button"
          className="acao acao--icone"
          onClick={onAbrirMenu}
          aria-expanded={aberto}
          aria-label={aberto ? "Fechar ações" : "Mais ações"}
        >
          {aberto ? "Fechar" : "Mais"}
        </button>
      </div>

      {aberto ? (
        <div className="cartao__mais">
          <button type="button" onClick={onDuplicar}>
            <Duplicate size={18} />
            Duplicar
          </button>
          <button type="button" className="perigo" onClick={onExcluir}>
            <Trash size={18} />
            Excluir proposta
          </button>
        </div>
      ) : null}
    </article>
  );
}

export function Dashboard({
  propostas,
  studio,
  bemVindo = false,
  modo = "inicio",
}: {
  propostas: Proposta[];
  studio: Studio;
  bemVindo?: boolean;
  modo?: "inicio" | "historico";
}) {
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [menu, setMenu] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState<string | null>(null);
  const [copiado, setCopiado] = useState<string | null>(null);
  const [, iniciarTransicao] = useTransition();

  const filtradas = useMemo(() => {
    const termo = normalizar(busca.trim());
    return propostas.filter((p) => {
      const combinaFiltro = filtro === "todas" || p.status === filtro;
      if (!combinaFiltro) return false;
      if (!termo) return true;
      return normalizar(
        [p.numero, p.cliente, p.projeto, p.tipo, p.contato].filter(Boolean).join(" "),
      ).includes(termo);
    });
  }, [propostas, busca, filtro]);

  const aprovadas = propostas.filter((p) => p.status === "aprovada").length;
  const totalAprovado = propostas
    .filter((p) => p.status === "aprovada")
    .reduce((soma, p) => soma + totalDasLinhas(p.linhas), 0);

  const grupos = useMemo(() => {
    if (modo !== "historico") return null;
    const mapa = new Map<string, Proposta[]>();
    for (const proposta of filtradas) {
      const iso = proposta.emitidaEm || proposta.criadoEm.slice(0, 10);
      const chave = iso ? iso.slice(0, 7) : "sem-data";
      const lista = mapa.get(chave) || [];
      lista.push(proposta);
      mapa.set(chave, lista);
    }
    return Array.from(mapa.entries()).map(([chave, lista]) => ({
      chave,
      lista,
      rotulo: chave === "sem-data" ? "Sem data" : rotuloMes(chave),
    }));
  }, [filtradas, modo]);

  const copiarLink = async (proposta: Proposta) => {
    const url = `${window.location.origin}/p/${proposta.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(proposta.slug);
      setTimeout(() => setCopiado(null), 2200);
      if (proposta.status === "rascunho") {
        await marcarEnviadaAction(proposta.slug);
        iniciarTransicao(() => {});
      }
    } catch {
      window.prompt("Copie o link da proposta:", url);
    }
  };

  const excluir = async (proposta: Proposta) => {
    if (confirmando !== proposta.slug) {
      setConfirmando(proposta.slug);
      return;
    }
    await excluirPropostaAction(proposta.slug);
    setConfirmando(null);
    setMenu(null);
    iniciarTransicao(() => {});
  };

  const duplicar = async (proposta: Proposta) => {
    const resultado = await duplicarPropostaAction(proposta.slug);
    if (resultado.ok) {
      window.location.href = `/propostas/${resultado.slug}`;
    }
  };

  const renderProposta = (proposta: Proposta) =>
    confirmando === proposta.slug ? (
      <article className="cartao cartao--confirmar" key={proposta.slug}>
        <p className="cartao__confirmar-titulo">
          Excluir a proposta nº {proposta.numero}?
        </p>
        <p className="cartao__confirmar-texto">
          O link público e as fotos da equipe desta proposta deixam de existir.
        </p>
        <div className="cartao__confirmar-acoes">
          <button type="button" className="botao botao--secundario" onClick={() => setConfirmando(null)}>
            Cancelar
          </button>
          <button type="button" className="botao botao--perigo" onClick={() => excluir(proposta)}>
            Excluir
          </button>
        </div>
      </article>
    ) : (
      <Cartao
        key={proposta.slug}
        proposta={proposta}
        aberto={menu === proposta.slug}
        onAbrirMenu={() => setMenu(menu === proposta.slug ? null : proposta.slug)}
        onExcluir={() => excluir(proposta)}
        onDuplicar={() => duplicar(proposta)}
        onLink={() => copiarLink(proposta)}
        copiado={copiado === proposta.slug}
      />
    );

  return (
    <>
      <SplashInicio ativo={bemVindo} />

      <header className="topo">
        <Link href="/" className="topo__marca" aria-label="Início">
          <Marca tamanho={26} />
          <span>{modo === "historico" ? "Histórico" : "Propostas"}</span>
        </Link>
        <Link href="/ajustes" className="icone-botao" aria-label="Ajustes da produtora">
          <Settings size={22} />
        </Link>
      </header>

      <BannerInstalar />

      <main className="painel">
        <div className="painel__cabecalho">
          <p className="rotulo">Caldo de Cana Filmes</p>
          <h1>{modo === "historico" ? "Histórico" : "Propostas"}</h1>
          <p className="painel__resumo">
            {propostas.length === 0
              ? "Nada por aqui ainda."
              : modo === "historico"
                ? `${propostas.length} ${propostas.length === 1 ? "proposta guardada" : "propostas guardadas"} · ${brl(totalAprovado)} aprovado`
                : `${propostas.length} ${propostas.length === 1 ? "proposta" : "propostas"} · ${aprovadas} ${aprovadas === 1 ? "aprovada" : "aprovadas"}`}
          </p>
          {modo === "inicio" ? (
            <div className="painel__novo">
              <BotaoNova />
            </div>
          ) : null}
        </div>

        {propostas.length > 0 ? (
          <>
            <div className="busca">
              <Search size={19} />
              <input
                type="search"
                value={busca}
                onChange={(evento) => setBusca(evento.target.value)}
                placeholder="Buscar por cliente, projeto ou número"
                aria-label="Buscar propostas"
              />
              {busca ? (
                <button type="button" className="busca__limpar" onClick={() => setBusca("")}>
                  limpar
                </button>
              ) : null}
            </div>

            <div className="filtros" role="group" aria-label="Filtrar por status">
              {(["todas", "rascunho", "enviada", "aprovada"] as Filtro[]).map((chave) => (
                <button
                  key={chave}
                  type="button"
                  className={`filtro ${filtro === chave ? "filtro--ativo" : ""}`}
                  onClick={() => setFiltro(chave)}
                  aria-pressed={filtro === chave}
                >
                  {chave === "todas" ? "Todas" : ROTULOS[chave]}
                </button>
              ))}
            </div>
          </>
        ) : null}

        {propostas.length === 0 ? (
          <section className="vazio">
            <div className="vazio__marca" aria-hidden>
              <Marca tamanho={72} />
            </div>
            <h2>A primeira proposta começa aqui</h2>
            <p>
              Cliente, escopo e valores. O documento sai na diagramação da Caldo, pronto
              para enviar.
            </p>
            <BotaoNova largura />
            <p className="vazio__nota">Leva menos de cinco minutos.</p>
          </section>
        ) : filtradas.length === 0 ? (
          <section className="vazio vazio--busca">
            <h2>Nada com esse nome</h2>
            <p>Tente outro cliente, projeto ou número.</p>
            <button
              type="button"
              className="botao botao--secundario"
              onClick={() => {
                setBusca("");
                setFiltro("todas");
              }}
            >
              Limpar busca
            </button>
          </section>
        ) : modo === "historico" ? (
          <div className="historico">
            {grupos!.map(({ chave, rotulo, lista }) => (
              <section className="historico__grupo" key={chave}>
                <h2 className="historico__mes">
                  {rotulo}
                  <span>{lista.length}</span>
                </h2>
                <div className="lista">{lista.map(renderProposta)}</div>
              </section>
            ))}
          </div>
        ) : (
          <div className="lista">{filtradas.map(renderProposta)}</div>
        )}
      </main>

      <NavInferior />

      <footer className="rodape-app">
        <span>{studio.tagline}</span>
        <span>
          {studio.telefone} · {studio.email}
        </span>
      </footer>
    </>
  );
}
