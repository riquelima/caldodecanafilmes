"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Passkey } from "@/lib/types";
import { pontoDate } from "@/lib/dates";
import {
  comecarRegistroPasskeyAction,
  excluirPasskeyAction,
  terminarRegistroPasskeyAction,
} from "@/app/actions/auth";
import { registrarPasskey, suportaPasskey } from "@/lib/passkey-client";
import { Biometria, Trash } from "@/components/Icons";
import { vibrar } from "@/lib/feedback";

export function GerenciarPasskeys({ passkeys }: { passkeys: Passkey[] }) {
  const router = useRouter();
  const [suporta, setSuporta] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    setSuporta(suportaPasskey());
  }, []);

  const cadastrar = async () => {
    if (ocupado) return;
    setOcupado(true);
    setAviso("");
    try {
      const opcoes = await comecarRegistroPasskeyAction();
      const credencial = await registrarPasskey(opcoes);
      const nome = /iPhone|iPad/.test(navigator.userAgent)
        ? "Face ID (iPhone)"
        : "Impressão digital";
      const resultado = await terminarRegistroPasskeyAction(credencial, nome);
      if (!resultado.ok) {
        setAviso(resultado.erro || "Não foi possível cadastrar.");
        return;
      }
      vibrar([20, 40, 20]);
      router.refresh();
    } catch {
      setAviso("Não foi possível cadastrar agora. Tente de novo.");
    } finally {
      setOcupado(false);
    }
  };

  const remover = async (id: string) => {
    setOcupado(true);
    setAviso("");
    try {
      await excluirPasskeyAction(id);
      router.refresh();
    } catch {
      setAviso("Não foi possível remover agora.");
    } finally {
      setOcupado(false);
    }
  };

  if (!suporta) {
    return (
      <p className="notificacoes__estado">
        Este navegador não suporta Face ID/impressão digital.
      </p>
    );
  }

  return (
    <div className="notificacoes">
      {passkeys.length ? (
        <ul className="passkeys">
          {passkeys.map((passkey) => (
            <li key={passkey.id}>
              <span className="passkeys__icone" aria-hidden>
                <Biometria size={17} />
              </span>
              <span className="passkeys__info">
                <strong>{passkey.nome}</strong>
                <small>cadastrado em {pontoDate(passkey.criadoEm.slice(0, 10))}</small>
              </span>
              <button
                type="button"
                className="icone-botao icone-botao--perigo"
                aria-label={`Remover ${passkey.nome}`}
                disabled={ocupado}
                onClick={() => void remover(passkey.id)}
              >
                <Trash size={17} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="notificacoes__estado">
          Nenhum aparelho cadastrado ainda.
        </p>
      )}

      <div className="notificacoes__acoes">
        <button
          type="button"
          className="adicionar"
          onClick={() => void cadastrar()}
          disabled={ocupado}
        >
          <Biometria size={18} />
          {ocupado ? "Aguardando o aparelho…" : "Cadastrar este aparelho"}
        </button>
      </div>

      {aviso ? <p className="notificacoes__aviso">{aviso}</p> : null}
    </div>
  );
}
