export default function Carregando() {
  return (
    <div className="esqueleto" aria-busy="true" aria-label="Carregando">
      <div className="esqueleto__barra" />
      <div className="esqueleto__corpo">
        <span className="esqueleto__rotulo" />
        <span className="esqueleto__titulo" />
        <span className="esqueleto__linha" />
        <div className="esqueleto__cartoes">
          <div className="esqueleto__cartao" />
          <div className="esqueleto__cartao" />
          <div className="esqueleto__cartao" />
        </div>
      </div>
    </div>
  );
}
