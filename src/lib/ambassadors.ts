import { db } from "@/lib/db";

export type AmbassadorPhotoData = { id: string; src: string };

// Mostradas enquanto ainda nao ha fotos enviadas pelo painel (/admin/embaixadores).
// Quando houver pelo menos uma foto ativa no banco, estas deixam de aparecer.
const FALLBACK: AmbassadorPhotoData[] = [
  { id: "fallback-1", src: "/embaixador_1.jpg" },
  { id: "fallback-2", src: "/embaixador_2.jpg" },
  { id: "fallback-3", src: "/embaixador_3.jpg" },
];

export async function getAmbassadorPhotos(opts: { take?: number } = {}): Promise<AmbassadorPhotoData[]> {
  const rows = await db.ambassadorPhoto.findMany({
    where: { ativo: true },
    orderBy: [{ ordem: "desc" }, { createdAt: "desc" }],
    take: opts.take,
    select: { id: true, imagem: true },
  });
  if (rows.length === 0) return opts.take ? FALLBACK.slice(0, opts.take) : FALLBACK;
  return rows.map((r) => ({ id: r.id, src: r.imagem }));
}
