"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { isOwnCloudinaryUrl } from "@/lib/cloudinary";

export type AddPhotosResult = { ok?: boolean; error?: string };

const ID = /^[a-f\d]{24}$/i;

function refresh() {
  revalidatePath("/admin/embaixadores");
  revalidatePath("/embaixadores");
  revalidatePath("/");
}

/** Regista fotos ja enviadas para o Cloudinary (o upload e feito no navegador). */
export async function addAmbassadorPhotos(urls: string[]): Promise<AddPhotosResult> {
  await requireAdmin();
  const clean = [...new Set((Array.isArray(urls) ? urls : []).map(String))];
  if (clean.length === 0) return { error: "Nenhuma foto enviada." };
  if (clean.length > 20) return { error: "Envie no máximo 20 fotos de cada vez." };
  if (clean.some((u) => !isOwnCloudinaryUrl(u))) return { error: "Foto inválida. Envie-a pelo painel." };

  const top = await db.ambassadorPhoto.findFirst({ orderBy: { ordem: "desc" }, select: { ordem: true } });
  const ordem = (top?.ordem ?? 0) + 1;
  // A primeira da lista fica no topo; as seguintes ficam logo abaixo.
  const data = clean.map((imagem, i) => ({ imagem, ordem: ordem + (clean.length - 1 - i) }));
  await db.ambassadorPhoto.createMany({ data });
  refresh();
  return { ok: true };
}

export async function toggleAmbassadorPhoto(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!ID.test(id)) return;
  const cur = await db.ambassadorPhoto.findUnique({ where: { id }, select: { ativo: true } });
  if (cur) await db.ambassadorPhoto.update({ where: { id }, data: { ativo: !cur.ativo } });
  refresh();
}

export async function deleteAmbassadorPhoto(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (ID.test(id)) await db.ambassadorPhoto.deleteMany({ where: { id } });
  refresh();
}

/** Troca a posicao com a foto vizinha ("up" = mais para o inicio da lista). */
export async function moveAmbassadorPhoto(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const dir = String(formData.get("dir") ?? "");
  if (!ID.test(id) || (dir !== "up" && dir !== "down")) return;

  const all = await db.ambassadorPhoto.findMany({ orderBy: [{ ordem: "desc" }, { createdAt: "desc" }], select: { id: true } });
  const i = all.findIndex((p) => p.id === id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= all.length) return;

  [all[i], all[j]] = [all[j], all[i]];
  // Renumera tudo, para nunca haver valores repetidos.
  await db.$transaction(all.map((p, idx) => db.ambassadorPhoto.update({ where: { id: p.id }, data: { ordem: all.length - idx } })));
  refresh();
}
