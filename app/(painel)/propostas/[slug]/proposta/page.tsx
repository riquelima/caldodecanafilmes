import Link from "next/link";
import { notFound } from "next/navigation";
import { obterProposta, obterStudio } from "@/lib/store";
import { brl, totalDasLinhas } from "@/lib/money";
import { pontoDate } from "@/lib/dates";
import { ProposalDoc } from "@/components/ProposalDoc";
import { DocPreview } from "@/components/DocPreview";
import { AcoesProposta } from "@/components/AcoesProposta";
import { ArrowLeft } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function VerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [proposta, studio] = await Promise.all([obterProposta(slug), obterStudio()]);
  if (!proposta) notFound();

  const total = totalDasLinhas(proposta.linhas);

  return (
    <>
      <header className="topo topo--simples">
        <Link href={`/propostas/${proposta.slug}`} className="icone-botao" aria-label="Voltar para o editor">
          <ArrowLeft size={22} />
        </Link>
        <div className="topo__centro">
          <p>Proposta nº {proposta.numero}</p>
          <span>{proposta.cliente || "Sem cliente"}</span>
        </div>
        <Link href={`/propostas/${proposta.slug}`} className="topo__acao">
          Editar
        </Link>
      </header>

      <main className="visualizar">
        <div className="visualizar__meta">
          <span className={`selo selo--${proposta.status}`}>
            {proposta.status === "rascunho"
              ? "Rascunho"
              : proposta.status === "enviada"
                ? "Enviada"
                : "Aprovada"}
          </span>
          <span className="visualizar__validade">válida até {pontoDate(proposta.validadeEm)}</span>
          <strong>{brl(total)}</strong>
        </div>

        <DocPreview>
          <ProposalDoc p={proposta} studio={studio} />
        </DocPreview>

        <p className="visualizar__dica">
          Esta é a página 1 do documento. O PDF sai em A4, com as cores e as fontes da
          Caldo.
        </p>

        <AcoesProposta proposta={proposta} />
      </main>
    </>
  );
}
