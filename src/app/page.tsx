import Link from "next/link";
import { Suspense } from "react";
import { btnPrimary, btnSecondary } from "@/components/ui";
import { CategoryFilter } from "@/components/shop/CategoryFilter";
import { ProductGrid } from "@/components/shop/ProductCard";
import { getProducts } from "@/lib/products";

async function Latest() {
  const products = await getProducts({ take: 8 });
  if (products.length === 0) {
    return <p className="rounded-lg border border-zinc-200 bg-white p-10 text-center text-muted">Novidades em breve.</p>;
  }
  return (
    <>
      <ProductGrid products={products} />
      <div className="mt-10 text-center">
        <Link href="/colecoes" className={btnSecondary}>Ver todos os produtos</Link>
      </div>
    </>
  );
}

export default function Home() {
  return (
    <main>
      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted">Nova coleção</p>
          <h1 className="mt-4 max-w-3xl text-5xl font-black leading-[1.05] sm:text-7xl">
            Streetwear limpo.
            <br />
            Feito em Moçambique.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted">
            Bonés, camisolas e camisetas, oversized e regulares. Peças essenciais para o dia a dia.
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link href="/colecoes" className={btnPrimary}>Ver coleções</Link>
            <Link href="/cadastro" className={btnSecondary}>Criar conta para comprar</Link>
          </div>
        </div>
      </section>

      <section className="bg-ice">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="text-3xl font-black sm:text-4xl">Novidades</h2>
          <div className="mt-8">
            <CategoryFilter />
          </div>
          <div className="mt-10">
            <Suspense fallback={<p className="text-muted">A carregar...</p>}>
              <Latest />
            </Suspense>
          </div>
        </div>
      </section>
    </main>
  );
}
