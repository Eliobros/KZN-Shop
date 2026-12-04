import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatMT } from "@/lib/format";
import { btnPrimary } from "@/components/ui";
import { DeleteProductButton } from "@/components/admin/DeleteProductButton";

async function ProductList() {
  await requireAdmin();
  const products = await db.product.findMany({ orderBy: { createdAt: "desc" } });

  if (products.length === 0) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-white p-10 text-center text-muted">
        Ainda não há produtos. Crie o primeiro.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-zinc-200 text-xs uppercase tracking-wider text-muted">
          <tr>
            <th className="p-4">Produto</th>
            <th className="p-4">Categoria</th>
            <th className="p-4">Coleção</th>
            <th className="p-4">Preço</th>
            <th className="p-4">Estoque</th>
            <th className="p-4">Estado</th>
            <th className="p-4" />
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id} className="border-b border-zinc-100 last:border-0">
              <td className="p-4">
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.imagemPrincipal} alt="" className="h-14 w-11 rounded border border-zinc-200 object-cover" />
                  <span className="font-semibold text-ink">{p.nome}</span>
                </div>
              </td>
              <td className="p-4">{p.categoria}</td>
              <td className="p-4">{p.colecao}</td>
              <td className="p-4">{formatMT(p.preco)}</td>
              <td className="p-4">{p.estoque}</td>
              <td className="p-4">{p.ativo ? "Ativo" : "Oculto"}</td>
              <td className="p-4">
                <div className="flex items-center justify-end gap-4">
                  <Link href={`/admin/produtos/${p.id}/editar`} className="text-sm font-medium text-ink underline">
                    Editar
                  </Link>
                  <DeleteProductButton id={p.id} nome={p.nome} />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-black">Produtos</h1>
        <Link href="/admin/produtos/novo" className={btnPrimary}>Novo produto</Link>
      </div>
      <Suspense fallback={<p className="text-muted">A carregar...</p>}>
        <ProductList />
      </Suspense>
    </>
  );
}
