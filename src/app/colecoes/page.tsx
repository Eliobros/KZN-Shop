import type { Metadata } from "next";
import { Suspense } from "react";
import { categoriaFromSlug, colecaoFromSlug } from "@/lib/catalog";
import { getProducts } from "@/lib/products";
import { CategoryFilter } from "@/components/shop/CategoryFilter";
import { ProductGrid } from "@/components/shop/ProductCard";

export const metadata: Metadata = { title: "Coleções | KZN Shop" };

async function Catalog({ searchParams }: Pick<PageProps<"/colecoes">, "searchParams">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const categoria = categoriaFromSlug(one(sp.categoria));
  const colecao = colecaoFromSlug(one(sp.colecao));
  const products = await getProducts({ categoria, colecao });

  return (
    <>
      <CategoryFilter categoria={categoria} colecao={colecao} />
      <div className="mt-10">
        {products.length === 0 ? (
          <p className="rounded-lg border border-zinc-200 bg-ice p-10 text-center text-muted">
            Ainda não há produtos nesta seleção.
          </p>
        ) : (
          <>
            <p className="mb-6 text-sm text-muted">{products.length} {products.length === 1 ? "produto" : "produtos"}</p>
            <ProductGrid products={products} />
          </>
        )}
      </div>
    </>
  );
}

export default function Page(props: PageProps<"/colecoes">) {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="mb-8 text-4xl font-black">Coleções</h1>
      <Suspense fallback={<p className="text-muted">A carregar...</p>}>
        <Catalog searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
