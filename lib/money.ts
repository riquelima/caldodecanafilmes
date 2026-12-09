export const brl = (cents: number, opts: { cents?: boolean } = {}) => {
  const value = Number.isFinite(cents) ? cents : 0;
  const showCents = opts.cents ?? value % 100 !== 0;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: showCents ? 2 : 0,
    maximumFractionDigits: showCents ? 2 : 0,
  }).format(value / 100);
};

export const digitsToCents = (raw: string) => {
  const digits = raw.replace(/\D/g, "").slice(0, 9);
  return digits ? Number.parseInt(digits, 10) : 0;
};

export const maskCents = (cents: number) =>
  (Math.max(0, Math.round(cents)) / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const totalDasLinhas = (linhas: { valor: number }[]) =>
  linhas.reduce((acc, linha) => acc + (Number.isFinite(linha.valor) ? linha.valor : 0), 0);

export const valorDoSinal = (linhas: { valor: number }[], pct: number) =>
  Math.round((totalDasLinhas(linhas) * Math.min(100, Math.max(0, pct))) / 100);
