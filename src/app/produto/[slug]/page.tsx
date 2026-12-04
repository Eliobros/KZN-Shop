import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getProductBySlug } from "@/lib/products";
import { categoriaSlug, colecaoSlug } from "@/lib/catalog";
import { formatMT } from "@/lib/format";
import { AddToCart } from "@/components/shop/AddToCart";
import { ProductGallery } from "@/components/shop/ProductGallery";

type Props = PageProps<"/produto/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return { title: "Produto não encontrado | KZN Shop" };
  return { title: `${p.nome} | KZN Shop`, description: p.descricaoCurta, openGraph: { images: [p.imagemPrincipal] } };
}

async function Product({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) notFound();

  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <ProductGallery images={[p.imagemPrincipal, ...p.galeria]} alt={p.nome} />

      <div className="flex flex-col gap-8">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">
            <Link href={`/colecoes?colecao=${colecaoSlug(p.colecao)}`} className="hover:text-ink">{p.colecao}</Link>
            {" · "}
            <Link href={`/colecoes?categoria=${categoriaSlug(p.categoria)}`} className="hover:text-ink">{p.categoria}</Link>
          </p>
          <h1 className="mt-3 text-4xl font-black">{p.nome}</h1>
          <p className="mt-3 text-2xl font-semibold text-ink">{formatMT(p.preco)}</p>
          <p className="mt-4 text-muted">{p.descricaoCurta}</p>
        </div>

        <AddToCart
          product={{
            id: p.id,
            slug: p.slug,
            nome: p.nome,
            imagem: p.imagemPrincipal,
            preco: p.preco,
            tamanhos: p.tamanhos,
            cores: p.cores,
            estoque: p.estoque,
          }}
        />

        <div className="border-t border-zinc-200 pt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink">Detalhes</h2>
          {p.tecido && <p className="mt-3 text-sm text-ink-soft"><span className="font-semibold">Tecido:</span> {p.tecido}</p>}
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted">{p.descricao}</p>
        </div>
      </div>
    </div>
  );
}

export default function Page(props: Props) {
  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <Link href="/colecoes" className="mb-6 inline-block text-sm text-muted hover:text-ink">← Voltar às coleções</Link>
      <Suspense fallback={<p className="text-muted">A carregar...</p>}>
        <Product params={props.params} />
      </Suspense>
    </main>
  );
}
