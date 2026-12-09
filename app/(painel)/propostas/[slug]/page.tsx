import { notFound } from "next/navigation";
import { obterProposta, obterStudio } from "@/lib/store";
import { Editor } from "@/components/Editor";

export const dynamic = "force-dynamic";

export default async function EditarPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [proposta, studio] = await Promise.all([obterProposta(slug), obterStudio()]);
  if (!proposta) notFound();
  return <Editor proposta={proposta} studio={studio} />;
}
