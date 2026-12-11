"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Equipamento, ModeloTema, Pessoa, Profissional, Proposta, Studio } from "@/lib/types";
import type { MudancasIA, ResumoIA } from "@/lib/ia";
import { brl, totalDasLinhas, valorDoSinal } from "@/lib/money";
import { uid } from "@/lib/defaults";
import { lerTema } from "@/lib/modelos";
import { vibrar } from "@/lib/feedback";
import { pontoDate } from "@/lib/dates";
import { comprimirImagem } from "@/lib/imagem";
import { salvarPropostaAction, enviarFotoAction, gerarComIAAction, sortearModeloAction } from "@/app/actions/propostas";
import { Campo, CampoArea, CampoData, CampoDinheiro, CampoTexto } from "@/components/Campos";
import { ArrowLeft, ArrowRight, Camera, Check, ChevronDown, Close, Eye, Plus, Sparkles, Trash } from "@/components/Icons";
import { Marca } from "@/components/Marca";

const ETAPAS = [
  { chave: "cliente", nome: "Cliente", titulo: "Quem é o cliente", desc: "O nome que abre a proposta e a pessoa que vai receber." },
  { chave: "escopo", nome: "Escopo", titulo: "O que vamos fazer", desc: "O objetivo em uma frase e o que está incluso no serviço." },
  { chave: "valores", nome: "Valores", titulo: "Quanto custa", desc: "O investimento, o sinal e como o restante é pago." },
  { chave: "datas", nome: "Datas", titulo: "Quando acontece", desc: "As cinco datas que o cliente acompanha até a entrega." },
  { chave: "equipe", nome: "Equipe", titulo: "Quem faz", desc: "As pessoas que assinam o trabalho, com foto e função." },
] as const;

const PARCELAS = ["à vista", "2x", "3x", "4x"];
const QUANDO = ["na entrega", "na captação", "50% na captação e 50% na entrega"];

const MODELOS_DOC = [
  { id: "", nome: "Padrão" },
  { id: "traco", nome: "Traço" },
  { id: "editorial", nome: "Editorial" },
  { id: "bloco", nome: "Bloco" },
];

const primeiroNome = (nome: string) => (nome || "").trim().split(/\s+/)[0] || "";

const iniciaisPessoa = (nome: string) =>
  (nome || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase() || "?";

const horaCurta = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Recife",
  }).format(new Date(iso));

export function Editor({
  proposta,
  studio,
  profissionais,
  equipamentos,
  modelos,
}: {
  proposta: Proposta;
  studio: Studio;
  profissionais: Profissional[];
  equipamentos: Equipamento[];
  modelos: ModeloTema[];
}) {
  const router = useRouter();
  const [p, setP] = useState<Proposta>(proposta);
  const [listaModelos, setListaModelos] = useState<ModeloTema[]>(modelos);
  const [etapa, setEtapa] = useState(0);
  const [direcao, setDirecao] = useState<"frente" | "tras">("frente");
  const [estado, setEstado] = useState<"salvo" | "salvando" | "erro" | "offline">("salvo");
  const [salvoEm, setSalvoEm] = useState(proposta.atualizadoEm);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [aviso, setAviso] = useState("");
  const [enviandoFoto, setEnviandoFoto] = useState<string | null>(null);
  const [iaAberta, setIaAberta] = useState(true);
  const [textoIA, setTextoIA] = useState("");
  const [gerandoIA, setGerandoIA] = useState(false);
  const [erroIA, setErroIA] = useState("");
  const [previaIA, setPreviaIA] = useState<{ mudancas: MudancasIA; resumo: ResumoIA[] } | null>(null);
  const [sorteando, setSorteando] = useState(false);

  const pRef = useRef(p);
  pRef.current = p;
  const sujo = useRef(false);
  const emVoo = useRef(false);
  const pendente = useRef(false);
  const primeira = useRef(true);

  const chavePendente = () => `caldo:pendente:${proposta.slug}`;

  const guardarPendente = () => {
    try {
      localStorage.setItem(chavePendente(), JSON.stringify(pRef.current));
    } catch {
      /* armazenamento cheio/bloqueado: segue o fluxo normal */
    }
  };

  const salvarAgora = async () => {
    if (!sujo.current) return;
    if (emVoo.current) {
      pendente.current = true;
      return;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      guardarPendente();
      setEstado("offline");
      return;
    }
    emVoo.current = true;
    setEstado("salvando");
    try {
      const resposta = await salvarPropostaAction(pRef.current);
      if (resposta.ok) {
        sujo.current = false;
        try {
          localStorage.removeItem(chavePendente());
        } catch {
          /* ok */
        }
        setEstado("salvo");
        setSalvoEm(resposta.atualizadoEm);
        vibrar(6);
      } else {
        guardarPendente();
        setEstado(typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "erro");
      }
    } catch {
      guardarPendente();
      setEstado(typeof navigator !== "undefined" && !navigator.onLine ? "offline" : "erro");
    } finally {
      emVoo.current = false;
    }
    if (pendente.current) {
      pendente.current = false;
      sujo.current = true;
      await salvarAgora();
    }
  };

  // fila offline: restaura o que ficou salvo neste aparelho e sincroniza
  // assim que a conexão voltar
  useEffect(() => {
    try {
      const bruto = localStorage.getItem(`caldo:pendente:${proposta.slug}`);
      if (bruto) {
        const restaurada = JSON.parse(bruto) as Proposta;
        if (restaurada && restaurada.slug === proposta.slug) {
          setP(restaurada);
          sujo.current = true;
          setEstado(navigator.onLine ? "salvando" : "offline");
          window.setTimeout(() => void salvarAgora(), 600);
        }
      }
    } catch {
      /* pendência inválida é ignorada */
    }
    const aoVoltar = () => {
      if (sujo.current) void salvarAgora();
    };
    window.addEventListener("online", aoVoltar);
    return () => window.removeEventListener("online", aoVoltar);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    if (!sujo.current) return;
    const timer = window.setTimeout(() => {
      void salvarAgora();
    }, 800);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p]);

  useEffect(() => {
    const aviso = (evento: BeforeUnloadEvent) => {
      if (sujo.current) {
        evento.preventDefault();
        evento.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, []);

  function alterar<K extends keyof Proposta>(campo: K, valor: Proposta[K]) {
    setP((atual) => ({ ...atual, [campo]: valor }));
    sujo.current = true;
    setEstado("salvando");
    setErros((atuais) => {
      if (!atuais[campo as string]) return atuais;
      const copia = { ...atuais };
      delete copia[campo as string];
      return copia;
    });
  }

  const total = totalDasLinhas(p.linhas);
  const sinal = valorDoSinal(p.linhas, p.sinalPct);
  const fotoMini = p.equipe.find((x) => x.foto)?.foto;

  const validar = (indice: number) => {
    const problemas: Record<string, string> = {};
    if (indice === 0) {
      if (!p.cliente.trim()) problemas.cliente = "Escreva o nome do cliente.";
      if (!p.contato.trim()) problemas.contato = "Quem vai receber a proposta?";
      if (!p.tipo.trim()) problemas.tipo = "Escolha o tipo de trabalho.";
    }
    if (indice === 1) {
      if (!p.objetivo.trim()) problemas.objetivo = "Descreva o que será feito.";
      if (!p.servicos.some((item) => item.trim())) problemas.servicos = "Inclua pelo menos um item.";
    }
    if (indice === 2) {
      if (total <= 0) problemas.linhas = "Coloque o valor do serviço.";
      if (!p.pix.trim()) problemas.pix = "O cliente precisa de uma chave Pix para fechar.";
    }
    if (indice === 3) {
      if (p.cronograma.some((etapa) => !etapa.data)) problemas.cronograma = "Preencha todas as datas.";
    }
    return problemas;
  };

  const deslize = useRef<{ x: number; y: number } | null>(null);

  const aoDeslizarInicio = (evento: React.TouchEvent) => {
    const alvo = evento.target as HTMLElement;
    if (alvo.closest("input, textarea, select, .passos, .modelos, .chips, .ia__texto")) {
      deslize.current = null;
      return;
    }
    const toque = evento.touches[0];
    deslize.current = { x: toque.clientX, y: toque.clientY };
  };

  const aoDeslizarFim = (evento: React.TouchEvent) => {
    const inicio = deslize.current;
    deslize.current = null;
    if (!inicio) return;
    const toque = evento.changedTouches[0];
    const dx = toque.clientX - inicio.x;
    const dy = Math.abs(toque.clientY - inicio.y);
    if (Math.abs(dx) < 64 || dy > 48) return;
    vibrar(8);
    void irPara(dx < 0 ? etapa + 1 : etapa - 1);
  };

  const irPara = async (indice: number) => {
    const destino = Math.max(0, Math.min(ETAPAS.length - 1, indice));
    if (destino === etapa) return;
    setDirecao(destino >= etapa ? "frente" : "tras");
    // muda de etapa na hora; o salvamento segue em segundo plano
    setEtapa(destino);
    setErros({});
    window.scrollTo({ top: 0, behavior: "smooth" });
    void salvarAgora();
  };

  const voltar = () => {
    if (etapa === 0) {
      void salvarAgora();
      router.push("/");
      return;
    }
    void irPara(etapa - 1);
  };

  const continuar = async () => {
    const problemas = validar(etapa);
    setErros(problemas);
    if (Object.keys(problemas).length > 0) {
      const primeiro = Object.keys(problemas)[0];
      const alvo =
        document.getElementById(primeiro) ||
        document.querySelector(`[data-campo="${primeiro}"]`);
      (alvo as HTMLElement | null)?.focus();
      return;
    }
    if (etapa === ETAPAS.length - 1) {
      await salvarAgora();
      window.location.href = `/propostas/${p.slug}/proposta`;
      return;
    }
    await irPara(etapa + 1);
  };

  const subirFoto = async (arquivo: File, pessoaId: string) => {
    setAviso("");
    setEnviandoFoto(pessoaId);
    try {
      const comprimida = await comprimirImagem(arquivo);
      const dados = new FormData();
      dados.append("foto", new File([comprimida], "equipe.webp", { type: "image/webp" }));
      const resposta = await enviarFotoAction(dados);
      if (resposta.ok) {
        alterar(
          "equipe",
          pRef.current.equipe.map((pessoa) =>
            pessoa.id === pessoaId ? { ...pessoa, foto: resposta.url } : pessoa,
          ),
        );
      } else {
        setAviso(resposta.erro);
      }
    } catch {
      setAviso("Não foi possível usar essa foto. Tente outra.");
    } finally {
      setEnviandoFoto(null);
    }
  };

  const atualizarPessoa = (id: string, campos: Partial<Pessoa>) => {
    alterar(
      "equipe",
      p.equipe.map((pessoa) => (pessoa.id === id ? { ...pessoa, ...campos } : pessoa)),
    );
  };

  const completo = (indice: number) => Object.keys(validar(indice)).length === 0;

  const alternarDiaria = (pessoa: Profissional) => {
    const id = `diaria:${pessoa.id}`;
    if (p.linhas.some((linha) => linha.id === id)) {
      alterar("linhas", p.linhas.filter((linha) => linha.id !== id));
      return;
    }
    alterar("linhas", [
      ...p.linhas,
      {
        id,
        label: "Diária",
        detalhe: [pessoa.nome, pessoa.funcao].filter(Boolean).join(" · ") || "equipe",
        valor: pessoa.diaria,
      },
    ]);
  };

  const alternarEquipamento = (item: Equipamento) => {
    const id = `equip:${item.id}`;
    if (p.linhas.some((linha) => linha.id === id)) {
      alterar("linhas", p.linhas.filter((linha) => linha.id !== id));
      return;
    }
    alterar("linhas", [
      ...p.linhas,
      { id, label: "Equipamentos", detalhe: item.nome || "item", valor: item.valor },
    ]);
  };

  const puxarDaEquipe = (pessoa: Profissional) => {
    if (p.equipe.length >= 3) return;
    alterar("equipe", [
      ...p.equipe,
      {
        id: uid(),
        nome: pessoa.nome,
        pronomes: pessoa.pronomes,
        funcao: pessoa.funcao,
        foto: pessoa.foto,
      },
    ]);
  };

  const gerarIA = async () => {
    if (!textoIA.trim() || gerandoIA) return;
    setGerandoIA(true);
    setErroIA("");
    setPreviaIA(null);
    try {
      const resposta = await gerarComIAAction(p.slug, textoIA);
      if (resposta.ok) {
        setPreviaIA({ mudancas: resposta.mudancas, resumo: resposta.resumo });
      } else {
        setErroIA(resposta.erro);
      }
    } catch {
      setErroIA("Não foi possível falar com a IA agora. Tente de novo.");
    } finally {
      setGerandoIA(false);
    }
  };

  const aplicarIA = () => {
    if (!previaIA) return;
    vibrar([25, 40, 25]);
    setP((atual) => ({ ...atual, ...previaIA.mudancas }));
    sujo.current = true;
    setEstado("salvando");
    setErros({});
    setPreviaIA(null);
    setTextoIA("");
  };

  const descartarIA = () => {
    setPreviaIA(null);
    setErroIA("");
  };

  const sortearModelo = async () => {
    if (sorteando) return;
    setSorteando(true);
    try {
      const r = await sortearModeloAction();
      if (r.ok) {
        alterar("modelo", r.modelo);
        setListaModelos((atual) => [r.tema, ...atual.filter((m) => m.id !== r.tema.id)].slice(0, 24));
      }
    } catch {
      /* mantém o modelo atual */
    } finally {
      setSorteando(false);
    }
  };

  useEffect(() => {
    document
      .querySelector(".passo-botao--ativo")
      ?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [etapa]);

  return (
    <div
      className="editor"
      onTouchStart={aoDeslizarInicio}
      onTouchEnd={aoDeslizarFim}
    >
      <header className="editor__topo">
        <Link href="/" className="icone-botao" aria-label="Voltar para as propostas">
          <ArrowLeft size={22} />
        </Link>
        <div className="editor__identidade">
          <p>Proposta nº {p.numero}</p>
          <span className={`editor__salvo editor__salvo--${estado}`}>
            {estado === "salvando"
              ? "Salvando"
              : estado === "offline"
                ? "Sem conexão"
                : estado === "erro"
                  ? "Não salvo"
                  : "Salvo"}
            {estado === "salvo" ? ` às ${horaCurta(salvoEm)}` : ""}
          </span>
        </div>
        <Link href={`/propostas/${p.slug}/proposta`} className="editor__ver">
          <Eye size={18} />
          <span>Ver</span>
        </Link>
      </header>
      <div className="editor__progresso" aria-hidden>
        <i style={{ width: `${((etapa + 1) / ETAPAS.length) * 100}%` }} />
      </div>

      <nav className="passos" aria-label="Etapas da proposta">
        {ETAPAS.map((item, indice) => (
          <button
            key={item.chave}
            type="button"
            className={[
              "passo-botao",
              etapa === indice ? "passo-botao--ativo" : "",
              completo(indice) ? "passo-botao--completo" : "",
            ].join(" ")}
            onClick={() => irPara(indice)}
            aria-current={etapa === indice ? "step" : undefined}
          >
            <b>{String(indice + 1).padStart(2, "0")}</b>
            <span>{item.nome}</span>
          </button>
        ))}
      </nav>

      <main className="editor__conteudo">
        <div className="passo-cabecalho">
          <p className="rotulo">Etapa {etapa + 1} de {ETAPAS.length}</p>
          <h1>{ETAPAS[etapa].titulo}</h1>
          <p className="passo-cabecalho__desc">{ETAPAS[etapa].desc}</p>
        </div>

        <section className={`ia ${iaAberta ? "ia--aberta" : ""}`}>
          <button
            type="button"
            className="ia__cabeca"
            onClick={() => setIaAberta((atual) => !atual)}
            aria-expanded={iaAberta}
          >
            <span className="ia__marca">
              <Sparkles size={17} />
              Monte com a IA
            </span>
            <span className="ia__seta" aria-hidden>
              <ChevronDown size={16} />
            </span>
          </button>

          {iaAberta ? (
            <div className="ia__corpo">
              <textarea
                className="ia__texto"
                rows={3}
                maxLength={2000}
                placeholder='Escreva do seu jeito: "video 30s insta padaria do ze, 1 diaria dia 15, henrique e barretinho, entrega dia 20"'
                value={textoIA}
                onChange={(evento) => {
                  setTextoIA(evento.target.value);
                  setErroIA("");
                }}
              />
              <div className="ia__acoes">
                <span className="ia__contador">{textoIA.length}/2000</span>
                <button
                  type="button"
                  className="botao botao--primario"
                  onClick={gerarIA}
                  disabled={gerandoIA || !textoIA.trim()}
                >
                  {gerandoIA ? "Montando" : "Montar proposta"}
                  {gerandoIA ? null : <Sparkles size={18} />}
                </button>
              </div>

              {erroIA ? (
                <p className="aviso aviso--erro" role="alert">
                  {erroIA}{" "}
                  <button
                    type="button"
                    className="aviso__acao"
                    onClick={() => window.location.reload()}
                  >
                    Recarregar
                  </button>
                </p>
              ) : null}

              {previaIA ? (
                <div className="ia__previa">
                  <p className="ia__previa-titulo">
                    A IA preparou
                    <span>
                      {previaIA.resumo.length
                        ? `${previaIA.resumo.length} ${previaIA.resumo.length === 1 ? "mudança" : "mudanças"}`
                        : "sem mudanças"}
                    </span>
                  </p>
                  {previaIA.resumo.length ? (
                    <ul className="ia__lista">
                      {previaIA.resumo.map((item) => (
                        <li key={item.campo}>
                          <span>{item.campo}</span>
                          <strong>{item.valor}</strong>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="ia__nada">
                      A IA não encontrou nada para mudar. Tente escrever mais detalhes.
                    </p>
                  )}
                  <div className="ia__botoes">
                    <button type="button" className="botao botao--fantasma" onClick={descartarIA}>
                      Descartar
                    </button>
                    <button
                      type="button"
                      className="botao botao--primario"
                      onClick={aplicarIA}
                      disabled={!previaIA.resumo.length}
                    >
                      <Check size={18} />
                      Aplicar na proposta
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>

        {aviso ? (
          <p className="aviso aviso--erro" role="alert">
            {aviso}
          </p>
        ) : null}

        <div className={`passo-conteudo passo-conteudo--${direcao}`} key={ETAPAS[etapa].chave}>
          {etapa === 0 ? (
            <>
              <section className="bloco">
                <div className="bloco__topo">
                  <h2>Documento</h2>
                  <span className="agora-uma-linha">O número sai automático. A validade é contada de hoje.</span>
                </div>
                <div className="grade grade--documento">
                  <CampoTexto
                    id="numero"
                    label="Número"
                    value={p.numero}
                    onChange={(e) => alterar("numero", e.target.value.replace(/\D/g, "").slice(0, 4))}
                    inputMode="numeric"
                  />
                  <CampoData
                    id="emitidaEm"
                    label="Emitida em"
                    valor={p.emitidaEm}
                    onChange={(valor) => alterar("emitidaEm", valor)}
                  />
                  <CampoData
                    id="validadeEm"
                    label="Vale até"
                    valor={p.validadeEm}
                    onChange={(valor) => alterar("validadeEm", valor)}
                  />
                </div>

                <div className="campo">
                  <span className="campo__rotulo">Modelo do documento</span>
                  <div className="modelos" role="radiogroup" aria-label="Modelo do documento">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={false}
                      className="modelo modelo--sorteio"
                      onClick={() => void sortearModelo()}
                      disabled={sorteando}
                    >
                      <span className="modelo__mini modelo__mini--sorteio" aria-hidden>
                        <Sparkles size={17} />
                      </span>
                      <span className="modelo__nome">{sorteando ? "Sorteando…" : "Aleatório"}</span>
                    </button>
                    {MODELOS_DOC.map((modelo) => {
                      const ativo = p.modelo === modelo.id;
                      return (
                        <button
                          key={modelo.id || "padrao"}
                          type="button"
                          role="radio"
                          aria-checked={ativo}
                          className={`modelo ${ativo ? "modelo--ativo" : ""}`}
                          onClick={() => alterar("modelo", modelo.id)}
                        >
                          <span
                            className={`modelo__mini modelo__mini--${modelo.id || "padrao"}`}
                            aria-hidden
                          >
                            <em
                              className="modelo__foto"
                              style={fotoMini ? { backgroundImage: `url(${fotoMini})` } : undefined}
                            />
                            <i />
                            <i />
                            <i />
                          </span>
                          <span className="modelo__nome">{modelo.nome}</span>
                        </button>
                      );
                    })}
                    {listaModelos.map((tema) => {
                      const ativo = lerTema(p.modelo || "")?.id === tema.id;
                      return (
                        <button
                          key={tema.id}
                          type="button"
                          role="radio"
                          aria-checked={ativo}
                          className={`modelo ${ativo ? "modelo--ativo" : ""}`}
                          onClick={() => alterar("modelo", JSON.stringify(tema))}
                        >
                          <span
                            className="modelo__mini modelo__mini--tema"
                            style={{ background: tema.cores.creme }}
                            aria-hidden
                          >
                            <b className="modelo__cabeca" style={{ background: tema.cores.verde }} />
                            <b
                              className="modelo__pill"
                              style={{
                                background: tema.cores.laranja,
                                borderRadius: `${Math.min(tema.raio, 12) / 2}px`,
                              }}
                            />
                            <i style={{ background: tema.cores.verde }} />
                            <i style={{ background: tema.cores.verde }} />
                          </span>
                          <span className="modelo__nome">{tema.nome || "Tema"}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              <section className="bloco">
                <div className="bloco__topo">
                  <h2>Cliente</h2>
                  <span>Como o nome aparece no topo do documento.</span>
                </div>
                <CampoTexto
                  id="cliente"
                  label="Cliente ou empresa"
                  placeholder="Ex.: Padaria do Zé"
                  value={p.cliente}
                  onChange={(e) => alterar("cliente", e.target.value)}
                  erro={erros.cliente}
                  obrigatorio
                  autoComplete="organization"
                />
                <CampoTexto
                  id="projeto"
                  label="Projeto"
                  hint="opcional"
                  placeholder="Ex.: campanha de aniversário de 10 anos"
                  value={p.projeto}
                  onChange={(e) => alterar("projeto", e.target.value)}
                />
                <CampoTexto
                  id="contato"
                  label="Aos cuidados de"
                  placeholder="Nome da pessoa que recebe a proposta"
                  value={p.contato}
                  onChange={(e) => alterar("contato", e.target.value)}
                  erro={erros.contato}
                  obrigatorio
                  autoComplete="name"
                />
                <CampoTexto
                  id="tipo"
                  label="Tipo de trabalho"
                  placeholder="Escolha ou escreva"
                  list="tipos-trabalho"
                  value={p.tipo}
                  onChange={(e) => alterar("tipo", e.target.value)}
                  erro={erros.tipo}
                  obrigatorio
                />
                <datalist id="tipos-trabalho">
                  {[
                    "Vídeo institucional",
                    "Conteúdo para redes",
                    "Registro de espetáculo",
                    "Videoclipe",
                    "Documentário",
                    "Cobertura de evento",
                    "Curta-metragem",
                    "Ensaio audiovisual",
                  ].map((tipo) => (
                    <option key={tipo} value={tipo} />
                  ))}
                </datalist>
              </section>
            </>
          ) : null}

          {etapa === 1 ? (
            <>
              <section className="bloco">
                <div className="bloco__topo">
                  <h2>Objetivo</h2>
                  <span>O que será feito, em uma ou duas frases.</span>
                </div>
                <CampoArea
                  id="objetivo"
                  label="O que a Caldo vai entregar"
                  placeholder="Ex.: vídeo de 30s para o Instagram, com 1 diária de captação, edição e entrega vertical."
                  rows={4}
                  maxLength={800}
                  value={p.objetivo}
                  onChange={(e) => alterar("objetivo", e.target.value)}
                  erro={erros.objetivo}
                  obrigatorio
                />
                <p className="contador">{(p.objetivo || "").length}/800</p>
              </section>

              <section className="bloco">
                <div className="bloco__topo">
                  <h2>Boas-vindas</h2>
                  <span>Um texto curto e descontraído, do jeito da Caldo.</span>
                </div>
                <CampoArea
                  id="boasVindas"
                  label="Mensagem para o cliente"
                  rows={5}
                  maxLength={700}
                  value={p.boasVindas}
                  onChange={(e) => alterar("boasVindas", e.target.value)}
                />
                <p className="contador">{(p.boasVindas || "").length}/700</p>
              </section>

              <section className="bloco">
                <div className="bloco__topo">
                  <h2>Serviços inclusos</h2>
                  <span>Cada linha vira um item da lista no documento.</span>
                </div>
                {erros.servicos ? <p className="campo__erro">{erros.servicos}</p> : null}
                <div className="lista-campos">
                  {p.servicos.map((servico, indice) => (
                    <div className="lista-campos__item" key={indice}>
                      <input
                        className="entrada"
                        value={servico}
                        data-campo={indice === 0 ? "servicos" : undefined}
                        aria-label={`Serviço ${indice + 1}`}
                        placeholder="Ex.: Captação: 1 diária de 8 horas"
                        onChange={(e) => {
                          const copia = [...p.servicos];
                          copia[indice] = e.target.value;
                          alterar("servicos", copia);
                        }}
                      />
                      <button
                        type="button"
                        className="icone-botao icone-botao--perigo"
                        aria-label={`Remover serviço ${indice + 1}`}
                        onClick={() => alterar("servicos", p.servicos.filter((_, i) => i !== indice))}
                      >
                        <Close size={18} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="adicionar"
                  onClick={() => alterar("servicos", [...p.servicos, ""])}
                >
                  <Plus size={18} />
                  Adicionar serviço
                </button>
                <p className="dica">
                  Dica de casa: pré-produção, captação, edição, entrega e backup. Nessa
                  ordem, o cliente entende o que está comprando.
                </p>
              </section>
            </>
          ) : null}

          {etapa === 2 ? (
            <>
              {profissionais.length > 0 || equipamentos.length > 0 ? (
                <section className="bloco">
                  <div className="bloco__topo">
                    <h2>Cálculo automático</h2>
                    <span>Marque quem vai trabalhar e o que vai usar: os valores entram nas linhas.</span>
                  </div>

                  {profissionais.length > 0 ? (
                    <div className="campo">
                      <span className="campo__rotulo">Quem vai trabalhar</span>
                      <div className="chips chips--valores">
                        {profissionais.map((pessoa) => {
                          const ativo = p.linhas.some((linha) => linha.id === `diaria:${pessoa.id}`);
                          return (
                            <button
                              key={pessoa.id}
                              type="button"
                              className={`chip chip--valor ${ativo ? "chip--ativo" : ""}`}
                              onClick={() => alternarDiaria(pessoa)}
                              aria-pressed={ativo}
                            >
                              <span className="avatar-mini" aria-hidden>
                                {pessoa.foto ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={pessoa.foto} alt="" />
                                ) : (
                                  iniciaisPessoa(pessoa.nome)
                                )}
                              </span>
                              <span>{primeiroNome(pessoa.nome) || "Sem nome"}</span>
                              <b>{brl(pessoa.diaria)}</b>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}

                  {equipamentos.length > 0 ? (
                    <div className="campo">
                      <span className="campo__rotulo">Equipamentos</span>
                      <div className="chips chips--valores">
                        {equipamentos.map((item) => {
                          const ativo = p.linhas.some((linha) => linha.id === `equip:${item.id}`);
                          return (
                            <button
                              key={item.id}
                              type="button"
                              className={`chip chip--valor ${ativo ? "chip--ativo" : ""}`}
                              onClick={() => alternarEquipamento(item)}
                              aria-pressed={ativo}
                            >
                              <span>{item.nome || "Sem nome"}</span>
                              <b>{brl(item.valor)}</b>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </section>
              ) : null}

              <section className="bloco">
                <div className="bloco__topo">
                  <h2>O que compõe o valor</h2>
                  <span>Serviço e equipamentos, separados como no modelo.</span>
                </div>
                {erros.linhas ? <p className="campo__erro">{erros.linhas}</p> : null}
                <div className="linhas-valor">
                  {p.linhas.map((linha, indice) => (
                    <div className="linha-valor" key={linha.id}>
                      <div className="linha-valor__topo">
                        <CampoTexto
                          id={`linha-label-${linha.id}`}
                          label={indice === 0 ? "Serviço" : "Outro item"}
                          value={linha.label}
                          onChange={(e) => {
                            const copia = p.linhas.map((item) =>
                              item.id === linha.id ? { ...item, label: e.target.value } : item,
                            );
                            alterar("linhas", copia);
                          }}
                        />
                        <button
                          type="button"
                          className="icone-botao icone-botao--perigo"
                          aria-label="Remover item"
                          onClick={() => alterar("linhas", p.linhas.filter((item) => item.id !== linha.id))}
                        >
                          <Trash size={18} />
                        </button>
                      </div>
                      <CampoTexto
                        id={`linha-detalhe-${linha.id}`}
                        label="Detalhe"
                        hint="entre parênteses no PDF"
                        placeholder="Ex.: 1 diária de 8h, transporte e alimentação"
                        value={linha.detalhe}
                        onChange={(e) => {
                          const copia = p.linhas.map((item) =>
                            item.id === linha.id ? { ...item, detalhe: e.target.value } : item,
                          );
                          alterar("linhas", copia);
                        }}
                      />
                      <CampoDinheiro
                        id={`linha-valor-${linha.id}`}
                        label="Valor"
                        valor={linha.valor}
                        onChange={(valor) => {
                          const copia = p.linhas.map((item) =>
                            item.id === linha.id ? { ...item, valor } : item,
                          );
                          alterar("linhas", copia);
                        }}
                      />
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="adicionar"
                  onClick={() =>
                    alterar("linhas", [
                      ...p.linhas,
                      { id: uid(), label: "", detalhe: "", valor: 0 },
                    ])
                  }
                >
                  <Plus size={18} />
                  Adicionar item
                </button>
              </section>

              <section className="bloco">
                <div className="bloco__topo">
                  <h2>Condições</h2>
                  <span>Sinal, hora extra e o jeito de pagar.</span>
                </div>
                <div className="grade grade--2">
                  <CampoTexto
                    id="sinalPct"
                    label="Sinal"
                    hint="%"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={100}
                    value={p.sinalPct}
                    onChange={(e) => alterar("sinalPct", Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                  />
                  <CampoDinheiro
                    id="horaExtra"
                    label="Hora extra"
                    valor={p.horaExtra}
                    onChange={(valor) => alterar("horaExtra", valor)}
                  />
                </div>

                <div className="campo">
                  <span className="campo__rotulo">Parcelamento</span>
                  <div className="chips">
                    {PARCELAS.map((opcao) => (
                      <button
                        key={opcao}
                        type="button"
                        className={`chip ${p.parcelas === opcao ? "chip--ativo" : ""}`}
                        onClick={() => alterar("parcelas", opcao)}
                        aria-pressed={p.parcelas === opcao}
                      >
                        {opcao}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="campo">
                  <label htmlFor="pagamentoQuando" className="campo__rotulo">
                    Restante pago
                  </label>
                  <select
                    id="pagamentoQuando"
                    className="entrada entrada--select"
                    value={p.pagamentoQuando}
                    onChange={(e) => alterar("pagamentoQuando", e.target.value)}
                  >
                    {QUANDO.map((opcao) => (
                      <option key={opcao} value={opcao}>
                        {opcao}
                      </option>
                    ))}
                  </select>
                </div>

                <CampoTexto
                  id="pix"
                  label="Chave Pix"
                  placeholder="telefone, e-mail, CNPJ ou chave aleatória"
                  value={p.pix}
                  onChange={(e) => alterar("pix", e.target.value)}
                  erro={erros.pix}
                  obrigatorio
                />
                {studio.pix && p.pix !== studio.pix ? (
                  <button type="button" className="adicionar" onClick={() => alterar("pix", studio.pix)}>
                    Usar o Pix padrão da produtora
                  </button>
                ) : null}
              </section>

              <section className="resumo-valores" aria-live="polite">
                <div>
                  <span>Total da proposta</span>
                  <strong>{brl(total)}</strong>
                </div>
                <div>
                  <span>Sinal para reservar ({p.sinalPct}%)</span>
                  <strong>{brl(sinal)}</strong>
                </div>
              </section>
            </>
          ) : null}

          {etapa === 3 ? (
            <section className="bloco">
              <div className="bloco__topo">
                <h2>Linha do tempo</h2>
                <span>Cinco datas contam a história até a entrega.</span>
              </div>
              {erros.cronograma ? <p className="campo__erro">{erros.cronograma}</p> : null}
              <div className="cronograma-campos">
                {p.cronograma.map((etapaAtual, indice) => (
                  <div className="cronograma-campo" key={etapaAtual.id}>
                    <span className="cronograma-campo__numero">{String(indice + 1).padStart(2, "0")}</span>
                    <div className="cronograma-campo__campos">
                      <CampoTexto
                        id={`etapa-label-${etapaAtual.id}`}
                        label="Etapa"
                        value={etapaAtual.label}
                        onChange={(e) => {
                          const copia = p.cronograma.map((item) =>
                            item.id === etapaAtual.id ? { ...item, label: e.target.value } : item,
                          );
                          alterar("cronograma", copia);
                        }}
                      />
                      <CampoData
                        id={`etapa-data-${etapaAtual.id}`}
                        label="Data"
                        valor={etapaAtual.data}
                        onChange={(valor) => {
                          const copia = p.cronograma.map((item) =>
                            item.id === etapaAtual.id ? { ...item, data: valor } : item,
                          );
                          alterar("cronograma", copia);
                        }}
                      />
                    </div>
                    {p.cronograma.length > 2 ? (
                      <button
                        type="button"
                        className="icone-botao icone-botao--perigo"
                        aria-label="Remover etapa"
                        onClick={() =>
                          alterar("cronograma", p.cronograma.filter((item) => item.id !== etapaAtual.id))
                        }
                      >
                        <Trash size={18} />
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
              {p.cronograma.length < 6 ? (
                <button
                  type="button"
                  className="adicionar"
                  onClick={() =>
                    alterar("cronograma", [
                      ...p.cronograma,
                      { id: uid(), label: "", data: p.cronograma.at(-1)?.data || p.emitidaEm },
                    ])
                  }
                >
                  <Plus size={18} />
                  Adicionar etapa
                </button>
              ) : null}
              <p className="dica">
                Captação é o dia em que a equipe grava. Deixe o vídeo para aprovação com
                pelo menos uma semana antes da entrega.
              </p>
              <p className="resumo-datas">
                Proposta emitida em <strong>{pontoDate(p.emitidaEm)}</strong> e válida até{" "}
                <strong>{pontoDate(p.validadeEm)}</strong>.
              </p>
            </section>
          ) : null}

          {etapa === 4 ? (
            <section className="bloco">
              <div className="bloco__topo">
                <h2>Equipe</h2>
                <span>Até três pessoas, com foto, nome, pronomes e função.</span>
              </div>

              {profissionais.length > 0 ? (
                <div className="campo">
                  <span className="campo__rotulo">Puxar da equipe da Caldo</span>
                  <div className="chips">
                    {profissionais.map((pessoa) => {
                      const jaEntrou = p.equipe.some(
                        (integrante) => pessoa.nome !== "" && integrante.nome === pessoa.nome,
                      );
                      return (
                        <button
                          key={pessoa.id}
                          type="button"
                          className="chip"
                          disabled={jaEntrou || p.equipe.length >= 3}
                          onClick={() => puxarDaEquipe(pessoa)}
                        >
                          <span className="avatar-mini" aria-hidden>
                            {pessoa.foto ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={pessoa.foto} alt="" />
                            ) : (
                              iniciaisPessoa(pessoa.nome)
                            )}
                          </span>
                          {primeiroNome(pessoa.nome) || "Sem nome"}
                          {pessoa.funcao ? <em> · {pessoa.funcao}</em> : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {p.equipe.length === 0 ? (
                <div className="equipe-vazia">
                  <p>
                    Sem equipe no documento, essa parte não aparece. Se quiser mostrar quem
                    vai estar na diária, adicione as pessoas abaixo.
                  </p>
                </div>
              ) : null}

              <div className="equipe-campos">
                {p.equipe.map((pessoa) => (
                  <div className="pessoa-campo" key={pessoa.id}>
                    <div className="pessoa-campo__foto">
                      <label htmlFor={`foto-${pessoa.id}`} className="foto-botao">
                        {pessoa.foto ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={pessoa.foto} alt="" />
                        ) : (
                          <span>
                            <Camera size={22} />
                            Foto
                          </span>
                        )}
                        {enviandoFoto === pessoa.id ? <em>Enviando</em> : null}
                      </label>
                      <input
                        id={`foto-${pessoa.id}`}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={(evento) => {
                          const arquivo = evento.target.files?.[0];
                          if (arquivo) void subirFoto(arquivo, pessoa.id);
                          evento.currentTarget.value = "";
                        }}
                      />
                      {pessoa.foto ? (
                        <button
                          type="button"
                          className="foto-remover"
                          onClick={() => atualizarPessoa(pessoa.id, { foto: null })}
                        >
                          remover
                        </button>
                      ) : null}
                    </div>

                    <div className="pessoa-campo__dados">
                      <CampoTexto
                        id={`nome-${pessoa.id}`}
                        label="Nome"
                        value={pessoa.nome}
                        onChange={(e) => atualizarPessoa(pessoa.id, { nome: e.target.value })}
                      />
                      <div className="grade grade--2">
                        <CampoTexto
                          id={`pronomes-${pessoa.id}`}
                          label="Pronomes"
                          placeholder="ela/dela"
                          value={pessoa.pronomes}
                          onChange={(e) => atualizarPessoa(pessoa.id, { pronomes: e.target.value })}
                        />
                        <CampoTexto
                          id={`funcao-${pessoa.id}`}
                          label="Função"
                          placeholder="Direção, câmera, som"
                          value={pessoa.funcao}
                          onChange={(e) => atualizarPessoa(pessoa.id, { funcao: e.target.value })}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      className="icone-botao icone-botao--perigo pessoa-campo__remover"
                      aria-label={`Remover ${pessoa.nome || "pessoa"}`}
                      onClick={() => alterar("equipe", p.equipe.filter((item) => item.id !== pessoa.id))}
                    >
                      <Close size={18} />
                    </button>
                  </div>
                ))}
              </div>

              {p.equipe.length < 3 ? (
                <button
                  type="button"
                  className="adicionar"
                  onClick={() =>
                    alterar("equipe", [
                      ...p.equipe,
                      { id: uid(), nome: "", pronomes: "", funcao: "", foto: null },
                    ])
                  }
                >
                  <Plus size={18} />
                  Adicionar pessoa
                </button>
              ) : null}

              <p className="dica">
                Foto na vertical e com o rosto visível. O documento recorta em pé, no
                mesmo tamanho para todo mundo.
              </p>

              <div className="fechamento">
                <h2>A proposta está pronta para conferir</h2>
                <p>
                  O documento usa a diagramação da Caldo. Você pode voltar e ajustar o que
                  quiser antes de gerar o PDF.
                </p>
                <Link href={`/propostas/${p.slug}/proposta`} className="botao botao--primario botao--largo">
                  <Eye size={20} />
                  Ver a proposta
                </Link>
              </div>
            </section>
          ) : null}
        </div>
      </main>

      <div className="editor__barra">
        <button
          type="button"
          className="botao botao--fantasma"
          onClick={voltar}
        >
          <ArrowLeft size={18} />
          Voltar
        </button>
        <button type="button" className="botao botao--primario editor__avancar" onClick={continuar}>
          {etapa === ETAPAS.length - 1 ? "Ver proposta" : "Continuar"}
          {etapa === ETAPAS.length - 1 ? <Eye size={18} /> : <ArrowRight size={18} />}
        </button>
      </div>

      <div className="editor__assinatura">
        <Marca tamanho={22} />
        <span>Caldo de Cana Filmes · desde 2019</span>
      </div>
    </div>
  );
}
