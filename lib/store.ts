import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { del, get, put } from "@vercel/blob";
import type {
  DB,
  Equipamento,
  ModeloTema,
  Passkey,
  PasskeyCompleta,
  Profissional,
  Proposta,
  PushInscricao,
  Studio,
} from "./types";
import { criarProposta, proximoNumero, STUDIO_PADRAO } from "./defaults";

/* ============================================================
   Persistência: Postgres do projeto "Intelektus" (Supabase),
   tabelas caldo_* acessadas pela REST API do próprio projeto.
   O acesso é liberado por RLS só quando a requisição traz o
   cabeçalho secreto (CALDO_DB_KEY) — que vive apenas no
   servidor. As fotos da equipe continuam no Vercel Blob.
   Em desenvolvimento sem as variáveis, usa .data/ local.
   ============================================================ */

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), ".data");
const MEDIA_DIR = path.join(DATA_DIR, "media");
const BLOB_DB = "db.json";

const BASE = process.env.SUPABASE_URL || "";
const KEY = process.env.SUPABASE_KEY || "";
const CHAVE = process.env.CALDO_DB_KEY || "";

export const usaBanco = () => Boolean(BASE && KEY && CHAVE);

function cabecalhos(): Record<string, string> {
  return {
    apikey: KEY,
    Authorization: `Bearer ${KEY}`,
    "x-caldo-key": CHAVE,
    "Content-Type": "application/json",
  };
}

async function api(caminho: string, opcoes: RequestInit = {}): Promise<Response> {
  return fetch(`${BASE}/rest/v1/${caminho}`, {
    ...opcoes,
    headers: { ...cabecalhos(), ...(opcoes.headers || {}) },
    cache: "no-store",
  });
}

async function selecionar(caminho: string): Promise<any[]> {
  const r = await api(caminho);
  if (!r.ok) {
    console.error(`[store] ${caminho} -> ${r.status} ${await r.text()}`);
    return [];
  }
  return r.json();
}

/* ---------- migração única: blob -> postgres ---------- */

let migrado = false;

async function migrarDeBlob(): Promise<void> {
  if (migrado || !process.env.BLOB_READ_WRITE_TOKEN || !usaBanco()) return;
  migrado = true;
  try {
    const rs = await api("caldo_propostas?select=slug&limit=1");
    if (rs.ok) {
      const existentes = await rs.json();
      if (Array.isArray(existentes) && existentes.length > 0) return;
    }
    const resultado = await get(BLOB_DB, { access: "private", useCache: false });
    if (!resultado || resultado.statusCode !== 200 || !resultado.stream) return;
    const texto = await new Response(resultado.stream).text();
    const db = JSON.parse(texto) as DB;
    if (!Array.isArray(db.propostas) || db.propostas.length === 0) return;
    for (const p of db.propostas) {
      await inserirProposta(p, p.slug);
    }
    console.log(`[store] ${db.propostas.length} proposta(s) migrada(s) do blob para o postgres`);
  } catch (erro) {
    console.error("[store] migracao blob->postgres falhou (segue com o banco vazio)", erro);
  }
}

/* ---------- leitura ---------- */

function mapear(r: any, linhas: any[], servicos: any[], cronograma: any[], equipe: any[]): Proposta {
  return {
    slug: r.slug,
    numero: r.numero,
    status: r.status,
    criadoEm: r.criado_em,
    atualizadoEm: r.atualizado_em,
    emitidaEm: r.emitida_em || "",
    validadeEm: r.validade_em || "",
    tipo: r.tipo || "",
    cliente: r.cliente || "",
    projeto: r.projeto || "",
    contato: r.contato || "",
    objetivo: r.objetivo || "",
    boasVindas: r.boas_vindas || "",
    servicos: servicos.map((s) => s.texto),
    linhas: linhas.map((l) => ({ id: l.id, label: l.label, detalhe: l.detalhe, valor: Number(l.valor) })),
    sinalPct: r.sinal_pct,
    horaExtra: Number(r.hora_extra),
    parcelas: r.parcelas || "",
    pagamentoQuando: r.pagamento_quando || "",
    pix: r.pix || "",
    cronograma: cronograma.map((c) => ({ id: c.id, label: c.etapa, data: c.data || "" })),
    equipe: equipe.map((e) => ({ id: e.id, nome: e.nome, pronomes: e.pronomes, funcao: e.funcao, foto: e.foto })),
    aprovacao: r.aprovada_em ? { em: r.aprovada_em, por: r.aprovada_por || "" } : null,
    modelo: r.modelo || "",
  };
}

export async function listarPropostas(): Promise<Proposta[]> {
  if (!usaBanco()) return (await lerDB()).propostas;
  await migrarDeBlob();

  const [pais, linhas, servicos, cronograma, equipe] = await Promise.all([
    selecionar("caldo_propostas?select=*"),
    selecionar("caldo_proposta_linhas?select=*&order=ordem.asc"),
    selecionar("caldo_proposta_servicos?select=*&order=ordem.asc"),
    selecionar("caldo_proposta_cronograma?select=*&order=ordem.asc"),
    selecionar("caldo_proposta_equipe?select=*&order=ordem.asc"),
  ]);

  const porId: Record<string, Proposta> = {};
  for (const r of pais) {
    porId[r.id] = mapear(r, [], [], [], []);
  }
  for (const l of linhas) {
    porId[l.proposta_id]?.linhas.push({ id: l.id, label: l.label, detalhe: l.detalhe, valor: Number(l.valor) });
  }
  for (const s of servicos) {
    porId[s.proposta_id]?.servicos.push(s.texto);
  }
  for (const c of cronograma) {
    porId[c.proposta_id]?.cronograma.push({ id: c.id, label: c.etapa, data: c.data || "" });
  }
  for (const e of equipe) {
    porId[e.proposta_id]?.equipe.push({ id: e.id, nome: e.nome, pronomes: e.pronomes, funcao: e.funcao, foto: e.foto });
  }

  return Object.values(porId).sort((a, b) => (a.atualizadoEm < b.atualizadoEm ? 1 : -1));
}

export async function obterProposta(slug: string): Promise<Proposta | null> {
  if (!usaBanco()) return (await lerDB()).propostas.find((p) => p.slug === slug) || null;

  // uma única consulta: proposta + linhas + serviços + cronograma + equipe
  const rs = await selecionar(
    `caldo_propostas?select=*,caldo_proposta_linhas(*),caldo_proposta_servicos(*),caldo_proposta_cronograma(*),caldo_proposta_equipe(*)&slug=eq.${encodeURIComponent(slug)}`,
  );
  if (rs.length === 0) return null;
  const r = rs[0];
  const ordenar = (lista: any[] | undefined) => [...(lista || [])].sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0));
  return mapear(
    r,
    ordenar(r.caldo_proposta_linhas),
    ordenar(r.caldo_proposta_servicos),
    ordenar(r.caldo_proposta_cronograma),
    ordenar(r.caldo_proposta_equipe),
  );
}

export async function obterStudio(): Promise<Studio> {
  if (!usaBanco()) return (await lerDB()).studio;
  const rs = await selecionar("caldo_studio?select=*&id=eq.1");
  if (rs.length === 0) return { ...STUDIO_PADRAO };
  const s = rs[0];
  return {
    nome: s.nome,
    tagline: s.tagline,
    sobre: s.sobre,
    instagram: s.instagram,
    email: s.email,
    telefone: s.telefone,
    rodape: s.rodape,
    pix: s.pix,
    cancelamento: s.cancelamento,
    pagamentoNota: s.pagamento_nota,
    validadeDias: s.validade_dias,
  };
}

/* ---------- escrita ---------- */

async function gravarFilhos(id: string, p: Proposta, limpar = true): Promise<void> {
  if (limpar) {
    await Promise.all(
      ["caldo_proposta_linhas", "caldo_proposta_servicos", "caldo_proposta_cronograma", "caldo_proposta_equipe"].map(
        (tabela) => api(`${tabela}?proposta_id=eq.${id}`, { method: "DELETE" }),
      ),
    );
  }

  const insercoes: Promise<Response>[] = [];
  if (p.linhas.length) {
    insercoes.push(
      api("caldo_proposta_linhas", {
        method: "POST",
        body: JSON.stringify(
          p.linhas.map((l, i) => ({ id: l.id, proposta_id: id, ordem: i, label: l.label, detalhe: l.detalhe, valor: l.valor })),
        ),
      }),
    );
  }
  if (p.servicos.length) {
    insercoes.push(
      api("caldo_proposta_servicos", {
        method: "POST",
        body: JSON.stringify(p.servicos.map((texto, i) => ({ proposta_id: id, ordem: i, texto }))),
      }),
    );
  }
  if (p.cronograma.length) {
    insercoes.push(
      api("caldo_proposta_cronograma", {
        method: "POST",
        body: JSON.stringify(
          p.cronograma.map((e, i) => ({ id: e.id, proposta_id: id, ordem: i, etapa: e.label, data: e.data || null })),
        ),
      }),
    );
  }
  if (p.equipe.length) {
    insercoes.push(
      api("caldo_proposta_equipe", {
        method: "POST",
        body: JSON.stringify(
          p.equipe.map((e, i) => ({ id: e.id, proposta_id: id, ordem: i, nome: e.nome, pronomes: e.pronomes, funcao: e.funcao, foto: e.foto })),
        ),
      }),
    );
  }
  await Promise.all(insercoes);
}

async function inserirProposta(p: Proposta, slug = p.slug): Promise<void> {
  const r = await api("rpc/caldo_criar_proposta", {
    method: "POST",
    body: JSON.stringify({
      p: {
        ...p,
        slug,
        aprovadaPor: p.aprovacao?.por || null,
        aprovadaEm: p.aprovacao?.em || null,
      },
    }),
  });
  if (!r.ok) {
    console.error("[store] inserir", r.status, await r.text());
    throw new Error("Não foi possível criar a proposta.");
  }
}

async function idDe(slug: string): Promise<string | null> {
  const rs = await selecionar(`caldo_propostas?select=id&slug=eq.${encodeURIComponent(slug)}`);
  return rs[0]?.id || null;
}

export async function criarRascunho(): Promise<Proposta> {
  if (!usaBanco()) {
    const db = await lerDB();
    const numero = proximoNumero(db.propostas.map((p) => p.numero));
    const proposta = criarProposta(numero, db.studio);
    db.propostas.push(proposta);
    await gravarDB(db);
    return proposta;
  }
  const [rs, studio] = await Promise.all([
    selecionar("caldo_propostas?select=numero"),
    obterStudio(),
  ]);
  const numero = proximoNumero(rs.map((r) => r.numero));
  const proposta = criarProposta(numero, studio);
  await inserirProposta(proposta, proposta.slug);
  return proposta;
}

export async function salvarProposta(
  slug: string,
  entrada: Proposta,
): Promise<{ atualizadoEm: string } | null> {
  if (!usaBanco()) {
    const db = await lerDB();
    const indice = db.propostas.findIndex((p) => p.slug === slug);
    if (indice === -1) return null;
    const atual = db.propostas[indice];
    const atualizada: Proposta = {
      ...atual,
      ...entrada,
      slug: atual.slug,
      status: atual.status,
      criadoEm: atual.criadoEm,
      aprovacao: atual.aprovacao,
      atualizadoEm: new Date().toISOString(),
    };
    db.propostas[indice] = atualizada;
    await gravarDB(db);
    return { atualizadoEm: atualizada.atualizadoEm };
  }

  const id = await idDe(slug);
  if (!id) return null;

  const agora = new Date().toISOString();
  const r = await api(`caldo_propostas?id=eq.${id}`, {
    method: "PATCH",
    body: JSON.stringify({
      numero: entrada.numero,
      emitida_em: entrada.emitidaEm || null,
      validade_em: entrada.validadeEm || null,
      tipo: entrada.tipo || "",
      cliente: entrada.cliente || "",
      projeto: entrada.projeto || "",
      contato: entrada.contato || "",
      objetivo: entrada.objetivo || "",
      boas_vindas: entrada.boasVindas || "",
      sinal_pct: entrada.sinalPct ?? 20,
      hora_extra: entrada.horaExtra ?? 0,
      parcelas: entrada.parcelas ?? "",
      pagamento_quando: entrada.pagamentoQuando ?? "",
      pix: entrada.pix ?? "",
      modelo: entrada.modelo || "",
      atualizado_em: agora,
    }),
  });
  if (!r.ok) {
    console.error("[store] salvar", r.status, await r.text());
    return null;
  }

  await gravarFilhos(id, entrada);
  return { atualizadoEm: agora };
}

export async function excluirProposta(slug: string): Promise<boolean> {
  if (!usaBanco()) {
    const db = await lerDB();
    const proposta = db.propostas.find((p) => p.slug === slug);
    if (!proposta) return false;
    db.propostas = db.propostas.filter((p) => p.slug !== slug);
    await gravarDB(db);
    await apagarFotos(proposta);
    return true;
  }

  const proposta = await obterProposta(slug);
  if (!proposta) return false;
  const r = await api(`caldo_propostas?slug=eq.${encodeURIComponent(slug)}`, { method: "DELETE" });
  if (!r.ok) return false;
  await apagarFotos(proposta);
  return true;
}

async function apagarFotos(proposta: Proposta) {
  // a mesma foto pode estar no catálogo da equipe ou em outra proposta
  // (ao puxar uma pessoa do catálogo a URL é reaproveitada): só apaga
  // a mídia que ninguém mais usa.
  const emUso = new Set<string>();
  if (usaBanco()) {
    const [catalogo, restantes] = await Promise.all([
      selecionar("caldo_profissionais?select=foto"),
      selecionar("caldo_proposta_equipe?select=foto"),
    ]);
    for (const r of catalogo) if (r.foto) emUso.add(r.foto);
    for (const r of restantes) if (r.foto) emUso.add(r.foto);
  } else {
    const db = await lerDB();
    for (const p of db.profissionais) if (p.foto) emUso.add(p.foto);
    for (const p of db.propostas) for (const e of p.equipe) if (e.foto) emUso.add(e.foto);
  }

  for (const pessoa of proposta.equipe) {
    if (pessoa.foto?.startsWith("/api/media/") && !emUso.has(pessoa.foto)) {
      await removerMidia(pessoa.foto.replace("/api/media/", ""));
    }
  }
}

export async function duplicarProposta(slug: string): Promise<Proposta | null> {
  const original = await obterProposta(slug);
  if (!original) return null;
  if (!usaBanco()) {
    const db = await lerDB();
    const copia: Proposta = {
      ...structuredClone(original),
      slug: randomUUID().replace(/-/g, "").slice(0, 12),
      numero: proximoNumero(db.propostas.map((p) => p.numero)),
      status: "rascunho",
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
      aprovacao: null,
    };
    db.propostas.push(copia);
    await gravarDB(db);
    return copia;
  }

  const rs = await selecionar("caldo_propostas?select=numero");
  const numero = proximoNumero(rs.map((r) => r.numero));
  const copia: Proposta = {
    ...structuredClone(original),
    slug: randomUUID().replace(/-/g, "").slice(0, 12),
    numero,
    status: "rascunho",
    criadoEm: new Date().toISOString(),
    atualizadoEm: new Date().toISOString(),
    aprovacao: null,
  };
  await inserirProposta(copia, copia.slug);
  return copia;
}

export async function marcarStatus(slug: string, status: Proposta["status"]) {
  if (!usaBanco()) {
    const db = await lerDB();
    const proposta = db.propostas.find((p) => p.slug === slug);
    if (!proposta) return null;
    proposta.status = status;
    proposta.atualizadoEm = new Date().toISOString();
    await gravarDB(db);
    return proposta;
  }
  await api(`caldo_propostas?slug=eq.${encodeURIComponent(slug)}`, {
    method: "PATCH",
    body: JSON.stringify({ status, atualizado_em: new Date().toISOString() }),
  });
  return obterProposta(slug);
}

export async function aprovarProposta(slug: string, por: string) {
  if (!usaBanco()) {
    const db = await lerDB();
    const proposta = db.propostas.find((p) => p.slug === slug);
    if (!proposta) return null;
    if (proposta.status !== "aprovada") {
      proposta.status = "aprovada";
      proposta.aprovacao = { em: new Date().toISOString(), por: por.trim() };
      proposta.atualizadoEm = new Date().toISOString();
      await gravarDB(db);
    }
    return proposta;
  }
  const atual = await obterProposta(slug);
  if (!atual) return null;
  if (atual.status !== "aprovada") {
    await api(`caldo_propostas?slug=eq.${encodeURIComponent(slug)}`, {
      method: "PATCH",
      body: JSON.stringify({
        status: "aprovada",
        aprovada_por: por.trim(),
        aprovada_em: new Date().toISOString(),
        atualizado_em: new Date().toISOString(),
      }),
    });
  }
  return obterProposta(slug);
}

export async function salvarStudio(studio: Studio): Promise<Studio> {
  if (!usaBanco()) {
    const db = await lerDB();
    db.studio = { ...db.studio, ...studio };
    await gravarDB(db);
    return db.studio;
  }
  await api("caldo_studio?id=eq.1", {
    method: "PATCH",
    body: JSON.stringify({
      nome: studio.nome,
      tagline: studio.tagline,
      sobre: studio.sobre,
      instagram: studio.instagram,
      email: studio.email,
      telefone: studio.telefone,
      rodape: studio.rodape,
      pix: studio.pix,
      cancelamento: studio.cancelamento,
      pagamento_nota: studio.pagamentoNota,
      validade_dias: studio.validadeDias,
      atualizado_em: new Date().toISOString(),
    }),
  });
  return obterStudio();
}

/* ---------- catálogo: equipe e equipamentos ---------- */

export async function listarProfissionais(): Promise<Profissional[]> {
  if (!usaBanco()) return (await lerDB()).profissionais;
  const rs = await selecionar("caldo_profissionais?select=*&order=ordem.asc");
  return rs.map((r) => ({
    id: r.id,
    nome: r.nome || "",
    pronomes: r.pronomes || "",
    funcao: r.funcao || "",
    diaria: Number(r.diaria) || 0,
    foto: r.foto || null,
  }));
}

export async function salvarProfissional(p: Profissional): Promise<Profissional> {
  const limpo: Profissional = {
    id: String(p.id).slice(0, 40),
    nome: String(p.nome || "").slice(0, 80),
    pronomes: String(p.pronomes || "").slice(0, 30),
    funcao: String(p.funcao || "").slice(0, 80),
    diaria: Math.max(0, Math.round(Number(p.diaria) || 0)),
    foto: p.foto ? String(p.foto).slice(0, 500) : null,
  };

  if (!usaBanco()) {
    const db = await lerDB();
    const i = db.profissionais.findIndex((x) => x.id === limpo.id);
    if (i === -1) db.profissionais.push(limpo);
    else db.profissionais[i] = limpo;
    await gravarDB(db);
    return limpo;
  }

  await api("caldo_profissionais", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify([{ ...limpo, ordem: 0 }]),
  });
  return limpo;
}

export async function excluirProfissional(id: string): Promise<void> {
  if (!usaBanco()) {
    const db = await lerDB();
    db.profissionais = db.profissionais.filter((x) => x.id !== id);
    await gravarDB(db);
    return;
  }
  await api(`caldo_profissionais?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function listarEquipamentos(): Promise<Equipamento[]> {
  if (!usaBanco()) return (await lerDB()).equipamentos;
  const rs = await selecionar("caldo_equipamentos?select=*&order=ordem.asc");
  return rs.map((r) => ({ id: r.id, nome: r.nome || "", valor: Number(r.valor) || 0 }));
}

export async function salvarEquipamento(e: Equipamento): Promise<Equipamento> {
  const limpo: Equipamento = {
    id: String(e.id).slice(0, 40),
    nome: String(e.nome || "").slice(0, 80),
    valor: Math.max(0, Math.round(Number(e.valor) || 0)),
  };

  if (!usaBanco()) {
    const db = await lerDB();
    const i = db.equipamentos.findIndex((x) => x.id === limpo.id);
    if (i === -1) db.equipamentos.push(limpo);
    else db.equipamentos[i] = limpo;
    await gravarDB(db);
    return limpo;
  }

  await api("caldo_equipamentos", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify([{ ...limpo, ordem: 0 }]),
  });
  return limpo;
}

export async function excluirEquipamento(id: string): Promise<void> {
  if (!usaBanco()) {
    const db = await lerDB();
    db.equipamentos = db.equipamentos.filter((x) => x.id !== id);
    await gravarDB(db);
    return;
  }
  await api(`caldo_equipamentos?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
}

/* ---------- modelos de documento (temas) ---------- */

export async function listarModelos(): Promise<ModeloTema[]> {
  if (!usaBanco()) return (await lerDB()).modelos;
  const rs = await selecionar("caldo_modelos?select=*&order=criado_em.desc&limit=24");
  return rs.map((r) => ({ ...(r.definicao as ModeloTema), id: r.id, nome: r.nome || "" }));
}

export async function salvarModelo(modelo: ModeloTema): Promise<ModeloTema> {
  if (!usaBanco()) {
    const db = await lerDB();
    db.modelos = [modelo, ...db.modelos.filter((x) => x.id !== modelo.id)].slice(0, 24);
    await gravarDB(db);
    return modelo;
  }
  await api("caldo_modelos", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify([{ id: modelo.id, nome: modelo.nome, definicao: modelo }]),
  });
  return modelo;
}

/* ---------- push (notificações) ---------- */

export async function listarPushInscricoes(): Promise<PushInscricao[]> {
  if (!usaBanco()) {
    try {
      const texto = await fs.readFile(path.join(DATA_DIR, "push.json"), "utf8");
      return JSON.parse(texto) as PushInscricao[];
    } catch {
      return [];
    }
  }
  const rs = await selecionar("caldo_push_inscricoes?select=*&order=criado_em.asc");
  return rs.map((r) => ({
    endpoint: r.endpoint,
    p256dh: r.p256dh,
    auth: r.auth,
    agente: r.agente || undefined,
  }));
}

export async function salvarPushInscricao(i: PushInscricao): Promise<void> {
  const limpo = {
    endpoint: String(i.endpoint).slice(0, 500),
    p256dh: String(i.p256dh).slice(0, 200),
    auth: String(i.auth).slice(0, 100),
    agente: i.agente ? String(i.agente).slice(0, 200) : null,
  };
  if (!usaBanco()) {
    const lista = (await listarPushInscricoes()).filter((x) => x.endpoint !== limpo.endpoint);
    lista.push({ ...limpo, agente: limpo.agente || undefined });
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(path.join(DATA_DIR, "push.json"), JSON.stringify(lista, null, 2));
    return;
  }
  await api("caldo_push_inscricoes", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify([limpo]),
  });
}

export async function excluirPushInscricao(endpoint: string): Promise<void> {
  if (!usaBanco()) {
    const lista = (await listarPushInscricoes()).filter((x) => x.endpoint !== endpoint);
    await fs.writeFile(path.join(DATA_DIR, "push.json"), JSON.stringify(lista, null, 2)).catch(() => {});
    return;
  }
  await api(`caldo_push_inscricoes?endpoint=eq.${encodeURIComponent(endpoint)}`, { method: "DELETE" });
}

/* ---------- passkeys (Face ID / impressão digital) ---------- */

export async function listarPasskeys(): Promise<Passkey[]> {
  if (!usaBanco()) return (await lerDB()).passkeys;
  const rs = await selecionar("caldo_passkeys?select=id,nome,criado_em&order=criado_em.asc");
  return rs.map((r) => ({
    id: r.id,
    nome: r.nome || "Face ID",
    criadoEm: r.criado_em,
  }));
}

export async function existePasskey(): Promise<boolean> {
  if (!usaBanco()) return (await lerDB()).passkeys.length > 0;
  const rs = await selecionar("caldo_passkeys?select=id&limit=1");
  return rs.length > 0;
}

export async function obterPasskey(id: string): Promise<PasskeyCompleta | null> {
  if (!usaBanco()) {
    const achada = (await lerDB()).passkeys.find((p) => p.id === id);
    return achada || null;
  }
  const rs = await selecionar(
    `caldo_passkeys?select=*&id=eq.${encodeURIComponent(id)}`,
  );
  if (rs.length === 0) return null;
  const r = rs[0];
  return {
    id: r.id,
    publicKey: r.public_key,
    counter: Number(r.counter) || 0,
    transports: r.transports ? String(r.transports).split(",").filter(Boolean) : undefined,
    nome: r.nome || "Face ID",
    criadoEm: r.criado_em,
  };
}

export async function salvarPasskey(p: PasskeyCompleta): Promise<void> {
  if (!usaBanco()) {
    const db = await lerDB();
    db.passkeys = [p, ...db.passkeys.filter((x) => x.id !== p.id)];
    await gravarDB(db);
    return;
  }
  await api("caldo_passkeys", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify([
      {
        id: p.id,
        public_key: p.publicKey,
        counter: p.counter,
        transports: p.transports?.join(",") || null,
        nome: p.nome,
      },
    ]),
  });
}

export async function atualizarContadorPasskey(id: string, counter: number): Promise<void> {
  if (!usaBanco()) {
    const db = await lerDB();
    const achada = db.passkeys.find((p) => p.id === id);
    if (achada) {
      achada.counter = counter;
      await gravarDB(db);
    }
    return;
  }
  await api(`caldo_passkeys?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ counter }),
  });
}

export async function excluirPasskey(id: string): Promise<void> {
  if (!usaBanco()) {
    const db = await lerDB();
    db.passkeys = db.passkeys.filter((p) => p.id !== id);
    await gravarDB(db);
    return;
  }
  await api(`caldo_passkeys?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
}

/* ---------- fallback local (desenvolvimento) ---------- */

function seed(): DB {
  return {
    version: 1,
    propostas: [],
    studio: { ...STUDIO_PADRAO },
    profissionais: [],
    equipamentos: [],
    modelos: [],
    passkeys: [],
  };
}

function normalizar(db: Partial<DB> | null): DB {
  if (!db || !Array.isArray(db.propostas)) return seed();
  return {
    version: 1,
    propostas: db.propostas,
    studio: { ...STUDIO_PADRAO, ...(db.studio || {}) },
    profissionais: Array.isArray(db.profissionais) ? db.profissionais : [],
    equipamentos: Array.isArray(db.equipamentos) ? db.equipamentos : [],
    modelos: Array.isArray(db.modelos) ? db.modelos : [],
    passkeys: Array.isArray(db.passkeys) ? db.passkeys : [],
  };
}

export async function lerDB(): Promise<DB> {
  try {
    const texto = await fs.readFile(path.join(DATA_DIR, "db.json"), "utf8");
    return normalizar(JSON.parse(texto));
  } catch {
    return seed();
  }
}

export async function gravarDB(db: DB): Promise<void> {
  const json = JSON.stringify(db, null, 2);
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = path.join(DATA_DIR, `db.${randomUUID()}.tmp`);
  await fs.writeFile(tmp, json, "utf8");
  await fs.rename(tmp, path.join(DATA_DIR, "db.json"));
}

/* ---------- midia (fotos da equipe) ---------- */

const EXTENSOES: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

export async function salvarMidia(bytes: ArrayBuffer, mime: string): Promise<string> {
  const ext = EXTENSOES[mime];
  if (!ext) throw new Error("Formato de imagem não suportado.");
  const nome = `${randomUUID()}.${ext}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    await put(`media/${nome}`, Buffer.from(bytes), {
      access: "private",
      addRandomSuffix: false,
      contentType: mime,
      cacheControlMaxAge: 60 * 60 * 24 * 365,
    });
  } else {
    await fs.mkdir(MEDIA_DIR, { recursive: true });
    await fs.writeFile(path.join(MEDIA_DIR, nome), Buffer.from(bytes));
  }

  return `/api/media/${nome}`;
}

export async function lerMidia(nome: string) {
  if (!/^[a-z0-9-]+\.(webp|jpg|png)$/i.test(nome)) return null;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const result = await get(`media/${nome}`, { access: "private" });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    return { stream: result.stream, contentType: result.blob.contentType || "image/webp" };
  }

  try {
    const data = await fs.readFile(path.join(MEDIA_DIR, nome));
    const contentType = nome.endsWith(".png") ? "image/png" : nome.endsWith(".jpg") ? "image/jpeg" : "image/webp";
    return { stream: data, contentType };
  } catch {
    return null;
  }
}

export async function removerMidia(nome: string) {
  if (!/^[a-z0-9-]+\.(webp|jpg|png)$/i.test(nome)) return;
  try {
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      await del(`media/${nome}`);
    } else {
      await fs.unlink(path.join(MEDIA_DIR, nome));
    }
  } catch {
    /* arquivo já não existe */
  }
}
