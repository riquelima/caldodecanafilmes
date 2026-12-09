import Link from "next/link";
import { Marca } from "@/components/Marca";

export default function NaoEncontrado() {
  return (
    <main className="nao-encontrado">
      <Marca tamanho={56} />
      <h1>Essa página não existe</h1>
      <p>
        O link pode ter sido apagado, ou a proposta ainda está em rascunho e não foi
        liberada para o cliente.
      </p>
      <Link href="/" className="botao botao--primario">
        Ir para as propostas
      </Link>
    </main>
  );
}
