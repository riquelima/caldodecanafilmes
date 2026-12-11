"use client";

import { useEffect, useState } from "react";
import { EVENTO_NOVA_VERSAO } from "@/components/RegistrarSW";

/** Aviso de que há uma versão nova pronta para assumir. */
export function Atualizacao() {
  const [mostrar, setMostrar] = useState(false);

  useEffect(() => {
    const aoAvisar = () => setMostrar(true);
    window.addEventListener(EVENTO_NOVA_VERSAO, aoAvisar);
    return () => window.removeEventListener(EVENTO_NOVA_VERSAO, aoAvisar);
  }, []);

  if (!mostrar) return null;

  const recarregar = async () => {
    const registro = await navigator.serviceWorker.getRegistration();
    registro?.waiting?.postMessage({ type: "SKIP_WAITING" });
    // se nada estiver esperando, só recarrega para buscar a versão nova
    window.setTimeout(() => window.location.reload(), 1200);
  };

  return (
    <div className="aviso-versao" role="alert">
      <span>Nova versão do sistema pronta.</span>
      <button type="button" onClick={() => void recarregar()}>
        Recarregar
      </button>
    </div>
  );
}
