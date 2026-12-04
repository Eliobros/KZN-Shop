"use client";

import { useActionState } from "react";
import { approveRefund, rejectRefund } from "@/app/admin/pedidos/actions";
import { inputClass } from "@/components/ui";

type Props = {
  id: string;
  reason: string;
  photos: string[];
  video: string | null;
  requestedAt: string;
  total: string;
};

function Feedback({ state }: { state: { error?: string; ok?: boolean; warning?: string } | undefined }) {
  if (state?.error) return <p role="alert" className="text-xs font-medium text-ink">{state.error}</p>;
  if (state?.warning) return <p role="alert" className="text-xs font-medium text-ink">{state.warning}</p>;
  if (state?.ok) return <p className="text-xs text-muted">Concluído.</p>;
  return null;
}

export function RefundReviewPanel({ id, reason, photos, video, requestedAt, total }: Props) {
  const [approveState, approveAction, approving] = useActionState(approveRefund, undefined);
  const [rejectState, rejectAction, rejecting] = useActionState(rejectRefund, undefined);
  const busy = approving || rejecting;

  return (
    <div className="flex flex-col gap-6 rounded-lg border border-ink bg-white p-5">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-black uppercase tracking-wider text-ink">Análise de reembolso</h3>
        <p className="text-xs text-muted">Pedido em {requestedAt} · valor {total}</p>
      </header>

      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Motivo do cliente</p>
        <p className="mt-1 max-w-2xl whitespace-pre-line text-sm text-ink-soft">{reason}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Fotos</p>
          <div className="mt-2 flex gap-3">
            {photos.map((u, i) => (
              <a key={u} href={u} target="_blank" rel="noopener noreferrer" aria-label={`Abrir foto ${i + 1} em tamanho real`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u} alt={`Prova ${i + 1}`} loading="lazy" className="h-40 w-32 rounded-lg border border-zinc-200 object-cover" />
              </a>
            ))}
          </div>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Vídeo</p>
          {video ? (
            <video src={video} controls preload="metadata" className="mt-2 max-h-64 w-full max-w-md rounded-lg border border-zinc-200 bg-black" />
          ) : (
            <p className="mt-2 text-sm text-muted">Sem vídeo.</p>
          )}
        </div>
      </div>

      <div className="grid gap-6 border-t border-zinc-200 pt-5 md:grid-cols-2">
        <form action={approveAction} className="flex flex-col gap-2">
          <input type="hidden" name="id" value={id} />
          <label className="text-sm font-semibold text-ink" htmlFor={`note-${id}`}>Aprovar reembolso</label>
          <input
            id={`note-${id}`}
            name="note"
            required
            minLength={4}
            maxLength={200}
            placeholder="ID da transação M-Pesa do reembolso"
            className={inputClass}
          />
          <p className="text-xs text-muted">Faça primeiro o reembolso por M-Pesa. Os itens voltam ao estoque e o cliente recebe o comprovativo por e-mail.</p>
          <button disabled={busy} className="self-start rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-hover disabled:opacity-60">
            {approving ? "A aprovar..." : "Aprovar reembolso"}
          </button>
          <Feedback state={approveState} />
        </form>

        <form
          action={rejectAction}
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            if (!confirm("Recusar este reembolso? O cliente será avisado por e-mail.")) e.preventDefault();
          }}
        >
          <input type="hidden" name="id" value={id} />
          <label className="text-sm font-semibold text-ink" htmlFor={`reason-${id}`}>Recusar reembolso</label>
          <textarea
            id={`reason-${id}`}
            name="reason"
            required
            minLength={5}
            maxLength={1000}
            rows={3}
            placeholder="Motivo da recusa (será enviado ao cliente)"
            className={inputClass}
          />
          <button disabled={busy} className="self-start rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:bg-ice disabled:opacity-60">
            {rejecting ? "A recusar..." : "Recusar reembolso"}
          </button>
          <Feedback state={rejectState} />
        </form>
      </div>
    </div>
  );
}
