import Link from "next/link";
import { CATEGORIAS, COLECOES, categoriaSlug, colecaoSlug } from "@/lib/catalog";

type Active = { categoria?: string; colecao?: string };

function href(next: { categoria?: string; colecao?: string }) {
  const q = new URLSearchParams();
  if (next.categoria) q.set("categoria", categoriaSlug(next.categoria));
  if (next.colecao) q.set("colecao", colecaoSlug(next.colecao));
  const s = q.toString();
  return s ? `/colecoes?${s}` : "/colecoes";
}

function Chip({ to, active, children }: { to: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={to}
      aria-current={active ? "true" : undefined}
      className={`whitespace-nowrap rounded-lg border px-4 py-2 text-xs font-semibold uppercase tracking-wide transition-colors ${
        active ? "border-ink bg-ink text-white" : "border-zinc-300 bg-white text-ink-soft hover:bg-ice"
      }`}
    >
      {children}
    </Link>
  );
}

export function CategoryFilter({ categoria, colecao }: Active) {
  return (
    <div className="flex flex-col gap-3">
      <nav aria-label="Categorias" className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1">
        <Chip to={href({ colecao })} active={!categoria}>Todas as categorias</Chip>
        {CATEGORIAS.map((c) => (
          <Chip key={c} to={href({ categoria: c, colecao })} active={categoria === c}>
            {c}
          </Chip>
        ))}
      </nav>
      <nav aria-label="Coleções" className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1">
        <Chip to={href({ categoria })} active={!colecao}>Todas as coleções</Chip>
        {COLECOES.map((c) => (
          <Chip key={c} to={href({ categoria, colecao: c })} active={colecao === c}>
            {c}
          </Chip>
        ))}
      </nav>
    </div>
  );
}
