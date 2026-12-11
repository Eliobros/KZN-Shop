"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { clearCart } from "@/lib/cart-store";
import { formatMT } from "@/lib/format";
import { buildOrderWhatsappMessage, normalizeWhatsappNumber, whatsappUrl } from "@/lib/whatsapp";
import { btnPrimary, btnSecondary } from "@/components/ui";

type Status = "PENDING" | "PAID" | "PREPARING" | "FAILED" | "CANCELLED" | "SHIPPED" | "DELIVERED" | "REFUND_REQUESTED" | "REFUNDED";

type OrderView = {
  id: string;
  status: Status;
  error: string | null;
  total: number;
  referencia: string;
  telefoneMpesa: string;
  nomeCliente: string;
  telefone: string;
  referencePoint: string | null;
  latitude: number | null;
  longitude: number | null;
  metodoEntrega: "DOMICILIO" | "LEVANTAMENTO";
  local: string;
  items: { id: string; nome: string; tamanho: string; cor: string; quantidade: number; preco: number }[];
};

const POLL_MS = 5000;
const POLL_MAX_MS = 10 * 60 * 1000;
// So abre/mostra o WhatsApp para pedidos ja confirmados como pagos (nunca PENDING, FAILED ou CANCELLED).
const WHATSAPP_STATUSES: Status[] = ["PAID", "PREPARING", "SHIPPED", "DELIVERED"];
const STORE_WHATSAPP = normalizeWhatsappNumber(process.env.NEXT_PUBLIC_STORE_WHATSAPP);
const isPaid = (s: Status) => !["PENDING", "FAILED", "CANCELLED"].includes(s);

export function OrderTracker({ order }: { order: OrderView }) {
  const [status, setStatus] = useState<Status>(order.status);
  const [error, setError] = useState<string | null>(order.error);
  const [gaveUp, setGaveUp] = useState(false);
  const startedAt = useRef(0);

  useEffect(() => {
    if (status !== "PENDING") return;
    startedAt.current ||= Date.now();
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    async function tick() {
      try {
        const res = await fetch(`/api/pedidos/${order.id}/status`, { cache: "no-store" });
        if (res.ok) {
          const data = (await res.json()) as { status: Status; error: string | null };
          if (cancelled) return;
          if (data.status !== "PENDING") {
            setError(data.error);
            setStatus(data.status);
            return;
          }
        }
      } catch {
        // falha de rede: tenta de novo no proximo ciclo
      }
      if (cancelled) return;
      if (Date.now() - startedAt.current > POLL_MAX_MS) return setGaveUp(true);
      timer = setTimeout(tick, POLL_MS);
    }

    timer = setTimeout(tick, 2000);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [status, order.id]);

  // WhatsApp: link montado so com dados vindos do servidor e so quando o estado no banco ja e pago.
  const waUrl =
    STORE_WHATSAPP && WHATSAPP_STATUSES.includes(status)
      ? whatsappUrl(
          STORE_WHATSAPP,
          buildOrderWhatsappMessage({
            referencia: order.referencia,
            total: order.total,
            nomeCliente: order.nomeCliente,
            telefone: order.telefone,
            metodoEntrega: order.metodoEntrega,
            referencePoint: order.referencePoint,
            latitude: order.latitude,
            longitude: order.longitude,
            items: order.items,
          }),
        )
      : null;
  const waKey = `kzn_wa_opened_${order.id}`;

  // Abre o WhatsApp uma unica vez, quando o pedido esta PAID. sessionStorage evita reabrir ao recarregar.
  useEffect(() => {
    if (status !== "PAID" || !waUrl) return;
    try {
      if (sessionStorage.getItem(waKey)) return;
    } catch {
      return; // sem sessionStorage nao ha como garantir "uma vez": o botao continua disponivel
    }
    const w = window.open(waUrl, "_blank");
    if (w) {
      w.opener = null;
      try {
        sessionStorage.setItem(waKey, "1");
      } catch {
        // ignora
      }
    }
    // Se o navegador bloqueou o popup, nada e marcado e o botao abaixo serve de alternativa.
  }, [status, waUrl, waKey]);

  // Pedido pago: a sacola ja nao faz sentido.
  useEffect(() => {
    if (isPaid(status)) clearCart();
  }, [status]);

  return (
    <div className="flex flex-col gap-8">
      {status === "PENDING" && (
        <header>
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted">A aguardar pagamento</p>
          <h1 className="mt-2 text-3xl font-black">Confirme no seu telemóvel</h1>
          {gaveUp ? (
            <p className="mt-3 text-muted">
              Ainda não recebemos a confirmação. Se já pagou, o estado será atualizado automaticamente. Pode voltar a esta página mais tarde em &quot;A minha conta&quot;.
            </p>
          ) : (
            <p className="mt-3 text-muted">
              Enviámos um pedido de pagamento M-Pesa para <strong className="text-ink">{order.telefoneMpesa}</strong>. Introduza o PIN para concluir. Esta página atualiza sozinha.
            </p>
          )}
          {!gaveUp && (
            <div className="mt-5 h-1 w-full overflow-hidden rounded bg-zinc-200" aria-hidden>
              <div className="h-full w-1/3 animate-pulse rounded bg-ink" />
            </div>
          )}
        </header>
      )}

      {isPaid(status) && (
        <header>
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted">Pagamento confirmado</p>
          <h1 className="mt-2 text-3xl font-black">Obrigado pela compra!</h1>
          <p className="mt-3 text-muted">
            {order.metodoEntrega === "DOMICILIO"
              ? "Vamos contactá-lo por telefone para combinar a entrega."
              : "Vamos contactá-lo por telefone para combinar o levantamento."}
          </p>
        </header>
      )}

      {isPaid(status) && (
        <a href={`/api/pedidos/${order.id}/recibo`} className={`${btnSecondary} w-full py-4`}>
          Baixar recibo (PDF)
        </a>
      )}

      {waUrl && (
        <section className="rounded-lg border border-ink p-5">
          <p className="text-sm text-muted">
            Envie o resumo do pedido e a sua localização à loja pelo WhatsApp para agilizar a entrega.
          </p>
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              try {
                sessionStorage.setItem(waKey, "1");
              } catch {
                // ignora
              }
            }}
            className={`${btnPrimary} mt-4 w-full gap-2 py-4`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.7-5.4A8.4 8.4 0 1 1 21 11.5z" />
            </svg>
            Enviar resumo e localização no WhatsApp
          </a>
          {status === "PAID" && <p className="mt-2 text-xs text-muted">Se o WhatsApp não abriu sozinho, toque no botão.</p>}
        </section>
      )}

      {(status === "FAILED" || status === "CANCELLED") && (
        <header>
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted">Pagamento não concluído</p>
          <h1 className="mt-2 text-3xl font-black">Não foi possível concluir o pagamento</h1>
          <p className="mt-3 text-muted">{error ?? "O pagamento foi cancelado."} A sua sacola foi mantida.</p>
          <Link href="/checkout" className={`${btnPrimary} mt-5`}>Tentar novamente</Link>
        </header>
      )}

      <section className="rounded-lg border border-zinc-200 bg-ice p-6">
        <p className="text-xs text-muted">Referência {order.referencia}</p>
        <ul className="mt-4 divide-y divide-zinc-200">
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4 py-3 text-sm">
              <div>
                <p className="font-semibold text-ink">{i.nome}</p>
                <p className="text-xs text-muted">{i.tamanho} · {i.cor} · x{i.quantidade}</p>
              </div>
              <span className="font-semibold text-ink">{formatMT(i.preco * i.quantidade)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex justify-between border-t border-zinc-200 pt-4 text-base font-black text-ink">
          <span>Total</span>
          <span>{formatMT(order.total)}</span>
        </div>
        <p className="mt-4 text-xs text-muted">
          {order.metodoEntrega === "DOMICILIO" ? `Entrega: ${order.local}` : "Levantamento (local a combinar)"}
        </p>
      </section>

      <div>
        <Link href="/colecoes" className={btnSecondary}>Continuar a comprar</Link>
      </div>
    </div>
  );
}
