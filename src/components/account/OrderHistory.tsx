"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { btnSecondary } from "@/components/ui";
import { formatMT } from "@/lib/format";
import { PAID_FLOW, REFUND_WINDOW_MS, STATUS_LABEL, isFinalStatus, type OrderStatusValue } from "@/lib/order-status";
import type { OrderViewData } from "@/lib/orders-view";
import { RefundForm } from "./RefundForm";

const POLL_MS = 15_000;

function Progress({ status }: { status: OrderStatusValue }) {
  const current = PAID_FLOW.indexOf(status as (typeof PAID_FLOW)[number]);
  if (current < 0) return null;
  return (
    <ol className="mt-4 grid grid-cols-4 gap-1" aria-label="Progresso do pedido">
      {PAID_FLOW.map((s, i) => (
        <li key={s} className="flex flex-col gap-1.5">
          <span className={`h-1 rounded ${i <= current ? "bg-ink" : "bg-zinc-200"}`} />
          <span className={`text-[11px] ${i <= current ? "font-semibold text-ink" : "text-muted"}`}>{STATUS_LABEL[s]}</span>
        </li>
      ))}
    </ol>
  );
}

function Badge({ status }: { status: OrderStatusValue }) {
  const solid = status === "DELIVERED" || status === "SHIPPED" || status === "REFUNDED";
  const faded = status === "FAILED" || status === "CANCELLED";
  return (
    <span
      className={`rounded px-2 py-1 text-[11px] font-bold uppercase tracking-wider ${
        solid ? "bg-ink text-white" : faded ? "border border-zinc-300 text-muted" : "border border-ink text-ink"
      }`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

function RefundSection({ order, now, onDone }: { order: OrderViewData; now: number; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const { status } = order;

  if (status === "REFUND_REQUESTED") {
    return <p className="mt-4 rounded-lg border border-zinc-200 bg-ice p-3 text-xs text-ink-soft">Pedido de reembolso em análise. Avisaremos por e-mail.</p>;
  }
  if (status === "REFUNDED") {
    return (
      <p className="mt-4 rounded-lg border border-zinc-200 bg-ice p-3 text-xs text-ink-soft">
        Reembolso aprovado e enviado por M-Pesa.
        {order.refundAdminNote && <> ID da transação: <strong className="text-ink">{order.refundAdminNote}</strong></>}
      </p>
    );
  }
  if (status !== "DELIVERED") return null;

  if (order.refundRequested) {
    return (
      <p className="mt-4 rounded-lg border border-zinc-200 bg-ice p-3 text-xs text-ink-soft">
        O seu pedido de reembolso foi recusado.
        {order.refundRejectionReason && <> Motivo: <span className="whitespace-pre-line text-ink">{order.refundRejectionReason}</span></>}
      </p>
    );
  }

  const deadlineMs = order.deliveredAtMs != null ? order.deliveredAtMs + REFUND_WINDOW_MS : null;
  const eligible = deadlineMs != null && now <= deadlineMs;

  return (
    <div className="mt-4">
      {eligible ? (
        <>
          <p className="mb-2 text-xs text-muted">Pode pedir reembolso até <strong className="text-ink">{order.refundDeadline}</strong>.</p>
          {!open && (
            <button type="button" onClick={() => setOpen(true)} className={btnSecondary}>Solicitar reembolso</button>
          )}
          {open && <RefundForm orderId={order.id} onCancel={() => setOpen(false)} onDone={() => { setOpen(false); onDone(); }} />}
        </>
      ) : (
        <>
          <button type="button" disabled className={`${btnSecondary} cursor-not-allowed`}>Solicitar reembolso</button>
          <p className="mt-2 text-xs text-muted">
            {order.refundDeadline
              ? `O prazo de 48 horas para pedir reembolso encerrou em ${order.refundDeadline}.`
              : "Não é possível pedir reembolso desta encomenda."}
          </p>
        </>
      )}
    </div>
  );
}

export function OrderHistory({ initial, serverNow }: { initial: OrderViewData[]; serverNow: number }) {
  const [orders, setOrders] = useState(initial);
  const [now, setNow] = useState(serverNow);
  const live = orders.some((o) => !isFinalStatus(o.status));
  const hasOpenWindow = orders.some((o) => o.status === "DELIVERED" && !o.refundRequested && o.deliveredAtMs != null && now <= o.deliveredAtMs + REFUND_WINDOW_MS);

  const refresh = useCallback(async () => {
    if (document.visibilityState === "hidden") return;
    try {
      const res = await fetch("/api/pedidos", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { orders: OrderViewData[]; now: number };
      setOrders(data.orders);
      setNow(data.now);
    } catch {
      // tenta no proximo ciclo
    }
  }, []);

  useEffect(() => {
    if (!live) return;
    const id = setInterval(refresh, POLL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [live, refresh]);

  // Mantem o relogio do prazo de 48 h atualizado enquanto houver prazo a decorrer.
  useEffect(() => {
    if (!hasOpenWindow) return;
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [hasOpenWindow]);

  if (orders.length === 0) {
    return (
      <p className="rounded-lg border border-zinc-200 bg-ice p-6 text-sm text-muted">
        Ainda não fez nenhum pedido. <Link href="/colecoes" className="font-medium text-ink underline">Ver coleções</Link>
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {orders.map((o) => (
        <li key={o.id} className="rounded-lg border border-zinc-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-ink">{o.referencia}</p>
              <p className="text-xs text-muted">{o.criadoEm}</p>
            </div>
            <Badge status={o.status} />
          </div>

          <ul className="mt-4 divide-y divide-zinc-100">
            {o.items.map((i) => (
              <li key={i.id} className="flex gap-3 py-3">
                <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded bg-zinc-100">
                  <Image src={i.imagem} alt="" fill sizes="56px" className="object-cover" />
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="font-semibold text-ink">{i.nome}</p>
                  <p className="text-xs text-muted">Tamanho {i.tamanho} · {i.cor} · x{i.quantidade}</p>
                </div>
                <span className="text-sm font-semibold text-ink">{formatMT(i.preco * i.quantidade)}</span>
              </li>
            ))}
          </ul>

          <Progress status={o.status} />
          <RefundSection order={o} now={now} onDone={refresh} />

          <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-zinc-100 pt-4">
            <div className="text-xs text-muted">
              <p>{o.metodoEntrega === "DOMICILIO" ? `Entrega: ${o.local}` : "Levantamento (local a combinar)"}</p>
              {o.desconto > 0 && <p>Desconto {o.codigoDesconto ? `(${o.codigoDesconto})` : ""}: −{formatMT(o.desconto)}</p>}
              {o.erro && <p>{o.erro}</p>}
            </div>
            <div className="text-right">
              <p className="text-base font-black text-ink">{formatMT(o.total)}</p>
              {!["PENDING", "FAILED", "CANCELLED"].includes(o.status) && (
                <a href={`/api/pedidos/${o.id}/recibo`} className="text-xs font-medium text-ink underline">Baixar recibo (PDF)</a>
              )}
              {o.status === "PENDING" && (
                <Link href={`/pedido/${o.id}`} className="text-xs font-medium text-ink underline">Ver pagamento</Link>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
