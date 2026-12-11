"use client";

import { useEffect, useState } from "react";

/** Pílula de "sem conexão" no topo, logo abaixo da barra superior. */
export function IndicadorConexao() {
  const [online, setOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  useEffect(() => {
    const aoMudar = () => setOnline(navigator.onLine);
    window.addEventListener("online", aoMudar);
    window.addEventListener("offline", aoMudar);
    return () => {
      window.removeEventListener("online", aoMudar);
      window.removeEventListener("offline", aoMudar);
    };
  }, []);

  if (online) return null;

  return (
    <p className="sem-conexao" role="status">
      Sem conexão — o que você editar fica salvo neste aparelho e sincroniza quando voltar.
    </p>
  );
}
