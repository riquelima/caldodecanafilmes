"use client";

import { useEffect } from "react";

export const EVENTO_NOVA_VERSAO = "caldo:nova-versao";

export function RegistrarSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const tinhaControlador = Boolean(navigator.serviceWorker.controller);
    let recarregando = false;

    const aoAssumir = () => {
      if (!tinhaControlador || recarregando) return;
      recarregando = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", aoAssumir);

    const registrar = async () => {
      try {
        const registro = await navigator.serviceWorker.register("/sw.js");
        const avisar = () => {
          if (registro.waiting) window.dispatchEvent(new Event(EVENTO_NOVA_VERSAO));
        };
        avisar();
        registro.addEventListener("updatefound", () => {
          const novo = registro.installing;
          if (!novo) return;
          novo.addEventListener("statechange", () => {
            if (novo.state === "installed") avisar();
          });
        });
        // procura versão nova a cada retorno ao aplicativo
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") registro.update().catch(() => {});
        });
      } catch {
        /* sem service worker, o app segue pela rede */
      }
    };

    if (document.readyState === "complete") void registrar();
    else window.addEventListener("load", () => void registrar(), { once: true });

    return () => navigator.serviceWorker.removeEventListener("controllerchange", aoAssumir);
  }, []);

  return null;
}
