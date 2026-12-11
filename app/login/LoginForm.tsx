"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Biometria, Lock } from "@/components/Icons";
import { MarcaAnimada } from "@/components/MarcaAnimada";
import { DicaApp } from "@/components/DicaApp";
import {
  comecarLoginPasskeyAction,
  entrar,
  terminarLoginPasskeyAction,
  type LoginState,
} from "@/app/actions/auth";
import { autenticarPasskey, suportaPasskey } from "@/lib/passkey-client";
import { vibrar } from "@/lib/feedback";

export function LoginForm({ configurado, temPasskey }: { configurado: boolean; temPasskey: boolean }) {
  const router = useRouter();
  const [estado, acao, pendente] = useActionState<LoginState, FormData>(entrar, null);
  const [visivel, setVisivel] = useState(false);
  const [erroFace, setErroFace] = useState("");
  const [entrandoFace, setEntrandoFace] = useState(false);
  const [suportaFace, setSuportaFace] = useState(false);

  useEffect(() => {
    setSuportaFace(temPasskey && configurado && suportaPasskey());
  }, [temPasskey, configurado]);

  useEffect(() => {
    if (estado?.erro) sessionStorage.removeItem("caldo:bem-vindo");
    if (estado?.ok) router.push("/");
  }, [estado, router]);

  const entrarComFace = async () => {
    if (entrandoFace) return;
    setEntrandoFace(true);
    setErroFace("");
    try {
      const opcoes = await comecarLoginPasskeyAction();
      const credencial = await autenticarPasskey(opcoes);
      const resultado = await terminarLoginPasskeyAction(credencial);
      if (resultado?.ok) {
        vibrar([20, 40, 20]);
        router.push("/");
      } else {
        setErroFace(resultado?.erro || "Não foi possível entrar com Face ID. Use a senha.");
      }
    } catch {
      setErroFace("Não foi possível entrar com Face ID. Use a senha.");
    } finally {
      setEntrandoFace(false);
    }
  };

  return (
    <main className="login">
      <section className="login__marca">
        <div className="login__selo">
          <MarcaAnimada tamanho={54} />
          <span>Caldo de Cana Filmes</span>
        </div>

        <div className="login__discurso">
          <p className="login__kicker">Sistema de propostas</p>
          <h1>
            A proposta
            <br />
            da casa,
            <br />
            pronta.
          </h1>
          <span className="login__regua" aria-hidden />
          <p className="login__tagline">
            Preencha uma vez, envie com a cara da Caldo e acompanhe a resposta do cliente.
          </p>
        </div>

        <p className="login__desde">Desde 2019 · Recife, Pernambuco</p>
      </section>

      <section className="login__painel">
        <div className="login__folha">
          <div className="login__folha-topo">
            <span className="rotulo">Acesso da produtora</span>
            <span className="login__cadeado" aria-hidden>
              <Lock size={16} />
            </span>
          </div>

          <h2>Entrar</h2>
          <p className="login__apoio">Uma senha abre as propostas da produtora.</p>

          <form
            action={acao}
            className="login__form"
            onSubmit={() => {
              // marca antes de enviar: o servidor pode redirecionar direto
              // para o painel assim que a sessão é aberta
              try {
                sessionStorage.setItem("caldo:bem-vindo", String(Date.now()));
              } catch {
                /* modo privado */
              }
            }}
          >
            <div className="campo">
              <label htmlFor="senha">Senha</label>
              <div className="campo-senha">
                <input
                  id="senha"
                  name="senha"
                  className="entrada"
                  type={visivel ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Digite sua senha"
                  required
                  autoFocus
                  aria-invalid={Boolean(estado?.erro)}
                  aria-describedby={estado?.erro ? "erro-login" : undefined}
                />
                <button
                  type="button"
                  className="campo-senha__botao"
                  onClick={() => setVisivel((v) => !v)}
                  aria-label={visivel ? "Ocultar senha" : "Mostrar senha"}
                >
                  {visivel ? "ocultar" : "mostrar"}
                </button>
              </div>
            </div>

            {estado?.erro ? (
              <p className="erro" id="erro-login" role="alert">
                {estado.erro}
              </p>
            ) : null}

            {!configurado ? (
              <p className="aviso">
                Defina a variável <code>APP_PASSWORD</code> para liberar o primeiro acesso.
              </p>
            ) : null}

            <button
              type="submit"
              className="botao botao--primario botao--largo"
              disabled={pendente || !configurado || Boolean(estado?.ok)}
            >
              <span>{pendente || estado?.ok ? "Entrando" : "Entrar"}</span>
              <ArrowRight size={20} />
            </button>
          </form>

          {suportaFace ? (
            <div className="login__face">
              <button
                type="button"
                className="botao botao--secundario botao--largo"
                onClick={entrarComFace}
                disabled={entrandoFace || pendente}
              >
                <Biometria size={20} />
                <span>{entrandoFace ? "Aguardando Face ID…" : "Entrar com Face ID"}</span>
              </button>
              {erroFace ? (
                <p className="erro" role="alert">
                  {erroFace}
                </p>
              ) : null}
            </div>
          ) : null}

          <p className="login__pe">
            Caldo de Cana Filmes · uso interno
            <br />
            <a href="mailto:caldodecanafilmes@gmail.com">caldodecanafilmes@gmail.com</a>
          </p>

          <DicaApp />
        </div>
      </section>
    </main>
  );
}
