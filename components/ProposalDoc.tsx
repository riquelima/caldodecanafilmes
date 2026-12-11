import type { Proposta, Studio } from "@/lib/types";
import { brl, totalDasLinhas, valorDoSinal } from "@/lib/money";
import { pontoDate } from "@/lib/dates";
import { textoPagamento } from "@/lib/defaults";
import { classesDoModelo, estiloDoModelo } from "@/lib/modelos";

const TEXTO_ALTERACOES = [
  "1 rodada de ajustes inclusa: todos os ajustes enviados juntos, numa única mensagem. Cada rodada extra: R$ 100.",
  "Dica: assista com calma e mande tudo de uma vez. Assim o vídeo fica do jeito que você quer, sem vai e volta.",
];

export function ProposalDoc({ p, studio }: { p: Proposta; studio: Studio }) {
  const total = totalDasLinhas(p.linhas);
  const sinal = valorDoSinal(p.linhas, p.sinalPct);
  const ig = studio.instagram.replace(/^@/, "").trim();
  const equipe = p.equipe.filter((pessoa) => pessoa.nome || pessoa.foto).slice(0, 3);
  const pix = p.pix || studio.pix;
  const linhas = p.linhas.filter((linha) => linha.label.trim() || linha.valor > 0);

  return (
    <article className={["doc", ...classesDoModelo(p.modelo || "")].join(" ")} style={estiloDoModelo(p.modelo || "")} aria-label={`Proposta ${p.numero} da Caldo de Cana Filmes`}>
      <header className="doc-topo">
        <div className="doc-id">
          <p className="doc-id__titulo">
            Proposta nº {p.numero || "000"}
          </p>
          <div className="doc-id__meta">
            <p>
              <span>Aos cuidados de:</span> {p.contato || p.cliente || "—"}
            </p>
            <p>
              <span>Emitida em:</span> {pontoDate(p.emitidaEm)}
            </p>
          </div>
        </div>

        <div className="doc-marca">
          <div className="doc-marca__linha">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/marca-caldo.png" alt="" className="doc-marca__copo" />
            <span className="doc-marca__divisor" aria-hidden />
            <span className="doc-marca__nome">Caldo de Cana Filmes</span>
          </div>
          <p className="doc-marca__tagline">{studio.tagline}</p>
        </div>
      </header>

      <section className="doc-hero">
        <div className="doc-hero__esq">
          <p className="doc-tipo">{p.tipo || "Trabalho audiovisual"}</p>
          <h1 className="doc-cliente">{p.cliente || "Nome do cliente"}</h1>
          {p.projeto ? <p className="doc-projeto">{p.projeto}</p> : null}
        </div>
        <span className="doc-hero__regua" aria-hidden />
        <div className="doc-hero__dir">
          <p>
            <strong>Objetivo:</strong>{" "}
            {p.objetivo ||
              "Descreva aqui o que será feito e o que o cliente recebe no final."}
          </p>
          {p.boasVindas ? <p>{p.boasVindas}</p> : null}
        </div>
      </section>

      <div className="doc-colunas">
        <div className="doc-coluna">
          <section className="doc-card doc-card--sobre">
            <h2 className="doc-pill">Sobre a Caldo</h2>
            <p className="doc-sobre">{studio.sobre}</p>
            {ig ? (
              <p className="doc-instagram">
                Veja nossos trabalhos: <strong>@{ig}</strong>
              </p>
            ) : null}

            {equipe.length > 0 ? (
              <>
                <p className="doc-equipe-intro">
                  Conheça quem vai registrar tudo nesse trampo*:
                </p>
                <div className="doc-equipe">
                  {equipe.map((pessoa) => (
                    <div className="doc-pessoa" key={pessoa.id}>
                      <div className="doc-pessoa__foto">
                        {pessoa.foto ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={pessoa.foto}
                            alt={pessoa.nome ? `Foto de ${pessoa.nome}` : ""}
                          />
                        ) : (
                          <span aria-hidden>{(pessoa.nome || "C").slice(0, 1)}</span>
                        )}
                      </div>
                      <p className="doc-pessoa__nome">
                        {pessoa.nome || "Nome"}
                        {pessoa.pronomes ? ` - ${pessoa.pronomes}` : ""}
                      </p>
                      <p className="doc-pessoa__funcao">{pessoa.funcao || "função"}</p>
                    </div>
                  ))}
                </div>
                <p className="doc-nota">
                  *sujeito à disponibilidade de agenda; caso a equipe seja alterada,
                  avisaremos
                </p>
              </>
            ) : null}
          </section>

          <section className="doc-card doc-card--alteracoes">
            <h2 className="doc-pill">Alterações</h2>
            <div className="doc-texto">
              {TEXTO_ALTERACOES.map((linha, indice) => (
                <p key={indice}>
                  {indice === 0 ? (
                    <>
                      <strong>1 rodada de ajustes inclusa:</strong> {linha.slice(28)}
                    </>
                  ) : (
                    linha
                  )}
                </p>
              ))}
            </div>
          </section>
        </div>

        <div className="doc-coluna">
          <section className="doc-card doc-card--investimento">
            <h2 className="doc-pill">Investimento</h2>
            <p className="doc-total">{brl(total)}</p>

            <ul className="doc-linhas">
              {linhas.map((linha) => (
                <li key={linha.id}>
                  <span>
                    {linha.label}
                    {linha.detalhe ? <em> ({linha.detalhe})</em> : null}
                  </span>
                  <strong>{brl(linha.valor)}</strong>
                </li>
              ))}
            </ul>

            <div className="doc-sinal">
              <span>Sinal para reservar a data ({p.sinalPct}%)</span>
              <strong>{brl(sinal)}</strong>
            </div>

            <p className="doc-horaextra">
              Hora extra: {brl(p.horaExtra)} por hora além da diária
            </p>

            <h3 className="doc-subtitulo">Serviços inclusos</h3>
            <ul className="doc-servicos">
              {p.servicos.filter(Boolean).map((servico, indice) => (
                <li key={indice}>{servico}</li>
              ))}
            </ul>
          </section>

          <section className="doc-card doc-card--pagamento">
            <h2 className="doc-pill doc-pill--claro">Pagamento</h2>
            <p>{textoPagamento(p, studio)}</p>
            <h3 className="doc-subtitulo">Cancelamento</h3>
            <p>{studio.cancelamento}</p>
          </section>
        </div>
      </div>

      <section className="doc-crono">
        <h2 className="doc-pill">Cronograma</h2>
        <ol className="doc-crono__lista">
          {p.cronograma.map((etapa) => (
            <li key={etapa.id}>
              <span className="doc-crono__data">
                {etapa.data ? pontoDate(etapa.data).slice(0, 5) : "__.__"}
              </span>
              <span className="doc-crono__label">{etapa.label || "etapa"}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="doc-caixas">
        <section className="doc-caixa">
          <h3>Pra fechar</h3>
          <p>
            É só responder aprovando a proposta e enviar o sinal pelo Pix:{" "}
            <strong>{pix || "chave Pix a combinar"}</strong>.
          </p>
        </section>
        <section className="doc-caixa">
          <h3>Uso e créditos</h3>
          <p>
            Ao publicar, marque {ig ? <strong>@{ig}</strong> : "a Caldo"}. Podemos usar
            trechos do trabalho no nosso portfólio.
          </p>
        </section>
      </div>

      <p className="doc-validade">
        essa proposta tem validade até <strong>{pontoDate(p.validadeEm)}</strong>
      </p>

      <footer className="doc-rodape">
        <p>{studio.rodape}</p>
        <span className="doc-faixa" aria-hidden>
          <i />
          <i />
          <i />
          <i />
        </span>
      </footer>
    </article>
  );
}
