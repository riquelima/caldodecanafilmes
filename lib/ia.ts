import type { Equipamento, Etapa, Linha, Pessoa, Profissional, Proposta, Studio, ModeloTema } from "./types";
import { brl, totalDasLinhas } from "./money";
import { pontoDate, todayISO } from "./dates";
import { uid } from "./defaults";
import { CORES_PADRAO, hexValido, temaLegivel } from "./modelos";

/* ============================================================
   IA da proposta: OpenCode Go (OpenAI Responses API)
   O administrador escreve do jeito dele e a IA devolve só os
   campos que devem mudar, já formatados. Nada é salvo aqui:
   o editor mostra o preview e aplica se a pessoa aprovar.
   ============================================================ */

const URL_IA = "https://opencode.ai/inference/go/openai/v1/responses";
const MODELO = process.env.OPENCODE_MODELO || "subq-savant-1.4-free";
const LIMITE_TEXTO = 2000;

export type MudancasIA = {
  tipo?: string;
  cliente?: string;
  projeto?: string;
  contato?: string;
  objetivo?: string;
  boasVindas?: string;
  servicos?: string[];
  linhas?: Linha[];
  cronograma?: Etapa[];
  equipe?: Pessoa[];
};

export type ResumoIA = { campo: string; valor: string };

export type ResultadoIA =
  | { ok: true; mudancas: MudancasIA; resumo: ResumoIA[] }
  | { ok: false; erro: string };

/* ---------- limite de uso (por processo) ---------- */

const JANELA = 10 * 60 * 1000;
const MAXIMO = 20;
const usos: number[] = [];

function liberado(): boolean {
  const agora = Date.now();
  while (usos.length && agora - usos[0] > JANELA) usos.shift();
  if (usos.length >= MAXIMO) return false;
  usos.push(agora);
  return true;
}

/* ---------- prompt ---------- */

function catalogo(profissionais: Profissional[], equipamentos: Equipamento[]): string {
  const pessoas = profissionais.length
    ? profissionais
        .map((p) => `- ${p.nome || "sem nome"}${p.funcao ? ` · ${p.funcao}` : ""} · diária ${brl(p.diaria)}`)
        .join("\n")
    : "- (catálogo de pessoas vazio)";
  const itens = equipamentos.length
    ? equipamentos.map((e) => `- ${e.nome || "sem nome"} · ${brl(e.valor)}`).join("\n")
    : "- (catálogo de equipamentos vazio)";
  return `EQUIPE (diária por pessoa)\n${pessoas}\n\nEQUIPAMENTOS (valor de cada um)\n${itens}`;
}

function propostaAtual(p: Proposta): string {
  const linhas = p.linhas
    .map((l) => `- ${l.label || "item"}${l.detalhe ? ` (${l.detalhe})` : ""}: ${brl(l.valor)}`)
    .join("\n");
  return [
    `número: ${p.numero}`,
    `tipo: ${p.tipo || "(vazio)"}`,
    `cliente: ${p.cliente || "(vazio)"}`,
    `projeto: ${p.projeto || "(vazio)"}`,
    `contato: ${p.contato || "(vazio)"}`,
    `objetivo: ${p.objetivo || "(vazio)"}`,
    `boas-vindas: ${p.boasVindas || "(vazio)"}`,
    `serviços:\n${p.servicos.map((s) => `- ${s}`).join("\n") || "- (vazio)"}`,
    `linhas:\n${linhas || "- (vazio)"}`,
    `cronograma: ${p.cronograma.map((e) => `${e.label} ${e.data ? pontoDate(e.data) : "?"}`).join(" · ")}`,
  ].join("\n");
}

function montarPrompt(
  p: Proposta,
  studio: Studio,
  profissionais: Profissional[],
  equipamentos: Equipamento[],
): string {
  return `Você é a IA de apoio da Caldo de Cana Filmes, produtora audiovisual de Recife (PE).
O administrador escreve do jeito dele: caixa baixa, caixa alta, abreviado, com erros de digitação, ditado de celular. Você transforma isso na proposta comercial da produtora, com texto impecável.

REGRAS DE ESCRITA
- Português do Brasil, tom da Caldo: direto, leve, acolhedor, sem floreio publicitário.
- Corrija ortografia, acentuação e pontuação. Capitalize nomes próprios de pessoas, empresas, marcas e cidades.
- Nada de CAIXA ALTA no conteúdo: o documento aplica maiúsculas no CSS onde precisa. Escreva em caixa normal.
- Sem emojis, sem markdown, sem hashtags, sem "..." e sem placeholder.
- Frases curtas e completas. Preserve nomes e números que o administrador escreveu.

CAMPOS QUE VOCÊ PODE DEVOLVER (só os que devem mudar)
- tipo: rótulo curto do trabalho. Ex.: "Vídeo institucional", "Registro de espetáculo".
- cliente: nome da empresa ou instituição, só o nome.
- projeto: nome do projeto ou campanha, quando houver.
- contato: a pessoa que recebe a proposta.
- objetivo: 1 a 3 frases sobre o que será feito e entregue.
- boasVindas: 1 a 3 frases recebendo o cliente.
- servicos: lista de 3 a 6 itens na ordem da casa: pré-produção, captação, edição, entrega, backup.
- linhas: itens de investimento [{"label","detalhe","valor"}], com valor em CENTAVOS inteiros.
- cronograma: [{"label","data"}] com data AAAA-MM-DD. Só devolva se o texto falar de datas.
- equipeNomes: nomes das pessoas do catálogo que vão trabalhar no projeto, como no catálogo. Só devolva se o texto citar alguém.

VALORES
- Use o catálogo abaixo quando o texto citar pessoas ou equipamentos que estão nele.
- Se o texto citar um valor fechado (ex.: "R$ 2.000"), use esse valor.
- Nunca invente preço. Na dúvida, não crie linha de valor.

DATAS
- Hoje é ${pontoDate(todayISO())}.
- Use exatamente os rótulos do cronograma atual da proposta.
- Devolva as etapas que têm data para preencher, com datas coerentes entre si (captação antes da aprovação, aprovação antes da entrega).
- Só preencha data quando der para inferir com segurança (ex.: "entrega dia 20" no mês atual).
- Se o texto não falar de datas, não devolva cronograma.

${catalogo(profissionais, equipamentos)}

SOBRE A PRODUTORA
- ${studio.nome}: ${studio.sobre}
- Pix padrão: ${studio.pix || "(não definido)"}

PROPOSTA ATUAL (use como contexto e para não repetir o que já está certo)
${propostaAtual(p)}

SAÍDA
Devolva APENAS JSON válido, sem comentários, sem markdown, neste formato:
{"tipo":"...","cliente":"...","projeto":"...","contato":"...","objetivo":"...","boasVindas":"...","servicos":["..."],"linhas":[{"label":"...","detalhe":"...","valor":12345}],"cronograma":[{"label":"...","data":"2026-12-20"}],"equipeNomes":["Nome completo"]}
Inclua apenas as chaves que vão mudar. Nunca devolva numero, slug, status, aprovação, emitidaEm, validadeEm ou pix.`;
}

/* ---------- chamada ---------- */

async function conversar(
  prompt: string,
  texto: string,
  esforco: "low" | "high" = "high",
  maxSaida = 6000,
): Promise<string> {
  const chave = process.env.OPENCODE_API_KEY;
  if (!chave) throw new Error("SEM_CHAVE");

  const r = await fetch(URL_IA, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${chave}`,
      "Content-Type": "application/json",
      "x-opencode-session": "caldo-propostas",
      "User-Agent": "caldo-propostas/1.0",
    },
    body: JSON.stringify({
      model: MODELO,
      input: [
        { role: "system", content: prompt },
        { role: "user", content: texto },
      ],
      reasoning: { effort: esforco },
      max_output_tokens: maxSaida,
    }),
    signal: AbortSignal.timeout(55_000),
  });

  if (!r.ok) {
    const corpo = await r.text().catch(() => "");
    throw new Error(`API ${r.status}: ${corpo.slice(0, 300)}`);
  }

  const j = (await r.json()) as {
    output?: { type?: string; content?: { type?: string; text?: string }[] }[];
  };
  const partes: string[] = [];
  for (const item of j.output || []) {
    for (const c of item.content || []) {
      if (c.type === "output_text" && c.text) partes.push(c.text);
    }
  }
  if (partes.length === 0) throw new Error("RESPOSTA_VAZIA");
  return partes.join("\n");
}

/* ---------- validação da resposta ---------- */

const limpar = (v: unknown, max: number): string | undefined => {
  if (typeof v !== "string") return undefined;
  const t = v.replace(/\s+/g, " ").trim();
  return t ? t.slice(0, max) : undefined;
};

const listaTexto = (v: unknown, maximo: number, tam: number): string[] | undefined => {
  if (!Array.isArray(v)) return undefined;
  const itens = v.map((x) => limpar(x, tam)).filter((x): x is string => Boolean(x));
  return itens.length ? itens.slice(0, maximo) : undefined;
};

const dataISO = (v: unknown): string | undefined => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  const d = new Date(`${v}T12:00:00`);
  if (Number.isNaN(d.getTime())) return undefined;
  const ano = d.getFullYear();
  if (ano < 2020 || ano > 2100) return undefined;
  return v;
};

function extrairJSON(texto: string): Record<string, unknown> {
  const limpo = texto.replace(/```json/gi, "").replace(/```/g, "").trim();
  const inicio = limpo.indexOf("{");
  const fim = limpo.lastIndexOf("}");
  if (inicio < 0 || fim <= inicio) throw new Error("SEM_JSON");
  const bruto = JSON.parse(limpo.slice(inicio, fim + 1)) as unknown;
  if (!bruto || typeof bruto !== "object" || Array.isArray(bruto)) throw new Error("SEM_JSON");
  return bruto as Record<string, unknown>;
}

function validar(
  bruto: Record<string, unknown>,
  p: Proposta,
  profissionais: Profissional[],
): { mudancas: MudancasIA; resumo: ResumoIA[] } {
  const m: MudancasIA = {};
  const resumo: ResumoIA[] = [];

  const texto = (chave: keyof MudancasIA, campo: keyof Proposta, rotulo: string, max: number) => {
    const v = limpar(bruto[chave], max);
    if (!v || v === p[campo]) return;
    (m as Record<string, unknown>)[chave] = v;
    resumo.push({ campo: rotulo, valor: v });
  };

  texto("tipo", "tipo", "Tipo de trabalho", 80);
  texto("cliente", "cliente", "Cliente", 80);
  texto("projeto", "projeto", "Projeto", 80);
  texto("contato", "contato", "Contato", 80);
  texto("objetivo", "objetivo", "Objetivo", 800);
  texto("boasVindas", "boasVindas", "Boas-vindas", 700);

  const servicos = listaTexto(bruto.servicos, 8, 200);
  if (servicos && JSON.stringify(servicos) !== JSON.stringify(p.servicos)) {
    m.servicos = servicos;
    resumo.push({ campo: "Serviços", valor: `${servicos.length} itens` });
  }

  if (Array.isArray(bruto.linhas)) {
    const linhas: Linha[] = [];
    for (const item of bruto.linhas.slice(0, 8)) {
      if (!item || typeof item !== "object") continue;
      const l = item as Record<string, unknown>;
      const label = limpar(l.label, 80);
      const detalhe = limpar(l.detalhe, 120) || "";
      const valor = Math.max(0, Math.min(100_000_000, Math.round(Number(l.valor) || 0)));
      if (!label) continue;
      linhas.push({ id: `ia:${uid()}`, label, detalhe, valor });
    }
    if (linhas.length) {
      m.linhas = linhas;
      resumo.push({
        campo: "Valores",
        valor: `${linhas.length} ${linhas.length === 1 ? "linha" : "linhas"} · ${brl(totalDasLinhas(linhas))}`,
      });
    }
  }

  const brutoCronograma = bruto.cronograma;
  if (Array.isArray(brutoCronograma)) {
    const normalizar = (s: string) =>
      s
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
    const cronograma = [...p.cronograma];
    let mudou = false;
    for (const item of brutoCronograma) {
      if (!item || typeof item !== "object") continue;
      const i = item as Record<string, unknown>;
      const label = limpar(i.label, 40);
      const data = dataISO(i.data);
      if (!label || !data) continue;
      const indice = cronograma.findIndex((etapa) => normalizar(etapa.label) === normalizar(label));
      if (indice >= 0 && cronograma[indice].data !== data) {
        cronograma[indice] = { ...cronograma[indice], data };
        mudou = true;
      }
    }
    if (mudou) {
      m.cronograma = cronograma;
      resumo.push({ campo: "Cronograma", valor: "datas atualizadas" });
    }
  }

  // equipe do documento: a IA só devolve nomes; a foto e os pronomes
  // vêm do catálogo da produtora (nunca inventados)
  const nomesEquipe = listaTexto(bruto.equipeNomes, 3, 80);
  if (nomesEquipe?.length) {
    const normal = (s: string) =>
      s
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
    const equipe: Pessoa[] = [];
    for (const nome of nomesEquipe) {
      const alvo = normal(nome);
      const achado =
        profissionais.find((prof) => normal(prof.nome) === alvo) ||
        profissionais.find((prof) => normal(prof.nome).startsWith(alvo)) ||
        profissionais.find((prof) => normal(prof.nome).includes(alvo));
      if (!achado || equipe.some((e) => e.nome === achado.nome)) continue;
      equipe.push({
        id: uid(),
        nome: achado.nome,
        pronomes: achado.pronomes,
        funcao: achado.funcao,
        foto: achado.foto,
      });
    }
    if (equipe.length) {
      m.equipe = equipe;
      resumo.push({
        campo: "Equipe",
        valor: `${equipe.length} ${equipe.length === 1 ? "pessoa" : "pessoas"} · ${equipe
          .map((e) => e.nome.split(" ")[0])
          .join(", ")}`,
      });
    }
  }

  return { mudancas: m, resumo };
}

/* ---------- tema visual gerado pela IA ---------- */

export async function gerarTemaComIA(): Promise<ModeloTema | null> {
  if (!process.env.OPENCODE_API_KEY) return null;
  try {
    const resposta = await conversar(
      `Você é diretor de arte da Caldo de Cana Filmes, produtora audiovisual de Recife. Crie um tema visual marcante para uma proposta comercial em A4, mantendo a logo e a legibilidade.
Responda só com JSON, sem markdown:
{"nome":"2 a 3 palavras","base":"padrao|traco|editorial|bloco","cores":{"verde":"#RRGGBB","creme":"#RRGGBB","laranja":"#RRGGBB","amarelo":"#RRGGBB","tinta":"#RRGGBB"},"raio":0,"fotoRedonda":false}
Regras:
- "base" define a estrutura: padrao (blocos cheios), traco (contornos), editorial (linhas finas), bloco (blocos fortes).
- "verde" é a identidade/fundo principal, "creme" é o fundo claro dos textos, "laranja" é o destaque, "amarelo" é apoio.
- Contraste alto: texto escuro sobre creme, creme sobre verde.
- "raio" de 0 a 24 (0 = cantos retos, 24 = bem arredondado).
- "fotoRedonda": true para fotos da equipe em círculo.
- Varie bastante: cores quentes, frias, terrosas, monocromáticas. Não repita sempre o mesmo verde.`,
      "crie um tema agora",
      "high",
      900,
    );
    const bruto = extrairJSON(resposta);
    const bases = ["padrao", "traco", "editorial", "bloco"];
    const base = bases.includes(String(bruto.base)) ? String(bruto.base) : "padrao";
    const c = (bruto.cores || {}) as Record<string, unknown>;
    const cores = {
      verde: hexValido(c.verde) ? c.verde : CORES_PADRAO.verde,
      creme: hexValido(c.creme) ? c.creme : CORES_PADRAO.creme,
      laranja: hexValido(c.laranja) ? c.laranja : CORES_PADRAO.laranja,
      amarelo: hexValido(c.amarelo) ? c.amarelo : CORES_PADRAO.amarelo,
      tinta: hexValido(c.tinta) ? c.tinta : CORES_PADRAO.tinta,
    };
    if (!temaLegivel(cores)) return null;
    return {
      id: uid(),
      nome: limpar(bruto.nome, 40) || "Tema da IA",
      base: (base === "padrao" ? "" : base) as ModeloTema["base"],
      cores,
      raio: Math.max(0, Math.min(24, Math.round(Number(bruto.raio) || 0))),
      fotoRedonda: Boolean(bruto.fotoRedonda),
    };
  } catch (erro) {
    console.error("[ia-tema]", erro instanceof Error ? erro.message : erro);
    return null;
  }
}

/* ---------- entrada ---------- */

export async function gerarComIA(
  p: Proposta,
  studio: Studio,
  profissionais: Profissional[],
  equipamentos: Equipamento[],
  texto: string,
): Promise<ResultadoIA> {
  const pedido = texto.trim().slice(0, LIMITE_TEXTO);
  if (pedido.length < 3) return { ok: false, erro: "Escreva o que você quer na proposta." };
  if (!process.env.OPENCODE_API_KEY) {
    return { ok: false, erro: "A IA ainda não está configurada neste servidor." };
  }
  if (!liberado()) {
    return { ok: false, erro: "Muitas gerações em pouco tempo. Espere alguns minutos." };
  }

  try {
    const resposta = await conversar(montarPrompt(p, studio, profissionais, equipamentos), pedido);
    const bruto = extrairJSON(resposta);
    const { mudancas, resumo } = validar(bruto, p, profissionais);
    return { ok: true, mudancas, resumo };
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : String(erro);
    console.error("[ia]", mensagem);
    if (mensagem === "SEM_CHAVE") return { ok: false, erro: "A IA ainda não está configurada neste servidor." };
    if (mensagem.startsWith("API 401") || mensagem.startsWith("API 403")) {
      return { ok: false, erro: "A IA não autorizou o acesso. Confira a chave no servidor." };
    }
    if (mensagem.startsWith("API 429")) {
      return { ok: false, erro: "Limite de uso da IA atingido. Tente de novo em alguns minutos." };
    }
    if (erro instanceof Error && (erro.name === "TimeoutError" || erro.name === "AbortError")) {
      return { ok: false, erro: "A IA demorou demais para responder. Tente de novo." };
    }
    if (mensagem === "SEM_JSON" || mensagem === "RESPOSTA_VAZIA") {
      return { ok: false, erro: "A IA respondeu fora do formato. Tente de novo com mais detalhes." };
    }
    return { ok: false, erro: "Não foi possível montar a proposta agora. Tente de novo." };
  }
}
