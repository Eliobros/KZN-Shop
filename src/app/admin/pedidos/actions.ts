"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { sendRefundApprovedEmail, sendRefundRejectedEmail } from "@/lib/email";
import { formatMT } from "@/lib/format";
import { PAID_FLOW, isPaidStatus } from "@/lib/order-status";

export type OrderStatusState = { error?: string; ok?: boolean } | undefined;
export type RefundActionState = { error?: string; ok?: boolean; warning?: string } | undefined;

const ID = /^[a-f\d]{24}$/i;

/** Atualiza a entrega de um pedido JA PAGO. Pedidos pendentes, falhados ou com reembolso nao podem ser alterados por aqui. */
export async function updateOrderStatus(_: OrderStatusState, formData: FormData): Promise<OrderStatusState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!ID.test(id)) return { error: "Pedido inválido." };
  if (!isPaidStatus(status)) return { error: `Estado inválido. Use: ${PAID_FLOW.join(", ")}.` };

  const current = await db.order.findFirst({ where: { id, status: { in: [...PAID_FLOW] } }, select: { status: true, deliveredAt: true } });
  if (!current) return { error: "Só é possível alterar pedidos já pagos e sem reembolso em curso." };

  // deliveredAt marca o instante exato da entrega (inicio do prazo de 48 h do reembolso).
  const deliveredAt = status === "DELIVERED" ? (current.status === "DELIVERED" && current.deliveredAt ? current.deliveredAt : new Date()) : null;

  const r = await db.order.updateMany({
    where: { id, status: { in: [...PAID_FLOW] } },
    data: { status, deliveredAt },
  });
  if (r.count !== 1) return { error: "Só é possível alterar pedidos já pagos e sem reembolso em curso." };

  revalidatePath("/admin/pedidos");
  return { ok: true };
}

/** Aprova o reembolso manual: guarda o ID M-Pesa, devolve os itens ao estoque e avisa o cliente por e-mail. */
export async function approveRefund(_: RefundActionState, formData: FormData): Promise<RefundActionState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (!ID.test(id)) return { error: "Pedido inválido." };
  if (note.length < 4) return { error: "Cole o ID da transação M-Pesa do reembolso." };
  if (note.length > 200) return { error: "ID/nota demasiado longo (máx. 200)." };

  const done = await db.$transaction(async (tx) => {
    const r = await tx.order.updateMany({
      where: { id, status: "REFUND_REQUESTED" },
      data: { status: "REFUNDED", refundAdminNote: note },
    });
    if (r.count !== 1) return false;
    const items = await tx.orderItem.findMany({ where: { orderId: id } });
    for (const i of items) {
      if (i.productId) await tx.product.updateMany({ where: { id: i.productId }, data: { estoque: { increment: i.quantidade } } });
    }
    return true;
  });
  if (!done) return { error: "Este pedido já não está com reembolso pendente." };

  revalidatePath("/admin/pedidos");

  const order = await db.order.findUnique({ where: { id }, include: { user: { select: { email: true, name: true } } } });
  if (!order) return { ok: true };
  try {
    await sendRefundApprovedEmail(order.user.email, order.nomeCliente || order.user.name, {
      referencia: order.referenciaPagamento,
      total: formatMT(order.total),
      transacao: note,
    });
  } catch (e) {
    console.error("[refund] e-mail de aprovacao falhou", e);
    return { ok: true, warning: "Reembolso aprovado, mas o e-mail ao cliente falhou. Avise-o manualmente." };
  }
  return { ok: true };
}

/** Recusa o reembolso: o pedido volta a DELIVERED e o cliente recebe o motivo por e-mail. */
export async function rejectRefund(_: RefundActionState, formData: FormData): Promise<RefundActionState> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  if (!ID.test(id)) return { error: "Pedido inválido." };
  if (reason.length < 5) return { error: "Explique o motivo da recusa." };
  if (reason.length > 1000) return { error: "Motivo demasiado longo (máx. 1000)." };

  const r = await db.order.updateMany({
    where: { id, status: "REFUND_REQUESTED" },
    data: { status: "DELIVERED", refundRejectionReason: reason },
  });
  if (r.count !== 1) return { error: "Este pedido já não está com reembolso pendente." };

  revalidatePath("/admin/pedidos");

  const order = await db.order.findUnique({ where: { id }, include: { user: { select: { email: true, name: true } } } });
  if (!order) return { ok: true };
  try {
    await sendRefundRejectedEmail(order.user.email, order.nomeCliente || order.user.name, {
      referencia: order.referenciaPagamento,
      motivo: reason,
    });
  } catch (e) {
    console.error("[refund] e-mail de recusa falhou", e);
    return { ok: true, warning: "Reembolso recusado, mas o e-mail ao cliente falhou. Avise-o manualmente." };
  }
  return { ok: true };
}
