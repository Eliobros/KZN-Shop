import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { OrderTracker } from "@/components/checkout/OrderTracker";

export const metadata: Metadata = { title: "Pedido | KZN Shop" };

type Props = PageProps<"/pedido/[id]">;

async function Order({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const user = await requireUser(`/pedido/${id}`);
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  const order = await db.order.findFirst({
    where: { id, ...(user.role === "ADMIN" ? {} : { userId: user.id }) },
    include: { items: true },
  });
  if (!order) notFound();

  return (
    <OrderTracker
      order={{
        id: order.id,
        status: order.status,
        error: order.status === "FAILED" ? order.erroPagamento : null,
        total: order.total,
        referencia: order.referenciaPagamento,
        telefoneMpesa: order.telefoneMpesa,
        nomeCliente: order.nomeCliente,
        telefone: order.telefone,
        referencePoint: order.referencePoint ?? (order.endereco || null),
        latitude: order.latitude ?? null,
        longitude: order.longitude ?? null,
        metodoEntrega: order.metodoEntrega,
        local: [order.endereco, order.cidade, order.provincia].filter(Boolean).join(", "),
        items: order.items.map((i) => ({
          id: i.id,
          nome: i.nome,
          tamanho: i.tamanho,
          cor: i.cor,
          quantidade: i.quantidade,
          preco: i.preco,
        })),
      }}
    />
  );
}

export default function Page(props: Props) {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Suspense fallback={<p className="text-muted">A carregar...</p>}>
        <Order params={props.params} />
      </Suspense>
    </main>
  );
}
