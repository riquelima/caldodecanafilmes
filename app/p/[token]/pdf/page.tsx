import Link from "next/link";
import { notFound } from "next/navigation";
import { estaAutenticado } from "@/lib/auth";
import { obterProposta, obterStudio } from "@/lib/store";
import { ProposalDoc } from "@/components/ProposalDoc";
import { DocPreview } from "@/components/DocPreview";
import { AutoPrint, Imprimir } from "@/components/Imprimir";
import { ArrowLeft } from "@/components/Icons";

export const dynamic = "force-dynamic";

export default async function PdfPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ auto?: string }>;
}) {
  const [{ token }, { auto }] = await Promise.all([params, searchParams]);
  const [proposta, studio, autenticado] = await Promise.all([
    obterProposta(token),
    obterStudio(),
    estaAutenticado(),
  ]);

  if (!proposta) notFound();
  if (proposta.status === "rascunho" && !autenticado) notFound();

  return (
    <div className="print-shell">
      <div className="print-barra">
        <Link href={`/p/${proposta.slug}`} aria-label="Voltar">
          <ArrowLeft size={20} />
        </Link>
        <p>
          Proposta nº {proposta.numero} · A4
        </p>
        <Imprimir />
      </div>

      <div className="print-folha">
        <DocPreview>
          <ProposalDoc p={proposta} studio={studio} />
        </DocPreview>
      </div>

      <p className="print-dica">
        Na janela de impressão, escolha <strong>Salvar como PDF</strong>. No celular, use{" "}
        <strong>Salvar em Arquivos</strong>. Margem: nenhuma. Papel: A4.
      </p>

      <AutoPrint ativo={auto === "1"} />
    </div>
  );
}
