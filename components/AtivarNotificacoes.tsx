"use client";

import { useEffect, useState } from "react";
import { salvarPushAction, testarPushAction } from "@/app/actions/propostas";
import { Check, Relogio } from "@/components/Icons";
import { vibrar } from "@/lib/feedback";

type Estado = "verificando" | "indisponivel" | "instalar" | "inativo" | "ativo" | "ocupado" | "erro";

function base64ParaBytes(base64: string): Uint8Array {
  const preenchido = (base64 + "=".repeat((4 - (base64.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const bruto = atob(preenchido);
  const bytes = new Uint8Array(bruto.length);
  for (let i = 0; i < bruto.length; i += 1) bytes[i] = bruto.charCodeAt(i);
  return bytes;
}

function daInscricao(inscricao: PushSubscription) {
  const json = inscricao.toJSON();
  return {
    endpoint: inscricao.endpoint,
    p256dh: json.keys?.p256dh || "",
    auth: json.keys?.auth || "",
    agente: navigator.userAgent.slice(0, 180),
  };
}

const ehIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

const ehStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (window.navigator as { standalone?: boolean }).standalone === true;

export function AtivarNotificacoes({ chavePublica }: { chavePublica: string }) {
  const [estado, setEstado] = useState<Estado>("verificando");
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    let vivo = true;
    (async () => {
      if (
        !chavePublica ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !("Notification" in window)
      ) {
        setEstado("indisponivel");
        return;
      }
      // no iPhone o push só existe com o app instalado (iOS 16.4+)
      if (ehIOS() && !ehStandalone()) {
        setEstado("instalar");
        return;
      }
      const registro = await navigator.serviceWorker.ready;
      const inscricao = await registro.pushManager.getSubscription();
      if (!vivo) return;
      setEstado(inscricao && Notification.permission === "granted" ? "ativo" : "inativo");
    })().catch(() => setEstado("inativo"));
    return () => {
      vivo = false;
    };
  }, [chavePublica]);

  const ativar = async () => {
    setEstado("ocupado");
    setAviso("");
    try {
      const permissao = await Notification.requestPermission();
      if (permissao !== "granted") {
        setEstado("inativo");
        setAviso("Permissão negada. Libere as notificações nas configurações do aparelho.");
        return;
      }
      const registro = await navigator.serviceWorker.ready;
      const inscricao =
        (await registro.pushManager.getSubscription()) ||
        (await registro.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: base64ParaBytes(chavePublica) as BufferSource,
        }));
      const resposta = await salvarPushAction(daInscricao(inscricao));
      if (!resposta.ok) throw new Error(resposta.erro);
      vibrar([20, 40, 20]);
      setEstado("ativo");
    } catch {
      setEstado("erro");
      setAviso("Não foi possível ativar agora. Tente de novo.");
    }
  };

  const testar = async () => {
    setAviso("");
    try {
      const r = await testarPushAction();
      if (!r.ok) setAviso(r.erro || "Não foi possível enviar o teste.");
      else if (r.enviados === 0) setAviso("Nenhum aparelho inscrito recebeu o teste.");
      else setAviso(`Teste enviado para ${r.enviados} aparelho(s).`);
    } catch {
      setAviso("Não foi possível enviar o teste agora.");
    }
  };

  if (estado === "verificando") {
    return <p className="notificacoes__estado">Verificando este aparelho…</p>;
  }

  if (estado === "indisponivel") {
    return (
      <p className="notificacoes__estado">
        Este navegador não suporta notificações no sistema.
      </p>
    );
  }

  if (estado === "instalar") {
    return (
      <p className="notificacoes__estado">
        No iPhone, instale o app na tela de início pelo <strong>Safari</strong> para receber
        notificações (iOS 16.4 ou mais novo).
      </p>
    );
  }

  return (
    <div className="notificacoes">
      <p className="notificacoes__estado">
        {estado === "ativo" ? (
          <>
            <Check size={15} /> Notificações ativas neste aparelho
          </>
        ) : (
          <>
            <Relogio size={15} /> Notificações desligadas neste aparelho
          </>
        )}
      </p>

      <div className="notificacoes__acoes">
        {estado === "ativo" ? (
          <button type="button" className="adicionar" onClick={() => void testar()}>
            Enviar notificação de teste
          </button>
        ) : (
          <button
            type="button"
            className="adicionar"
            onClick={() => void ativar()}
            disabled={estado === "ocupado"}
          >
            {estado === "ocupado" ? "Ativando…" : "Ativar notificações"}
          </button>
        )}
      </div>

      {aviso ? <p className="notificacoes__aviso">{aviso}</p> : null}
    </div>
  );
}
