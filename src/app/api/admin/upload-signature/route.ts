import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { signUpload } from "@/lib/cloudinary";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Sem permissão." }, { status: 403 });
  try {
    return NextResponse.json(signUpload(), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Cloudinary não configurado." }, { status: 500 });
  }
}
