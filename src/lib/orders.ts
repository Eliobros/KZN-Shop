import type { Order } from "@prisma/client";
import { notifyAdminOrderPaid } from "@/lib/admin-notify";
import { db } from "@/lib/db";
import { PAID_OR_REFUND } from "@/lib/order-status";
import { getPaymentStatus } from "@/lib/skywallet";

const FALLBACK_ERROR = "Pagamento não concluído.";
const NOT_FOUND_GRACE_MS = 5 * 60 * 1000;

/** Marca como falhado e devolve estoque e uso do codigo de desconto. Idempotente: so atua se estiver PENDING. */
export async function markOrderFailed(orderId: string, error?: string | null) {
  await db.$transaction(async (tx) => {
    const r = await tx.order.updateMany({
      where: { id: orderId, status: "PENDING" },
      data: { status: "FAILED", erroPagamento: error || FALLBACK_ERROR },
    });
    if (r.count !== 1) return;
    const [order, items] = await Promise.all([
      tx.order.findUnique({ where: { id: orderId }, select: { codigoDesconto: true } }),
      tx.orderItem.findMany({ where: { orderId } }),
    ]);
    for (const i of items) {
      if (i.productId) await tx.product.updateMany({ where: { id: i.productId }, data: { estoque: { increment: i.quantidade } } });
    }
    if (order?.codigoDesconto) {
      await tx.discountCode.updateMany({ where: { codigo: order.codigoDesconto, usos: { gt: 0 } }, data: { usos: { decrement: 1 } } });
    }
  });
}

/** Marca como pago. Idempotente. Se o pedido ja tinha sido dado como falhado, volta a reservar o estoque. */
/** Devolve true so quando ESTA chamada fez a transicao para PAID (webhook e polling podem correr em simultaneo). */
export async function markOrderPaid(orderId: string): Promise<boolean> {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, select: { status: true, codigoDesconto: true } });
    if (!order || (PAID_OR_REFUND as readonly string[]).includes(order.status)) return false;
    const wasReleased = order.status === "FAILED" || order.status === "CANCELLED";
    const r = await tx.order.updateMany({
      where: { id: orderId, status: order.status },
      data: { status: "PAID", erroPagamento: null, paidAt: new Date() },
    });
    if (r.count !== 1) return false;
    if (!wasReleased) return true;
    console.warn(`[orders] pagamento recebido para pedido ${orderId} em estado ${order.status}; estoque reservado de novo.`);
    const items = await tx.orderItem.findMany({ where: { orderId } });
    for (const i of items) {
      if (i.productId) await tx.product.updateMany({ where: { id: i.productId }, data: { estoque: { decrement: i.quantidade } } });
    }
    if (order.codigoDesconto) {
      await tx.discountCode.updateMany({ where: { codigo: order.codigoDesconto }, data: { usos: { increment: 1 } } });
    }
    return true;
  });
}

export type PaymentOutcome = { status: "success" | "failed"; amount: number | null; currency: string | null; error: string | null };

/** Aplica o resultado final de um pagamento (webhook ou polling). Confere o valor antes de marcar como pago. */
export async function applyPaymentOutcome(order: Pick<Order, "id" | "total">, outcome: PaymentOutcome) {
  if (outcome.status === "success") {
    const amountOk = outcome.amount === null || Math.abs(outcome.amount - order.total) < 0.01;
    const currencyOk = outcome.currency === null || outcome.currency === "MZN";
    if (!amountOk || !currencyOk) {
      console.error(`[orders] valor/moeda nao coincide no pedido ${order.id}`, outcome, order.total);
      return;
    }
    // Aviso ao admin so depois de confirmado, e so uma vez (quem fez a transicao).
    if (await markOrderPaid(order.id)) await notifyAdminOrderPaid(order.id);
  } else {
    await markOrderFailed(order.id, outcome.error);
  }
}

/** Para um pedido PENDING, pergunta a Skywallet e atualiza o banco se o pagamento ja terminou. */
export async function syncPendingOrder(order: Pick<Order, "id" | "total" | "status" | "referenciaPagamento" | "createdAt">) {
  if (order.status !== "PENDING") return;
  const r = await getPaymentStatus(order.referenciaPagamento);
  if (r.kind === "ok" && r.status !== "pending") {
    await applyPaymentOutcome(order, { status: r.status, amount: r.amount, currency: r.currency, error: r.error });
  } else if (r.kind === "not_found" && Date.now() - order.createdAt.getTime() > NOT_FOUND_GRACE_MS) {
    await markOrderFailed(order.id, "Não foi possível confirmar o pagamento.");
  }
}
