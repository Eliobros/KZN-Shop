export type OrderStatusValue =
  | "PENDING"
  | "PAID"
  | "PREPARING"
  | "SHIPPED"
  | "DELIVERED"
  | "REFUND_REQUESTED"
  | "REFUNDED"
  | "FAILED"
  | "CANCELLED";

export const STATUS_LABEL: Record<OrderStatusValue, string> = {
  PENDING: "Pendente",
  PAID: "Pago",
  PREPARING: "Em preparação",
  SHIPPED: "Enviado",
  DELIVERED: "Entregue",
  REFUND_REQUESTED: "Reembolso solicitado",
  REFUNDED: "Reembolsado",
  FAILED: "Pagamento falhado",
  CANCELLED: "Cancelado",
};

/** Estados de um pedido ja pago, na ordem da entrega. */
export const PAID_FLOW = ["PAID", "PREPARING", "SHIPPED", "DELIVERED"] as const;

export const isPaidStatus = (s: string): s is (typeof PAID_FLOW)[number] => (PAID_FLOW as readonly string[]).includes(s);

/** Estados que ainda podem mudar (justificam atualizar em tempo real). */
export const isFinalStatus = (s: string) => s === "DELIVERED" || s === "FAILED" || s === "CANCELLED" || s === "REFUNDED";

/** Prazo para o cliente pedir reembolso, contado desde a entrega. */
export const REFUND_WINDOW_MS = 48 * 60 * 60 * 1000;

/** Estados de pedidos que ja foram pagos (inclui reembolsos). */
export const PAID_OR_REFUND = ["PAID", "PREPARING", "SHIPPED", "DELIVERED", "REFUND_REQUESTED", "REFUNDED"] as const;
