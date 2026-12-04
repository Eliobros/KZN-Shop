import type { Order, OrderItem } from "@prisma/client";
import { db } from "@/lib/db";
import { syncPendingOrder } from "@/lib/orders";
import { REFUND_WINDOW_MS, type OrderStatusValue } from "@/lib/order-status";

export type OrderViewData = {
  id: string;
  referencia: string;
  status: OrderStatusValue;
  total: number;
  desconto: number;
  codigoDesconto: string | null;
  criadoEm: string;
  metodoEntrega: "DOMICILIO" | "LEVANTAMENTO";
  local: string;
  erro: string | null;
  deliveredAtMs: number | null;
  refundDeadline: string | null; // fim do prazo de 48 h, ja formatado
  refundRequested: boolean; // ja foi feito um pedido (so ha um por encomenda)
  refundRejectionReason: string | null;
  refundAdminNote: string | null; // comprovativo M-Pesa (so quando REFUNDED)
  items: { id: string; nome: string; imagem: string; tamanho: string; cor: string; quantidade: number; preco: number }[];
};

const dateFmt = new Intl.DateTimeFormat("pt-PT", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Maputo" });

export const formatDateTime = (d: Date) => dateFmt.format(d);

export function toOrderView(o: Order & { items: OrderItem[] }): OrderViewData {
  return {
    id: o.id,
    referencia: o.referenciaPagamento,
    status: o.status,
    total: o.total,
    desconto: o.desconto,
    codigoDesconto: o.codigoDesconto,
    criadoEm: formatDateTime(o.createdAt),
    metodoEntrega: o.metodoEntrega,
    local: [o.endereco, o.cidade, o.provincia].filter(Boolean).join(", "),
    erro: o.status === "FAILED" ? o.erroPagamento : null,
    deliveredAtMs: o.deliveredAt ? o.deliveredAt.getTime() : null,
    refundDeadline: o.deliveredAt ? formatDateTime(new Date(o.deliveredAt.getTime() + REFUND_WINDOW_MS)) : null,
    refundRequested: o.refundRequestedAt != null,
    refundRejectionReason: o.refundRejectionReason ?? null,
    refundAdminNote: o.status === "REFUNDED" ? (o.refundAdminNote ?? null) : null,
    items: o.items.map((i) => ({
      id: i.id,
      nome: i.nome,
      imagem: i.imagem,
      tamanho: i.tamanho,
      cor: i.cor,
      quantidade: i.quantidade,
      preco: i.preco,
    })),
  };
}

/** Ultimos pedidos de um cliente. Se `sync`, confirma na Skywallet os que ainda estao pendentes. */
export async function getUserOrders(userId: string, opts: { sync?: boolean } = {}): Promise<OrderViewData[]> {
  let orders = await db.order.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 20, include: { items: true } });
  if (opts.sync) {
    const pending = orders.filter((o) => o.status === "PENDING");
    if (pending.length) {
      await Promise.all(pending.map((o) => syncPendingOrder(o)));
      orders = await db.order.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 20, include: { items: true } });
    }
  }
  return orders.map(toOrderView);
}

/** Hora do servidor (ms). Evita chamar Date.now() dentro de componentes. */
export const getServerNow = async () => Date.now();
