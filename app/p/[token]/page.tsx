import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { estaAutenticado } from "@/lib/auth";
import { obterProposta, obterStudio } from "@/lib/store";
import { ProposalDoc } from "@/components/ProposalDoc";
import { DocPreview } from "@/components/DocPreview";
import { Aprovacao } from "@/components/Aprovacao";
import { Tela } from "@/components/Tela";
import { Marca } from "@/components/Marca";
import { Download } from "@/components/Icons";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const proposta = await obterProposta(token);
  if (!proposta) return { title: "Proposta não encontrada" };

  const cliente = proposta.cliente ? ` para ${proposta.cliente}` : "";
  return {
    title: `Proposta ${proposta.numero}${cliente} · Caldo de Cana Filmes`,
    description:
      proposta.objetivo ||
      "Proposta audiovisual da Caldo de Cana Filmes.",
    robots: { index: false, follow: false },
  };
}

export default async function PropostaPublica({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const [proposta, studio, autenticado] = await Promise.all([
    obterProposta(token),
    obterStudio(),
    estaAutenticado(),
  ]);

  if (!proposta) notFound();
  if (proposta.status === "rascunho" && !autenticado) notFound();

  const rascunho = proposta.status === "rascunho";

  return (
    <Tela>
      <div className="publico">
        <header className="publico__topo">
          <Marca tamanho={30} comNome />
          <Link href={`/p/${proposta.slug}/pdf`} className="publico__acao">
            <Download size={16} />
            PDF
          </Link>
        </header>

        <section className="publico__intro">
          <p className="rotulo">
            Proposta nº {proposta.numero}
          </p>
          <h1>{proposta.cliente || "Proposta audiovisual"}</h1>
          <p>
            {[proposta.tipo, proposta.projeto].filter(Boolean).join(" · ") ||
              "Feita pela Caldo de Cana Filmes"}
          </p>
        </section>

        <div className="publico__doc">
          <DocPreview>
            <ProposalDoc p={proposta} studio={studio} />
          </DocPreview>

          <div className="publico__acoes">
            <Link href={`/p/${proposta.slug}/pdf`} className="botao botao--secundario">
              <Download size={18} />
              Abrir em PDF
            </Link>
          </div>
        </div>

        {rascunho ? (
          <section className="aprovacao">
            <p className="rotulo">Rascunho</p>
            <h2>Ainda não enviada</h2>
            <p>
              Esta proposta está em rascunho. Envie pelo sistema para que o cliente possa
              ler e aprovar por este link.
            </p>
          </section>
        ) : (
          <Aprovacao slug={proposta.slug} aprovacao={proposta.aprovacao} />
        )}

        <footer className="publico__pe">
          <p>{studio.nome}</p>
          <p>
            {studio.telefone} · {studio.email}
          </p>
          <p>{studio.tagline}</p>
        </footer>
      </div>
    </Tela>
  );
}
