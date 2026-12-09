"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { Equipamento, Profissional } from "@/lib/types";
import { brl, digitsToCents, maskCents } from "@/lib/money";
import { uid } from "@/lib/defaults";
import { comprimirImagem } from "@/lib/imagem";
import {
  enviarFotoAction,
  excluirEquipamentoAction,
  excluirProfissionalAction,
  salvarEquipamentoAction,
  salvarProfissionalAction,
} from "@/app/actions/propostas";
import { Camera, Check, Plus, Settings, Trash } from "@/components/Icons";
import { Marca } from "@/components/Marca";

type Estado = "parado" | "salvando" | "salvo" | "erro";

const iniciais = (nome: string) => {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  return (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : "")).toUpperCase();
};

export function Equipe({
  profissionais,
  equipamentos,
}: {
  profissionais: Profissional[];
  equipamentos: Equipamento[];
}) {
  const [pessoas, setPessoas] = useState<Profissional[]>(profissionais);
  const [itens, setItens] = useState<Equipamento[]>(equipamentos);
  const [estado, setEstado] = useState<Estado>("parado");
  const [removendoPessoa, setRemovendoPessoa] = useState<string | null>(null);
  const [removendoItem, setRemovendoItem] = useState<string | null>(null);
  const [enviandoFoto, setEnviandoFoto] = useState<string | null>(null);

  const pessoasRef = useRef(pessoas);
  pessoasRef.current = pessoas;
  const itensRef = useRef(itens);
  itensRef.current = itens;

  const marcar = (ok: boolean) => setEstado(ok ? "salvo" : "erro");

  /* ---------- pessoas ---------- */

  const mudarPessoa = (id: string, campos: Partial<Profissional>) =>
    setPessoas((atual) => atual.map((p) => (p.id === id ? { ...p, ...campos } : p)));

  const salvarPessoa = async (id: string) => {
    const pessoa = pessoasRef.current.find((p) => p.id === id);
    if (!pessoa) return;
    setEstado("salvando");
    const resposta = await salvarProfissionalAction(pessoa);
    marcar(resposta.ok);
  };

  const adicionarPessoa = async () => {
    const nova: Profissional = {
      id: uid(),
      nome: "",
      pronomes: "",
      funcao: "",
      diaria: 0,
      foto: null,
    };
    setPessoas((atual) => [...atual, nova]);
    setEstado("salvando");
    const resposta = await salvarProfissionalAction(nova);
    marcar(resposta.ok);
  };

  const persistirPessoa = async (pessoa: Profissional) => {
    setPessoas((atual) => atual.map((p) => (p.id === pessoa.id ? pessoa : p)));
    setEstado("salvando");
    const resposta = await salvarProfissionalAction(pessoa);
    marcar(resposta.ok);
  };

  const subirFoto = async (arquivo: File, pessoa: Profissional) => {
    setEnviandoFoto(pessoa.id);
    try {
      const comprimida = await comprimirImagem(arquivo, 600);
      const dados = new FormData();
      dados.append("foto", new File([comprimida], "equipe.webp", { type: "image/webp" }));
      const resposta = await enviarFotoAction(dados);
      if (!resposta.ok) {
        setEstado("erro");
        return;
      }
      await persistirPessoa({ ...pessoa, foto: resposta.url });
    } catch {
      setEstado("erro");
    } finally {
      setEnviandoFoto(null);
    }
  };

  const removerFoto = async (pessoa: Profissional) => {
    await persistirPessoa({ ...pessoa, foto: null });
  };

  const removerPessoa = async (id: string) => {
    if (removendoPessoa !== id) {
      setRemovendoPessoa(id);
      return;
    }
    setRemovendoPessoa(null);
    setPessoas((atual) => atual.filter((p) => p.id !== id));
    setEstado("salvando");
    const resposta = await excluirProfissionalAction(id);
    marcar(resposta.ok);
  };

  /* ---------- equipamentos ---------- */

  const mudarItem = (id: string, campos: Partial<Equipamento>) =>
    setItens((atual) => atual.map((x) => (x.id === id ? { ...x, ...campos } : x)));

  const salvarItem = async (id: string) => {
    const item = itensRef.current.find((x) => x.id === id);
    if (!item) return;
    setEstado("salvando");
    const resposta = await salvarEquipamentoAction(item);
    marcar(resposta.ok);
  };

  const adicionarItem = async () => {
    const novo: Equipamento = { id: uid(), nome: "", valor: 0 };
    setItens((atual) => [...atual, novo]);
    setEstado("salvando");
    const resposta = await salvarEquipamentoAction(novo);
    marcar(resposta.ok);
  };

  const removerItem = async (id: string) => {
    if (removendoItem !== id) {
      setRemovendoItem(id);
      return;
    }
    setRemovendoItem(null);
    setItens((atual) => atual.filter((x) => x.id !== id));
    setEstado("salvando");
    const resposta = await excluirEquipamentoAction(id);
    marcar(resposta.ok);
  };

  const somaDiarias = pessoas.reduce((soma, p) => soma + p.diaria, 0);
  const somaEquipamentos = itens.reduce((soma, x) => soma + x.valor, 0);

  return (
    <>
      <header className="topo">
        <Link href="/" className="topo__marca" aria-label="Início">
          <Marca tamanho={26} />
          <span>Equipe</span>
        </Link>
        <Link href="/ajustes" className="icone-botao" aria-label="Ajustes da produtora">
          <Settings size={22} />
        </Link>
      </header>

      <main className="painel painel--equipe">
        <div className="painel__cabecalho">
          <p className="rotulo">Caldo de Cana Filmes</p>
          <h1>Equipe</h1>
          <p className="painel__resumo">
            Diárias de quem trabalha e valores de equipamento. Na proposta, é só escolher
            quem entra: o cálculo é automático.
          </p>
          <p className={`equipe__estado equipe__estado--${estado}`} aria-live="polite">
            {estado === "salvando" ? (
              "Salvando"
            ) : estado === "salvo" ? (
              <>
                <Check size={14} /> Tudo salvo
              </>
            ) : estado === "erro" ? (
              "Não foi possível salvar"
            ) : (
              "Editar um campo já salva"
            )}
          </p>
        </div>

        <section className="equipe-resumo" aria-label="Resumo dos valores">
          <div>
            <span>Pessoas</span>
            <strong>{pessoas.length}</strong>
          </div>
          <div>
            <span>Diárias somadas</span>
            <strong>{brl(somaDiarias)}</strong>
          </div>
          <div>
            <span>Equipamentos</span>
            <strong>{brl(somaEquipamentos)}</strong>
          </div>
        </section>

        <section className="bloco">
          <div className="bloco__topo">
            <h2>Diárias da equipe</h2>
            <span>Cada pessoa com a sua diária.</span>
          </div>

          {pessoas.length === 0 ? (
            <div className="catalogo-vazio">
              <p>
                Comece cadastrando quem você chama para trabalhar. A diária de cada pessoa
                entra somada na proposta.
              </p>
            </div>
          ) : (
            <div className="catalogo">
              {pessoas.map((pessoa) => (
                <div className="ficha" key={pessoa.id}>
                  <div className="ficha__topo">
                    <div className="ficha__identidade">
                      <label
                        className={`ficha__avatar ficha__avatar--foto ${
                          enviandoFoto === pessoa.id ? "ficha__avatar--enviando" : ""
                        }`}
                        htmlFor={`foto-${pessoa.id}`}
                        title={pessoa.foto ? "Trocar foto" : "Colocar foto"}
                      >
                        {pessoa.foto ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={pessoa.foto} alt="" />
                        ) : (
                          <span aria-hidden>{iniciais(pessoa.nome)}</span>
                        )}
                        <em className="ficha__camera" aria-hidden>
                          <Camera size={12} />
                        </em>
                      </label>
                      <input
                        id={`foto-${pessoa.id}`}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={(evento) => {
                          const arquivo = evento.target.files?.[0];
                          if (arquivo) void subirFoto(arquivo, pessoa);
                          evento.currentTarget.value = "";
                        }}
                      />
                      {pessoa.foto ? (
                        <button
                          type="button"
                          className="ficha__remover-foto"
                          onClick={() => void removerFoto(pessoa)}
                        >
                          remover
                        </button>
                      ) : null}
                    </div>
                    <input
                      className="entrada ficha__nome"
                      placeholder="Nome"
                      value={pessoa.nome}
                      onChange={(e) => mudarPessoa(pessoa.id, { nome: e.target.value })}
                      onBlur={() => salvarPessoa(pessoa.id)}
                      aria-label="Nome"
                    />
                    {removendoPessoa === pessoa.id ? (
                      <button
                        type="button"
                        className="ficha__confirmar"
                        onClick={() => removerPessoa(pessoa.id)}
                      >
                        Excluir
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="icone-botao icone-botao--perigo"
                        aria-label={`Remover ${pessoa.nome || "pessoa"}`}
                        onClick={() => removerPessoa(pessoa.id)}
                      >
                        <Trash size={18} />
                      </button>
                    )}
                  </div>

                  <div className="grade grade--2">
                    <input
                      className="entrada"
                      placeholder="Função"
                      value={pessoa.funcao}
                      onChange={(e) => mudarPessoa(pessoa.id, { funcao: e.target.value })}
                      onBlur={() => salvarPessoa(pessoa.id)}
                      aria-label="Função"
                    />
                    <input
                      className="entrada"
                      placeholder="Pronomes"
                      value={pessoa.pronomes}
                      onChange={(e) => mudarPessoa(pessoa.id, { pronomes: e.target.value })}
                      onBlur={() => salvarPessoa(pessoa.id)}
                      aria-label="Pronomes"
                    />
                  </div>

                  <div className="ficha__valor">
                    <span>Diária</span>
                    <div className="dinheiro">
                      <span aria-hidden>R$</span>
                      <input
                        inputMode="numeric"
                        value={maskCents(pessoa.diaria)}
                        onChange={(e) =>
                          mudarPessoa(pessoa.id, { diaria: digitsToCents(e.target.value) })
                        }
                        onBlur={() => salvarPessoa(pessoa.id)}
                        aria-label="Valor da diária"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button type="button" className="adicionar" onClick={() => void adicionarPessoa()}>
            <Plus size={18} />
            Adicionar pessoa
          </button>
        </section>

        <section className="bloco">
          <div className="bloco__topo">
            <h2>Equipamentos</h2>
            <span>Câmera, lentes, áudio: o que entra na diária.</span>
          </div>

          {itens.length === 0 ? (
            <div className="catalogo-vazio">
              <p>
                Cadastre os equipamentos que você costuma alugar com os valores de cada um.
                Na proposta, basta marcar o que vai usar.
              </p>
            </div>
          ) : (
            <div className="catalogo">
              {itens.map((item) => (
                <div className="ficha ficha--equipamento" key={item.id}>
                  <div className="ficha__topo">
                    <input
                      className="entrada ficha__nome"
                      placeholder="Ex.: Câmera Sony FX3"
                      value={item.nome}
                      onChange={(e) => mudarItem(item.id, { nome: e.target.value })}
                      onBlur={() => salvarItem(item.id)}
                      aria-label="Equipamento"
                    />
                    {removendoItem === item.id ? (
                      <button
                        type="button"
                        className="ficha__confirmar"
                        onClick={() => removerItem(item.id)}
                      >
                        Excluir
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="icone-botao icone-botao--perigo"
                        aria-label={`Remover ${item.nome || "equipamento"}`}
                        onClick={() => removerItem(item.id)}
                      >
                        <Trash size={18} />
                      </button>
                    )}
                  </div>
                  <div className="ficha__valor">
                    <span>Valor</span>
                    <div className="dinheiro">
                      <span aria-hidden>R$</span>
                      <input
                        inputMode="numeric"
                        value={maskCents(item.valor)}
                        onChange={(e) =>
                          mudarItem(item.id, { valor: digitsToCents(e.target.value) })
                        }
                        onBlur={() => salvarItem(item.id)}
                        aria-label="Valor do equipamento"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button type="button" className="adicionar" onClick={() => void adicionarItem()}>
            <Plus size={18} />
            Adicionar equipamento
          </button>
        </section>

        <p className="equipe__nota">
          Esses valores são uma base. Na proposta você pode ajustar cada linha (meia
          diária, mais um dia, desconto) antes de fechar o total.
        </p>
      </main>
    </>
  );
}
