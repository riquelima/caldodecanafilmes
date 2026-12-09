import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

const COOKIE = "caldo_sessao";
const DURACAO = 60 * 60 * 24 * 45;

const segredo = () => process.env.AUTH_SECRET || "caldo-dev-apenas-local";

const resumo = (valor: string) => createHash("sha256").update(valor).digest();

export const senhaConfigurada = () => Boolean(process.env.APP_PASSWORD);

export function conferirSenha(entrada: string) {
  const esperada = process.env.APP_PASSWORD;
  if (!esperada) return false;
  return timingSafeEqual(resumo(entrada), resumo(esperada));
}

const assinar = (payload: string) =>
  createHmac("sha256", segredo()).update(payload).digest("base64url");

export async function abrirSessao() {
  const exp = Date.now() + DURACAO * 1000;
  const payload = Buffer.from(JSON.stringify({ exp })).toString("base64url");
  const jar = await cookies();
  jar.set(COOKIE, `${payload}.${assinar(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DURACAO,
  });
}

export async function fecharSessao() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function estaAutenticado() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return false;

  const [payload, assinatura] = token.split(".");
  if (!payload || !assinatura) return false;

  const esperada = assinar(payload);
  if (assinatura.length !== esperada.length) return false;
  if (!timingSafeEqual(Buffer.from(assinatura), Buffer.from(esperada))) return false;

  try {
    const { exp } = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      exp: number;
    };
    return typeof exp === "number" && exp > Date.now();
  } catch {
    return false;
  }
}

export async function exigirSessao() {
  if (!(await estaAutenticado())) redirect("/login");
}

export async function ipDoPedido() {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "local"
  );
}

type Registro = { falhas: number; liberaEm: number };
const tentativas = new Map<string, Registro>();

export function bloqueadoPorTentativas(ip: string) {
  const registro = tentativas.get(ip);
  if (!registro) return false;
  if (registro.liberaEm && registro.liberaEm > Date.now()) return true;
  if (registro.liberaEm && registro.liberaEm <= Date.now()) tentativas.delete(ip);
  return false;
}

export function registrarFalha(ip: string) {
  const registro = tentativas.get(ip) || { falhas: 0, liberaEm: 0 };
  registro.falhas += 1;
  if (registro.falhas >= 6) {
    registro.liberaEm = Date.now() + 10 * 60 * 1000;
    registro.falhas = 0;
  }
  tentativas.set(ip, registro);
}

export function limparTentativas(ip: string) {
  tentativas.delete(ip);
}
