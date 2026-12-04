import Link from "next/link";
import { Fragment, Suspense } from "react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { formatMT } from "@/lib/format";
import { PAID_OR_REFUND, STATUS_LABEL, isPaidStatus, type OrderStatusValue } from "@/lib/order-status";
import { formatDateTime } from "@/lib/orders-view";
import { OrderStatusForm } from "@/components/admin/OrderStatusForm";
import { RefundReviewPanel } from "@/components/admin/RefundReviewPanel";

const UNPAID = ["PENDING", "FAILED", "CANCELLED"] as const;

const FILTERS: { key: string; label: string; statuses: OrderStatusValue[] }[] = [
  { key: "pagas", label: "Todas as pagas", statuses: [...PAID_OR_REFUND] },
  { key: "novas", label: STATUS_LABEL.PAID, statuses: ["PAID"] },
  { key: "preparacao", label: STATUS_LABEL.PREPARING, statuses: ["PREPARING"] },
  { key: "enviadas", label: STATUS_LABEL.SHIPPED, statuses: ["SHIPPED"] },
  { key: "entregues", label: STATUS_LABEL.DELIVERED, statuses: ["DELIVERED"] },
  { key: "reembolsos", label: "Reembolsos", statuses: ["REFUND_REQUESTED", "REFUNDED"] },
  { key: "nao-pagas", label: "Não pagas", statuses: [...UNPAID] },
];

const digits = (s: string) => s.replace(/\D/g, "");

async function Orders({ searchParams }: Pick<PageProps<"/admin/pedidos">, "searchParams">) {
  await requireAdmin();
  const raw = (await searchParams).filtro;
  const filter = FILTERS.find((f) => f.key === raw) ?? FILTERS[0];

  const pendingRefunds = await db.order.count({ where: { status: "REFUND_REQUESTED" } });
  const orders = await db.order.findMany({
    where: { status: { in: filter.statuses } },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { items: true, user: { select: { email: true } } },
  });

  return (
    <>
      <nav aria-label="Filtros" className="mb-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={f.key === "pagas" ? "/admin/pedidos" : `/admin/pedidos?filtro=${f.key}`}
            aria-current={f.key === filter.key ? "true" : undefined}
            className={`rounded-lg border px-4 py-2 text-xs font-semibold uppercase tracking-wide ${
              f.key === filter.key ? "border-ink bg-ink text-white" : "border-zinc-300 bg-white text-ink-soft hover:bg-ice"
            }`}
          >
            {f.label}
            {f.key === "reembolsos" && pendingRefunds > 0 && ` (${pendingRefunds})`}
          </Link>
        ))}
      </nav>

      {orders.length === 0 ? (
        <div className="rounded-lg border border-zinc-200 bg-white p-10 text-center text-muted">Sem pedidos nesta seleção.</div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="border-b border-zinc-200 text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="p-4">Pedido</th>
                <th className="p-4">Cliente</th>
                <th className="p-4">Entrega</th>
                <th className="p-4">Itens</th>
                <th className="p-4">Total</th>
                <th className="p-4">Estado</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => {
                const editable = isPaidStatus(o.status);
                return (
                  <Fragment key={o.id}>
                  <tr className="border-b border-zinc-100 align-top last:border-0">
                    <td className="p-4">
                      <p className="font-semibold text-ink">{o.referenciaPagamento}</p>
                      <p className="text-xs text-muted">{formatDateTime(o.createdAt)}</p>
                    </td>
                    <td className="p-4">
                      <p className="font-semibold text-ink">{o.nomeCliente}</p>
                      <p className="text-xs text-muted">{o.user.email}</p>
                      <p className="mt-1 text-xs">
                        <a href={`tel:+258${digits(o.telefone)}`} className="text-ink underline">{o.telefone}</a>
                        {" · "}
                        <a href={`https://wa.me/258${digits(o.telefone)}`} target="_blank" rel="noopener noreferrer" className="text-muted underline">
                          WhatsApp
                        </a>
                      </p>
                      {o.telefoneMpesa !== o.telefone && <p className="text-xs text-muted">M-Pesa: {o.telefoneMpesa}</p>}
                    </td>
                    <td className="p-4">
                      {o.metodoEntrega === "DOMICILIO" ? (
                        <>
                          <p className="font-semibold text-ink">Domicílio</p>
                          <p className="text-xs text-muted">{o.provincia}{o.cidade && `, ${o.cidade}`}</p>
                          <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-muted">Bairro / ponto de referência</p>
                          <p className="max-w-56 whitespace-pre-line text-xs text-ink-soft">{o.referencePoint ?? o.endereco}</p>
                          {o.latitude != null && o.longitude != null && (
                            <a
                              href={`https://www.google.com/maps/dir/?api=1&destination=${o.latitude},${o.longitude}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-2 inline-flex rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-white hover:bg-ink-hover"
                            >
                              Seguir rota no mapa
                            </a>
                          )}
                        </>
                      ) : (
                        <p className="font-semibold text-ink">Levantamento</p>
                      )}
                    </td>
                    <td className="p-4">
                      <ul className="flex flex-col gap-1">
                        {o.items.map((i) => (
                          <li key={i.id} className="text-xs">
                            <span className="font-semibold text-ink">{i.quantidade}× {i.nome}</span>
                            <span className="text-muted"> · {i.tamanho} · {i.cor}</span>
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="p-4">
                      <p className="font-semibold text-ink">{formatMT(o.total)}</p>
                      {o.desconto > 0 && <p className="text-xs text-muted">{o.codigoDesconto}: −{formatMT(o.desconto)}</p>}
                    </td>
                    <td className="p-4">
                      {editable ? (
                        <>
                          <OrderStatusForm id={o.id} status={o.status} />
                          {o.status === "DELIVERED" && o.deliveredAt && (
                            <p className="mt-1.5 text-[11px] text-muted">Entregue em {formatDateTime(o.deliveredAt)}</p>
                          )}
                          {o.status === "DELIVERED" && o.refundRejectionReason && (
                            <p className="mt-1.5 text-[11px] text-muted">Reembolso recusado.</p>
                          )}
                        </>
                      ) : (
                        <p className={`text-xs font-semibold uppercase tracking-wide ${o.status === "REFUND_REQUESTED" ? "text-ink" : "text-muted"}`}>
                          {STATUS_LABEL[o.status]}
                        </p>
                      )}
                    </td>
                  </tr>
                  {o.status === "REFUND_REQUESTED" && (
                    <tr className="border-b border-zinc-100 bg-ice">
                      <td colSpan={6} className="p-4">
                        <RefundReviewPanel
                          id={o.id}
                          reason={o.refundReason ?? ""}
                          photos={o.refundProofPhotos}
                          video={o.refundProofVideo ?? null}
                          requestedAt={o.refundRequestedAt ? formatDateTime(o.refundRequestedAt) : "—"}
                          total={formatMT(o.total)}
                        />
                      </td>
                    </tr>
                  )}
                  {o.status === "REFUNDED" && (
                    <tr className="border-b border-zinc-100 bg-ice">
                      <td colSpan={6} className="p-4 text-xs text-muted">
                        Reembolsado. ID da transação M-Pesa: <strong className="text-ink">{o.refundAdminNote}</strong>
                        {o.refundReason && <> · Motivo do cliente: {o.refundReason}</>}
                      </td>
                    </tr>
                  )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {orders.length === 100 && <p className="mt-3 text-xs text-muted">A mostrar os 100 mais recentes.</p>}
    </>
  );
}

export default function Page(props: PageProps<"/admin/pedidos">) {
  return (
    <>
      <h1 className="mb-6 text-3xl font-black">Pedidos</h1>
      <Suspense fallback={<p className="text-muted">A carregar...</p>}>
        <Orders searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}
