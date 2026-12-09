import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { del, get, put } from "@vercel/blob";
import type { DB, Proposta, Studio } from "./types";
import { criarProposta, proximoNumero, STUDIO_PADRAO } from "./defaults";

const DB_PATH = "db.json";
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), ".data");
const MEDIA_DIR = path.join(DATA_DIR, "media");

function usaBlob() {
  if (process.env.BLOB_READ_WRITE_TOKEN) return true;
  return Boolean(process.env.BLOB_STORE_ID && process.env.VERCEL_OIDC_TOKEN);
}

function seed(): DB {
  return { version: 1, propostas: [], studio: { ...STUDIO_PADRAO } };
}

function normalizar(db: Partial<DB> | null): DB {
  if (!db || !Array.isArray(db.propostas)) return seed();
  return {
    version: 1,
    propostas: db.propostas,
    studio: { ...STUDIO_PADRAO, ...(db.studio || {}) },
  };
}

export async function lerDB(): Promise<DB> {
  if (usaBlob()) {
    try {
      const result = await get(DB_PATH, { access: "private", useCache: false });
      if (!result || result.statusCode !== 200 || !result.stream) return seed();
      const texto = await new Response(result.stream).text();
      return normalizar(JSON.parse(texto));
    } catch (error) {
      console.error("[store] falha ao ler blob", error);
      return seed();
    }
  }

  try {
    const texto = await fs.readFile(path.join(DATA_DIR, "db.json"), "utf8");
    return normalizar(JSON.parse(texto));
  } catch {
    return seed();
  }
}

export async function gravarDB(db: DB): Promise<void> {
  const json = JSON.stringify(db, null, 2);
  if (usaBlob()) {
    await put(DB_PATH, json, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 60,
    });
    return;
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = path.join(DATA_DIR, `db.${randomUUID()}.tmp`);
  await fs.writeFile(tmp, json, "utf8");
  await fs.rename(tmp, path.join(DATA_DIR, "db.json"));
}

export const listarPropostas = async () => {
  const db = await lerDB();
  return [...db.propostas].sort((a, b) => (a.atualizadoEm < b.atualizadoEm ? 1 : -1));
};

export const obterProposta = async (slug: string) => {
  const db = await lerDB();
  return db.propostas.find((p) => p.slug === slug) || null;
};

export const obterStudio = async () => (await lerDB()).studio;

export async function criarRascunho(): Promise<Proposta> {
  const db = await lerDB();
  const numero = proximoNumero(db.propostas.map((p) => p.numero));
  const proposta = criarProposta(numero, db.studio);
  db.propostas.push(proposta);
  await gravarDB(db);
  return proposta;
}

const CAMPOS_EDITAVEIS: (keyof Proposta)[] = [
  "numero",
  "emitidaEm",
  "validadeEm",
  "tipo",
  "cliente",
  "projeto",
  "contato",
  "objetivo",
  "boasVindas",
  "servicos",
  "linhas",
  "sinalPct",
  "horaExtra",
  "parcelas",
  "pagamentoQuando",
  "pix",
  "cronograma",
  "equipe",
];

export async function salvarProposta(slug: string, entrada: Proposta): Promise<Proposta | null> {
  const db = await lerDB();
  const indice = db.propostas.findIndex((p) => p.slug === slug);
  if (indice === -1) return null;

  const atual = db.propostas[indice];
  const atualizada: Proposta = { ...atual };

  for (const campo of CAMPOS_EDITAVEIS) {
    const valor = entrada[campo];
    if (valor !== undefined) {
      // @ts-expect-error união de tipos homogênea por campo editável
      atualizada[campo] = valor;
    }
  }

  atualizada.slug = atual.slug;
  atualizada.status = atual.status;
  atualizada.criadoEm = atual.criadoEm;
  atualizada.aprovacao = atual.aprovacao;
  atualizada.atualizadoEm = new Date().toISOString();

  db.propostas[indice] = atualizada;
  await gravarDB(db);
  return atualizada;
}

export async function excluirProposta(slug: string): Promise<boolean> {
  const db = await lerDB();
  const proposta = db.propostas.find((p) => p.slug === slug);
  if (!proposta) return false;

  db.propostas = db.propostas.filter((p) => p.slug !== slug);
  await gravarDB(db);

  for (const pessoa of proposta.equipe) {
    if (pessoa.foto?.startsWith("/api/media/")) {
      await removerMidia(pessoa.foto.replace("/api/media/", ""));
    }
  }
  return true;
}

export async function duplicarProposta(slug: string): Promise<Proposta | null> {
  const db = await lerDB();
  const original = db.propostas.find((p) => p.slug === slug);
  if (!original) return null;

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

export async function marcarStatus(slug: string, status: Proposta["status"]) {
  const db = await lerDB();
  const proposta = db.propostas.find((p) => p.slug === slug);
  if (!proposta) return null;
  proposta.status = status;
  proposta.atualizadoEm = new Date().toISOString();
  await gravarDB(db);
  return proposta;
}

export async function aprovarProposta(slug: string, por: string) {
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

export async function salvarStudio(studio: Studio): Promise<Studio> {
  const db = await lerDB();
  db.studio = { ...db.studio, ...studio };
  await gravarDB(db);
  return db.studio;
}

const EXTENSOES: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

export async function salvarMidia(bytes: ArrayBuffer, mime: string): Promise<string> {
  const ext = EXTENSOES[mime];
  if (!ext) throw new Error("Formato de imagem não suportado.");
  const nome = `${randomUUID()}.${ext}`;

  if (usaBlob()) {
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

  if (usaBlob()) {
    const result = await get(`media/${nome}`, { access: "private" });
    if (!result || result.statusCode !== 200 || !result.stream) return null;
    return {
      stream: result.stream,
      contentType: result.blob.contentType || "image/webp",
    };
  }

  try {
    const data = await fs.readFile(path.join(MEDIA_DIR, nome));
    const contentType = nome.endsWith(".png")
      ? "image/png"
      : nome.endsWith(".jpg")
        ? "image/jpeg"
        : "image/webp";
    return { stream: data, contentType };
  } catch {
    return null;
  }
}

export async function removerMidia(nome: string) {
  if (!/^[a-z0-9-]+\.(webp|jpg|png)$/i.test(nome)) return;
  try {
    if (usaBlob()) {
      await del(`media/${nome}`);
    } else {
      await fs.unlink(path.join(MEDIA_DIR, nome));
    }
  } catch {
    /* arquivo já não existe */
  }
}
