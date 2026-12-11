import * as webpush from "web-push";
import type { PushInscricao } from "./types";
import { excluirPushInscricao, listarPushInscricoes } from "./store";

/* ============================================================
   Notificações push (Web Push / VAPID)
   Funciona no Android (Chrome) e no iPhone (Safari, com o app
   instalado na tela de início, iOS 16.4+).
   ============================================================ */

const PUBLICA = process.env.VAPID_PUBLICO || "";
const PRIVADA = process.env.VAPID_PRIVADO || "";
const CONTATO = process.env.VAPID_CONTATO || "mailto:caldodecanafilmes@gmail.com";

export const chavePushPublica = () => PUBLICA;
export const pushConfigurado = () => Boolean(PUBLICA && PRIVADA);

let pronto = false;

function preparar() {
  if (pronto) return;
  webpush.setVapidDetails(CONTATO, PUBLICA, PRIVADA);
  pronto = true;
}

export type ResultadoPush = { ok: boolean; enviados: number; erro?: string };

export async function enviarPush(
  titulo: string,
  corpo: string,
  url = "/",
): Promise<ResultadoPush> {
  if (!pushConfigurado()) return { ok: false, enviados: 0, erro: "Push não configurado." };
  preparar();

  const inscricoes = await listarPushInscricoes();
  if (inscricoes.length === 0) return { ok: true, enviados: 0 };

  const carga = JSON.stringify({ titulo, corpo, url });
  let enviados = 0;

  await Promise.all(
    inscricoes.map(async (i: PushInscricao) => {
      try {
        await webpush.sendNotification(
          { endpoint: i.endpoint, keys: { p256dh: i.p256dh, auth: i.auth } },
          carga,
          { TTL: 60 * 60 * 24 },
        );
        enviados += 1;
      } catch (erro) {
        const status = (erro as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          // inscrição morta (app desinstalado / permissão revogada)
          await excluirPushInscricao(i.endpoint).catch(() => {});
        } else {
          console.error("[push]", status, (erro as Error).message);
        }
      }
    }),
  );

  return { ok: true, enviados };
}
