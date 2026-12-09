"use server";

import { redirect } from "next/navigation";
import {
  abrirSessao,
  bloqueadoPorTentativas,
  conferirSenha,
  fecharSessao,
  ipDoPedido,
  limparTentativas,
  registrarFalha,
  senhaConfigurada,
} from "@/lib/auth";

export type LoginState = { erro?: string } | null;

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
  // a splash roda na chegada ao painel (?bem-vindo=1)
  redirect("/?bem-vindo=1");
}

export async function sair() {
  await fecharSessao();
  redirect("/login");
}
