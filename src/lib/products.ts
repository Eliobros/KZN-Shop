import { cache } from "react";
import { db } from "@/lib/db";

export type ProductCardData = {
  id: string;
  slug: string;
  nome: string;
  preco: number;
  imagemPrincipal: string;
  descricaoCurta: string;
  categoria: string;
  estoque: number;
};

export async function getProducts(filter: { categoria?: string; colecao?: string; take?: number } = {}): Promise<ProductCardData[]> {
  return db.product.findMany({
    where: {
      ativo: true,
      ...(filter.categoria && { categoria: filter.categoria }),
      ...(filter.colecao && { colecao: filter.colecao }),
    },
    orderBy: { createdAt: "desc" },
    take: filter.take,
    select: {
      id: true,
      slug: true,
      nome: true,
      preco: true,
      imagemPrincipal: true,
      descricaoCurta: true,
      categoria: true,
      estoque: true,
    },
  });
}

export const getProductBySlug = cache(async (slug: string) => db.product.findFirst({ where: { slug, ativo: true } }));

/** Preco mais baixo por categoria, entre os produtos ativos. Calculado em JS (o groupBy do Prisma nao e fiavel no MongoDB). */
export async function getCategoryMinPrices(): Promise<Record<string, number>> {
  const rows = await db.product.findMany({ where: { ativo: true }, select: { categoria: true, preco: true } });
  const min: Record<string, number> = {};
  for (const r of rows) if (!(r.categoria in min) || r.preco < min[r.categoria]) min[r.categoria] = r.preco;
  return min;
}
