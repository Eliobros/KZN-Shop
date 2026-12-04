import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { REFUND_FOLDER, REFUND_IMAGE_FORMATS, REFUND_VIDEO_FORMATS, signUpload } from "@/lib/cloudinary";

/** Assinatura de upload para clientes autenticados (provas de reembolso). Pasta e formatos fixos no servidor. */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const kind = body?.kind === "video" ? "video" : body?.kind === "image" ? "image" : null;
  if (!kind) return NextResponse.json({ error: "Tipo inválido." }, { status: 400 });

  try {
    const sig = signUpload({
      folder: REFUND_FOLDER,
      allowedFormats: kind === "video" ? REFUND_VIDEO_FORMATS : REFUND_IMAGE_FORMATS,
    });
    return NextResponse.json(sig, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Cloudinary não configurado." }, { status: 500 });
  }
}
