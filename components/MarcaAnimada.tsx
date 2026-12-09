/**
 * A marca em movimento (o mesmo render da splash), em um selo redondo.
 * O vídeo é maior que o selo e fica centralizado: o copo aparece inteiro,
 * sem a moldura creme sobrando.
 */
export function MarcaAnimada({ tamanho = 54 }: { tamanho?: number }) {
  const video = Math.round(tamanho * 1.18);

  return (
    <span
      className="marca-animada"
      style={{ width: tamanho, height: tamanho }}
      aria-hidden
    >
      <video
        className="marca-animada__video"
        style={{ width: video, height: video }}
        src="/animacao/caldo-logo-1080.mp4"
        poster="/animacao/caldo-logo-poster.jpg"
        autoPlay
        muted
        playsInline
        loop
        preload="auto"
      />
    </span>
  );
}
