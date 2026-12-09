type Props = {
  tamanho?: number;
  comNome?: boolean;
  className?: string;
};

export function Marca({ tamanho = 34, comNome = false, className = "" }: Props) {
  return (
    <span className={`marca ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/marca-caldo.png"
        alt=""
        width={tamanho}
        height={Math.round((tamanho * 258) / 142)}
        style={{ width: tamanho, height: "auto" }}
        aria-hidden
      />
      {comNome ? <span className="marca__nome">Caldo de Cana Filmes</span> : null}
    </span>
  );
}
