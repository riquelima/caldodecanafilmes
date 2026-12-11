import { cookies, headers } from "next/headers";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import {
  atualizarContadorPasskey,
  listarPasskeys,
  obterPasskey,
  salvarPasskey,
} from "./store";

/* ============================================================
   Face ID / impressão digital (WebAuthn / passkeys)
   Um cadastro por aparelho; o login dispensa a senha.
   ============================================================ */

const COOKIE_DESAFIO = "caldo_wal";
const RP_NOME = "Caldo de Cana Filmes";
const USUARIO = Buffer.from("caldo-produtora");

async function contexto() {
  const h = await headers();
  const hostBruto =
    process.env.WEBAUTHN_RP_ID ||
    h.get("x-forwarded-host") ||
    h.get("host") ||
    "localhost";
  const rpID = hostBruto.split(":")[0];
  const proto =
    h.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    (rpID === "localhost" ? "http" : "https");
  const origem = `${proto}://${hostBruto}`;
  return { rpID, origem };
}

async function guardarDesafio(desafio: string) {
  const jar = await cookies();
  jar.set(COOKIE_DESAFIO, desafio, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 300,
  });
}

async function lerDesafio(): Promise<string | null> {
  const jar = await cookies();
  const valor = jar.get(COOKIE_DESAFIO)?.value || null;
  jar.delete(COOKIE_DESAFIO);
  return valor;
}

/* ---------- cadastro ---------- */

export async function opcoesDeRegistro() {
  const { rpID } = await contexto();
  const existentes = await listarPasskeys();
  const opcoes = await generateRegistrationOptions({
    rpName: RP_NOME,
    rpID,
    userID: USUARIO,
    userName: "produtora",
    attestationType: "none",
    authenticatorSelection: {
      residentKey: "preferred",
      userVerification: "preferred",
    },
    excludeCredentials: existentes.map((p) => ({
      id: p.id,
      type: "public-key" as const,
    })),
  });
  await guardarDesafio(opcoes.challenge);
  return opcoes;
}

export type ResultadoRegistro =
  | { ok: true }
  | { ok: false; erro: string };

export async function concluirRegistro(
  resposta: RegistrationResponseJSON,
  nome: string,
): Promise<ResultadoRegistro> {
  const esperado = await lerDesafio();
  if (!esperado) return { ok: false, erro: "A solicitação expirou. Tente de novo." };
  const { rpID, origem } = await contexto();

  let verificado;
  try {
    verificado = await verifyRegistrationResponse({
      response: resposta,
      expectedChallenge: esperado,
      expectedOrigin: origem,
      expectedRPID: rpID,
    });
  } catch {
    return { ok: false, erro: "Não foi possível confirmar o cadastro neste aparelho." };
  }
  if (!verificado.verified || !verificado.registrationInfo) {
    return { ok: false, erro: "Não foi possível confirmar o cadastro neste aparelho." };
  }

  const cred = verificado.registrationInfo.credential;
  const transports =
    (resposta.response as { transports?: string[] }).transports ||
    cred.transports;
  await salvarPasskey({
    id: cred.id,
    publicKey: Buffer.from(cred.publicKey).toString("base64url"),
    counter: cred.counter,
    transports,
    nome: nome.slice(0, 60) || "Face ID",
    criadoEm: new Date().toISOString(),
  });
  return { ok: true };
}

/* ---------- login ---------- */

export async function opcoesDeLogin() {
  const { rpID } = await contexto();
  const opcoes = await generateAuthenticationOptions({
    rpID,
    userVerification: "preferred",
  });
  await guardarDesafio(opcoes.challenge);
  return opcoes;
}

export type ResultadoLogin =
  | { ok: true }
  | { ok: false; erro: string };

export async function concluirLogin(
  resposta: AuthenticationResponseJSON,
): Promise<ResultadoLogin> {
  const esperado = await lerDesafio();
  if (!esperado) return { ok: false, erro: "A solicitação expirou. Tente de novo." };
  const { rpID, origem } = await contexto();

  const credencialId =
    resposta.id ||
    (resposta.rawId
      ? Buffer.from(resposta.rawId, "base64url").toString("base64url")
      : "");
  if (!credencialId) return { ok: false, erro: "Credencial inválida." };

  const guardada = await obterPasskey(credencialId);
  if (!guardada) return { ok: false, erro: "Este aparelho não está cadastrado." };

  let verificado;
  try {
    verificado = await verifyAuthenticationResponse({
      response: resposta,
      credential: {
        id: guardada.id,
        publicKey: new Uint8Array(Buffer.from(guardada.publicKey, "base64url")),
        counter: guardada.counter,
        transports: guardada.transports,
      },
      expectedChallenge: esperado,
      expectedOrigin: origem,
      expectedRPID: rpID,
      requireUserVerification: false,
    });
  } catch {
    return { ok: false, erro: "Não foi possível confirmar o Face ID neste aparelho." };
  }
  if (!verificado.verified) {
    return { ok: false, erro: "Não foi possível confirmar o Face ID neste aparelho." };
  }

  await atualizarContadorPasskey(guardada.id, verificado.authenticationInfo.newCounter);
  return { ok: true };
}
