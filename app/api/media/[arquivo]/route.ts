import { NextResponse } from "next/server";
import { lerMidia } from "@/lib/store";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ arquivo: string }> },
) {
  const { arquivo } = await params;
  const midia = await lerMidia(arquivo);

  if (!midia) {
    return new NextResponse("Imagem não encontrada", { status: 404 });
  }

  return new NextResponse(midia.stream as BodyInit, {
    headers: {
      "Content-Type": midia.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
