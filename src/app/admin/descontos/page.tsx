import Link from "next/link";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatMT } from "@/lib/format";
import { btnPrimary } from "@/components/ui";
import { DeleteDiscountButton } from "@/components/admin/DeleteDiscountButton";
import { toggleDiscount } from "./actions";

const dayFmt = new Intl.DateTimeFormat("pt-PT", { dateStyle: "medium", timeZone: "Africa/Maputo" });

function validity(inicio: Date | null, fim: Date | null) {
  if (!inicio && !fim) return "Sem prazo";
  return `${inicio ? dayFmt.format(inicio) : "…"} → ${fim ? dayFmt.format(fim) : "…"}`;
}

async function List() {
  await requireAdmin();
  const codes = await db.discountCode.findMany({ orderBy: { createdAt: "desc" } });

  if (codes.length === 0) {
    return <div className="rounded-lg border border-zinc-200 bg-white p-10 text-center text-muted">Ainda não há códigos de desconto.</div>;
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
      <table className="w-full min-w-[800px] text-left text-sm">
        <thead className="border-b border-zinc-200 text-xs uppercase tracking-wider text-muted">
          <tr>
            <th className="p-4">Código</th>
            <th className="p-4">Desconto</th>
            <th className="p-4">Validade</th>
            <th className="p-4">Usos</th>
            <th className="p-4">Estado</th>
            <th className="p-4" />
          </tr>
        </thead>
        <tbody>
          {codes.map((c) => (
            <tr key={c.id} className="border-b border-zinc-100 last:border-0">
              <td className="p-4">
                <p className="font-semibold text-ink">{c.codigo}</p>
                <p className="text-xs text-muted">{c.descricao}</p>
              </td>
              <td className="p-4">
                {c.tipo === "PERCENTAGEM" ? `${c.valor}%` : formatMT(c.valor)}
                {c.minimoCompra > 0 && <p className="text-xs text-muted">mín. {formatMT(c.minimoCompra)}</p>}
              </td>
              <td className="p-4 text-xs">{validity(c.inicioEm, c.fimEm)}</td>
              <td className="p-4">{c.usos}{c.limiteUsos != null && ` / ${c.limiteUsos}`}</td>
              <td className="p-4">
                <form action={toggleDiscount}>
                  <input type="hidden" name="id" value={c.id} />
                  <button className="text-sm font-medium text-ink underline">{c.ativo ? "Ativo" : "Inativo"}</button>
                </form>
              </td>
              <td className="p-4">
                <div className="flex items-center justify-end gap-4">
                  <Link href={`/admin/descontos/${c.id}/editar`} className="text-sm font-medium text-ink underline">Editar</Link>
                  <DeleteDiscountButton id={c.id} codigo={c.codigo} />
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
        <h1 className="text-3xl font-black">Códigos de desconto</h1>
        <Link href="/admin/descontos/novo" className={btnPrimary}>Novo código</Link>
      </div>
      <Suspense fallback={<p className="text-muted">A carregar...</p>}>
        <List />
      </Suspense>
    </>
  );
}
