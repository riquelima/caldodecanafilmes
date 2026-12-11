import type { CSSProperties } from "react";
import type { ModeloTema } from "./types";

/* ============================================================
   Modelos visuais do documento.
   Um modelo é um JSON de tema guardado em caldo_modelos:
   base (estrutura), paleta, raio das bordas e forma da foto.
   O documento aplica o tema por cima da diagramação A4.
   ============================================================ */

export const MODELOS_FIXOS = [
  { id: "", nome: "Padrão" },
  { id: "traco", nome: "Traço" },
  { id: "editorial", nome: "Editorial" },
  { id: "bloco", nome: "Bloco" },
];

export const CORES_PADRAO: ModeloTema["cores"] = {
  verde: "#1c6f45",
  creme: "#fff0d4",
  laranja: "#f89432",
  amarelo: "#f3e3a8",
  tinta: "#1f2a24",
};

/** combinações usadas quando a IA não está disponível */
export const PALETAS_RESERVA: ModeloTema["cores"][] = [
  CORES_PADRAO,
  {
    verde: "#244a6b",
    creme: "#eef3f7",
    laranja: "#e07a3f",
    amarelo: "#e9d8b4",
    tinta: "#1c2530",
  },
  {
    verde: "#5a2a3a",
    creme: "#fdeee6",
    laranja: "#e9a13b",
    amarelo: "#f6e2c0",
    tinta: "#2a1a20",
  },
  {
    verde: "#35502a",
    creme: "#f7f2e2",
    laranja: "#d9771c",
    amarelo: "#e8d9a8",
    tinta: "#1e261c",
  },
  {
    verde: "#3d2f5c",
    creme: "#f3effa",
    laranja: "#d96c4a",
    amarelo: "#e6d9b8",
    tinta: "#241f2e",
  },
];

export function lerTema(modelo: string): ModeloTema | null {
  const texto = (modelo || "").trim();
  if (!texto.startsWith("{")) return null;
  try {
    const tema = JSON.parse(texto) as ModeloTema;
    if (!tema || typeof tema !== "object" || !tema.cores) return null;
    return tema;
  } catch {
    return null;
  }
}

export function classesDoModelo(modelo: string): string[] {
  const tema = lerTema(modelo);
  if (tema) {
    return [
      "doc--tema",
      tema.base ? `doc--${tema.base}` : "",
      tema.fotoRedonda ? "doc--foto-redonda" : "",
    ].filter(Boolean);
  }
  return (modelo || "")
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => `doc--${token}`);
}

export function estiloDoModelo(modelo: string): CSSProperties | undefined {
  const tema = lerTema(modelo);
  if (!tema) return undefined;
  const cores = { ...CORES_PADRAO, ...tema.cores };
  return {
    "--verde": cores.verde,
    "--creme": cores.creme,
    "--laranja": cores.laranja,
    "--amarelo": cores.amarelo,
    "--tinta": cores.tinta,
    "--raio-modelo": `${Math.max(0, Math.min(24, Number(tema.raio) || 0))}px`,
  } as CSSProperties;
}

/* ---------- contraste ---------- */

function luminancia(hex: string): number {
  const limpo = hex.replace("#", "");
  const completo = limpo.length === 3 ? limpo.split("").map((c) => c + c).join("") : limpo;
  const canais = [0, 2, 4].map((i) => {
    const v = parseInt(completo.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * canais[0] + 0.7152 * canais[1] + 0.0722 * canais[2];
}

export function contraste(a: string, b: string): number {
  const la = luminancia(a);
  const lb = luminancia(b);
  const claro = Math.max(la, lb);
  const escuro = Math.min(la, lb);
  return (claro + 0.05) / (escuro + 0.05);
}

export const hexValido = (v: unknown): v is string =>
  typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);

/** Um tema só é aceito se o texto continuar legível. */
export function temaLegivel(cores: ModeloTema["cores"]): boolean {
  const { verde, creme, laranja, tinta } = cores;
  return (
    contraste(creme, verde) >= 3.4 &&
    contraste(creme, tinta) >= 4.5 &&
    contraste(creme, laranja) >= 2 &&
    contraste(tinta, laranja) >= 3
  );
}

/** sorteio local, com paleta reserva e base aleatória */
export function temaAleatorioLocal(): ModeloTema {
  const bases: ModeloTema["base"][] = ["", "traco", "editorial", "bloco"];
  const cores = PALETAS_RESERVA[Math.floor(Math.random() * PALETAS_RESERVA.length)];
  return {
    id: crypto.randomUUID(),
    nome: "Sorteio",
    base: bases[Math.floor(Math.random() * bases.length)],
    cores,
    raio: [0, 6, 12, 18][Math.floor(Math.random() * 4)],
    fotoRedonda: Math.random() < 0.4,
  };
}
