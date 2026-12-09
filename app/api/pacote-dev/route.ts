import { promises as fs, existsSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";

const RAIZ = process.cwd();
const PASTAS = ["app", "components", "lib", "public"];
const ARQUIVOS = [
  "package.json",
  "pnpm-lock.yaml",
  "tsconfig.json",
  "next.config.ts",
  "next-env.d.ts",
  ".gitignore",
  "README.md",
];
const EXTENSOES_TEXTO = new Set([".ts", ".tsx", ".css", ".json", ".md", ".yml", ".yaml"]);

async function coletar(dir: string, rel = ""): Promise<string[]> {
  const saida: string[] = [];
  for (const item of await fs.readdir(dir, { withFileTypes: true })) {
    if (item.name.startsWith(".") || item.name === "node_modules" || item.name === ".next") continue;
    const relItem = rel ? `${rel}/${item.name}` : item.name;
    const abs = path.join(dir, item.name);
    if (item.isDirectory()) {
      saida.push(...(await coletar(abs, relItem)));
    } else {
      saida.push(relItem);
    }
  }
  return saida;
}

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return new NextResponse(null, { status: 404 });
  }

  const nomes = [...ARQUIVOS.filter((n) => existsSync(path.join(RAIZ, n)))];
  for (const pasta of PASTAS) {
    const abs = path.join(RAIZ, pasta);
    if (existsSync(abs)) nomes.push(...(await coletar(abs, pasta)));
  }

  const files = [];
  for (const nome of nomes) {
    const bytes = await fs.readFile(path.join(RAIZ, nome));
    const ext = path.extname(nome).toLowerCase();
    const encoding = EXTENSOES_TEXTO.has(ext) ? "utf-8" : "base64";
    files.push({
      file: nome,
      data: encoding === "utf-8" ? bytes.toString("utf8") : bytes.toString("base64"),
      encoding,
      size: bytes.byteLength,
      sha1: createHash("sha1").update(bytes).digest("hex"),
    });
  }

  return NextResponse.json(
    { total: files.length, bytes: files.reduce((a, f) => a + f.data.length, 0), files },
    { headers: { "Cache-Control": "no-store" } },
  );
}
