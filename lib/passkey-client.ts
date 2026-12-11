"use client";

/* ============================================================
   Cliente WebAuthn (Face ID / impressão digital)
   Converte as opções do servidor (base64url) para a API do
   navegador e serializa a credencial de volta.
   ============================================================ */

type RegistroOpcoes = {
  challenge: string;
  rp: { name: string; id?: string };
  user: { id: string; name: string; displayName: string };
  pubKeyCredParams: { type: string; alg: number }[];
  timeout?: number;
  excludeCredentials?: { id: string; type: string; transports?: string[] }[];
  authenticatorSelection?: object;
  attestation?: string;
};

type AutenticacaoOpcoes = {
  challenge: string;
  timeout?: number;
  rpId?: string;
  allowCredentials?: { id: string; type: string; transports?: string[] }[];
  userVerification?: string;
};

function decodificar(base64url: string): Uint8Array {
  const preenchido = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const bruto = atob(preenchido);
  const bytes = new Uint8Array(bruto.length);
  for (let i = 0; i < bruto.length; i += 1) bytes[i] = bruto.charCodeAt(i);
  return bytes;
}

export function codificar(buffer: ArrayBuffer | null): string {
  if (!buffer) return "";
  const bytes = new Uint8Array(buffer);
  let binario = "";
  for (const byte of bytes) binario += String.fromCharCode(byte);
  return btoa(binario).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export const suportaPasskey = () =>
  typeof window !== "undefined" &&
  window.isSecureContext &&
  "PublicKeyCredential" in window &&
  Boolean(navigator.credentials);

export async function registrarPasskey(opcoesJson: RegistroOpcoes) {
  const credencial = (await navigator.credentials.create({
    publicKey: {
      challenge: decodificar(opcoesJson.challenge) as BufferSource,
      rp: opcoesJson.rp,
      user: {
        id: decodificar(opcoesJson.user.id) as BufferSource,
        name: opcoesJson.user.name,
        displayName: opcoesJson.user.displayName,
      },
      pubKeyCredParams: opcoesJson.pubKeyCredParams as PublicKeyCredentialParameters[],
      timeout: opcoesJson.timeout,
      excludeCredentials: (opcoesJson.excludeCredentials || []).map((c) => ({
        id: decodificar(c.id) as BufferSource,
        type: c.type as PublicKeyCredentialType,
        transports: c.transports as AuthenticatorTransport[] | undefined,
      })),
      authenticatorSelection: opcoesJson.authenticatorSelection as AuthenticatorSelectionCriteria,
      attestation: opcoesJson.attestation as AttestationConveyancePreference,
    },
  })) as PublicKeyCredential | null;

  if (!credencial) throw new Error("cancelado");
  const resposta = credencial.response as AuthenticatorAttestationResponse;
  return {
    id: credencial.id,
    rawId: codificar(credencial.rawId),
    type: credencial.type,
    response: {
      attestationObject: codificar(resposta.attestationObject),
      clientDataJSON: codificar(resposta.clientDataJSON),
      transports: resposta.getTransports?.(),
    },
  };
}

export async function autenticarPasskey(opcoesJson: AutenticacaoOpcoes) {
  const credencial = (await navigator.credentials.get({
    publicKey: {
      challenge: decodificar(opcoesJson.challenge) as BufferSource,
      timeout: opcoesJson.timeout,
      rpId: opcoesJson.rpId,
      allowCredentials: (opcoesJson.allowCredentials || []).map((c) => ({
        id: decodificar(c.id) as BufferSource,
        type: c.type as PublicKeyCredentialType,
        transports: c.transports as AuthenticatorTransport[] | undefined,
      })),
      userVerification: opcoesJson.userVerification as UserVerificationRequirement,
    },
  })) as PublicKeyCredential | null;

  if (!credencial) throw new Error("cancelado");
  const resposta = credencial.response as AuthenticatorAssertionResponse;
  const comHandle = credencial as unknown as { userHandle?: ArrayBuffer | null };
  return {
    id: credencial.id,
    rawId: codificar(credencial.rawId),
    type: credencial.type,
    response: {
      authenticatorData: codificar(resposta.authenticatorData),
      clientDataJSON: codificar(resposta.clientDataJSON),
      signature: codificar(resposta.signature),
      userHandle: comHandle.userHandle ? codificar(comHandle.userHandle) : null,
    },
  };
}
