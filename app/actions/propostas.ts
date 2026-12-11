"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirSessao } from "@/lib/auth";
import {
  aprovarProposta,
  criarRascunho,
  duplicarProposta,
  excluirEquipamento,
  excluirProfissional,
  excluirProposta,
  listarEquipamentos,
  listarProfissionais,
  marcarStatus,
  obterProposta,
  obterStudio,
  salvarEquipamento,
  salvarMidia,
  salvarProfissional,
  salvarProposta,
  salvarPushInscricao,
  salvarStudio,
} from "@/lib/store";
import { gerarComIA, sortearModeloComIA } from "@/lib/ia";
import { enviarPush } from "@/lib/push";
import type { Equipamento, Profissional, Proposta, PushInscricao, Studio } from "@/lib/types";

export async function criarPropostaAction() {
  await exigirSessao();
  const proposta = await criarRascunho();
  redirect(`/propostas/${proposta.slug}`);
}

export async function salvarPropostaAction(entrada: Proposta) {
  await exigirSessao();
  const proposta = await salvarProposta(entrada.slug, entrada);
  if (!proposta) return { ok: false as const, erro: "Proposta não encontrada." };
  revalidatePath("/");
  revalidatePath(`/propostas/${entrada.slug}`);
  revalidatePath(`/p/${entrada.slug}`);
  return { ok: true as const, atualizadoEm: proposta.atualizadoEm };
}

export async function excluirPropostaAction(slug: string) {
  await exigirSessao();
  const removida = await excluirProposta(slug);
  revalidatePath("/");
  return { ok: removida };
}

export async function duplicarPropostaAction(slug: string) {
  await exigirSessao();
  const copia = await duplicarProposta(slug);
  if (!copia) return { ok: false as const };
  revalidatePath("/");
  return { ok: true as const, slug: copia.slug };
}

export async function marcarEnviadaAction(slug: string) {
  await exigirSessao();
  const proposta = await marcarStatus(slug, "enviada");
  if (!proposta) return { ok: false as const };
  revalidatePath("/");
  revalidatePath(`/propostas/${slug}`);
  revalidatePath(`/p/${slug}`);
  return { ok: true as const };
}

export async function aprovarAction(slug: string, nome: string) {
  if (!slug || nome.length > 120) return { ok: false as const };
  const proposta = await aprovarProposta(slug, nome);
  if (!proposta) return { ok: false as const };
  revalidatePath(`/p/${slug}`);
  revalidatePath("/");

  const aprovacao = proposta.aprovacao;
  const agora = aprovacao && Date.now() - Date.parse(aprovacao.em) < 60_000;
  if (agora) {
    await enviarPush(
      `Proposta nº ${proposta.numero} aprovada`,
      `${nome.trim() || "O cliente"} aprovou${proposta.cliente ? ` o trabalho da ${proposta.cliente}` : " a proposta"}.`,
      `/propostas/${proposta.slug}/proposta`,
    ).catch(() => {});
  }

  return {
    ok: true as const,
    aprovacao: proposta.aprovacao,
    status: proposta.status,
  };
}

export async function salvarPushAction(inscricao: PushInscricao) {
  await exigirSessao();
  if (!inscricao?.endpoint || !inscricao.p256dh || !inscricao.auth) {
    return { ok: false as const, erro: "Inscrição de notificação inválida." };
  }
  await salvarPushInscricao(inscricao);
  return { ok: true as const };
}

export async function testarPushAction() {
  await exigirSessao();
  const resultado = await enviarPush(
    "Caldo de Cana Filmes",
    "Notificação de teste: se você está vendo isso, o push está funcionando.",
    "/",
  );
  return resultado;
}

export async function sortearModeloAction() {
  await exigirSessao();
  const daIA = await sortearModeloComIA();
  if (daIA !== null) return { ok: true as const, modelo: daIA, origem: "ia" as const };

  // reserva: sorteio local se a IA não estiver disponível
  const bases = ["", "traco", "editorial", "bloco"];
  const acentos = ["", "acento-laranja", "acento-amarelo"];
  const base = bases[Math.floor(Math.random() * bases.length)];
  const acento = acentos[Math.floor(Math.random() * acentos.length)];
  return {
    ok: true as const,
    modelo: [base, acento].filter(Boolean).join(" "),
    origem: "local" as const,
  };
}

export async function salvarStudioAction(studio: Studio) {
  await exigirSessao();
  const salvo = await salvarStudio(studio);
  revalidatePath("/");
  revalidatePath("/ajustes");
  return { ok: true as const, studio: salvo };
}

export async function gerarComIAAction(slug: string, texto: string) {
  await exigirSessao();
  if (!slug) return { ok: false as const, erro: "Proposta não encontrada." };
  const [proposta, studio, profissionais, equipamentos] = await Promise.all([
    obterProposta(slug),
    obterStudio(),
    listarProfissionais(),
    listarEquipamentos(),
  ]);
  if (!proposta) return { ok: false as const, erro: "Proposta não encontrada." };
  return gerarComIA(proposta, studio, profissionais, equipamentos, texto);
}

export async function salvarProfissionalAction(pessoa: Profissional) {
  await exigirSessao();
  if (!pessoa?.id) return { ok: false as const };
  const salvo = await salvarProfissional(pessoa);
  revalidatePath("/equipe");
  return { ok: true as const, pessoa: salvo };
}

export async function excluirProfissionalAction(id: string) {
  await exigirSessao();
  if (!id) return { ok: false as const };
  await excluirProfissional(id);
  revalidatePath("/equipe");
  return { ok: true as const };
}

export async function salvarEquipamentoAction(item: Equipamento) {
  await exigirSessao();
  if (!item?.id) return { ok: false as const };
  const salvo = await salvarEquipamento(item);
  revalidatePath("/equipe");
  return { ok: true as const, equipamento: salvo };
}

export async function excluirEquipamentoAction(id: string) {
  await exigirSessao();
  if (!id) return { ok: false as const };
  await excluirEquipamento(id);
  revalidatePath("/equipe");
  return { ok: true as const };
}

export async function enviarFotoAction(formData: FormData) {
  await exigirSessao();
  const arquivo = formData.get("foto");
  if (!(arquivo instanceof File)) {
    return { ok: false as const, erro: "Selecione uma imagem." };
  }
  if (!["image/webp", "image/jpeg", "image/png"].includes(arquivo.type)) {
    return { ok: false as const, erro: "Use uma imagem JPG, PNG ou WebP." };
  }
  if (arquivo.size > 3_500_000) {
    return { ok: false as const, erro: "Imagem grande demais. Tente outra foto." };
  }

  try {
    const url = await salvarMidia(await arquivo.arrayBuffer(), arquivo.type);
    return { ok: true as const, url };
  } catch (error) {
    console.error("[upload]", error);
    return { ok: false as const, erro: "Não foi possível salvar a foto." };
  }
}
