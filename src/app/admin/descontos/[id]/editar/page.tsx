import { notFound } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { DiscountForm } from "@/components/admin/DiscountForm";

const toDay = (d: Date | null) => (d ? d.toLocaleDateString("sv-SE", { timeZone: "Africa/Maputo" }) : "");

async function Edit({ params }: Pick<PageProps<"/admin/descontos/[id]/editar">, "params">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  const c = await db.discountCode.findUnique({ where: { id } });
  if (!c) notFound();
  return (
    <DiscountForm
      discount={{
        id: c.id,
        codigo: c.codigo,
        descricao: c.descricao,
        tipo: c.tipo,
        valor: c.valor,
        minimoCompra: c.minimoCompra,
        inicio: toDay(c.inicioEm),
        fim: toDay(c.fimEm),
        limiteUsos: c.limiteUsos,
        ativo: c.ativo,
      }}
    />
  );
}

export default function Page(props: PageProps<"/admin/descontos/[id]/editar">) {
  return (
    <div className="max-w-xl rounded-lg border border-zinc-200 bg-white p-8">
      <h1 className="mb-8 text-3xl font-black">Editar código</h1>
      <Suspense fallback={<p className="text-muted">A carregar...</p>}>
        <Edit params={props.params} />
      </Suspense>
    </div>
  );
}
