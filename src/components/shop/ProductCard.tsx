import Image from "next/image";
import Link from "next/link";
import type { ProductCardData } from "@/lib/products";
import { formatMT } from "@/lib/format";

export function ProductCard({ product: p }: { product: ProductCardData }) {
  return (
    <Link href={`/produto/${p.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-zinc-100">
        <Image
          src={p.imagemPrincipal}
          alt={p.nome}
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {p.estoque <= 0 && (
          <span className="absolute left-2 top-2 rounded bg-ink px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
            Esgotado
          </span>
        )}
      </div>
      <h3 className="mt-3 text-sm font-semibold text-ink">{p.nome}</h3>
      <p className="mt-0.5 line-clamp-2 text-xs text-muted">{p.descricaoCurta}</p>
      <p className="mt-1.5 text-sm font-semibold text-ink">{formatMT(p.preco)}</p>
    </Link>
  );
}

export function ProductGrid({ products }: { products: ProductCardData[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => (
        <li key={p.id}>
          <ProductCard product={p} />
        </li>
      ))}
    </ul>
  );
}
