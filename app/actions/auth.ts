"use server";

import { redirect } from "next/navigation";
import {
  abrirSessao,
  bloqueadoPorTentativas,
  conferirSenha,
  exigirSessao,
  fecharSessao,
  ipDoPedido,
  limparTentativas,
  registrarFalha,
  senhaConfigurada,
} from "@/lib/auth";
import {
  concluirLogin,
  concluirRegistro,
  opcoesDeLogin,
  opcoesDeRegistro,
} from "@/lib/webauthn";
import { excluirPasskey, listarPasskeys } from "@/lib/store";

export type LoginState = { erro?: string; ok?: boolean } | null;

export async function entrar(_estado: LoginState, formData: FormData): Promise<LoginState> {
  const senha = String(formData.get("senha") || "");

  if (!senhaConfigurada()) {
    return { erro: "O acesso ainda não foi configurado neste servidor (APP_PASSWORD)." };
  }

  const ip = await ipDoPedido();
  if (bloqueadoPorTentativas(ip)) {
    return { erro: "Muitas tentativas. Espere 10 minutos e tente de novo." };
  }

  if (!conferirSenha(senha)) {
    registrarFalha(ip);
    return { erro: "Senha incorreta. Confira e tente de novo." };
  }

  limparTentativas(ip);
  await abrirSessao();
  // a navegação para o painel é feita pelo cliente (soft navigation):
  // no iPhone, um redirect de servidor pode tirar o app do modo standalone
  return { ok: true };
}

export async function sair() {
  await fecharSessao();
  redirect("/login");
}

/* ---------- Face ID / impressão digital ---------- */

export async function comecarRegistroPasskeyAction() {
  await exigirSessao();
  return opcoesDeRegistro();
}

export async function terminarRegistroPasskeyAction(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  resposta: any,
  nome: string,
) {
  await exigirSessao();
  const resultado = await concluirRegistro(resposta, nome);
  if (!resultado.ok) return resultado;
  return { ok: true as const };
}

export async function comecarLoginPasskeyAction() {
  return opcoesDeLogin();
}

export async function terminarLoginPasskeyAction(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  resposta: any,
): Promise<LoginState> {
  const ip = await ipDoPedido();
  if (bloqueadoPorTentativas(ip)) {
    return { erro: "Muitas tentativas. Espere 10 minutos e tente de novo." };
  }
  const resultado = await concluirLogin(resposta);
  if (!resultado.ok) {
    registrarFalha(ip);
    return { erro: resultado.erro };
  }
  limparTentativas(ip);
  await abrirSessao();
  return { ok: true };
}

export async function listarPasskeysAction() {
  await exigirSessao();
  return listarPasskeys();
}

export async function excluirPasskeyAction(id: string) {
  await exigirSessao();
  if (!id) return { ok: false as const };
  await excluirPasskey(id);
  return { ok: true as const };
}
