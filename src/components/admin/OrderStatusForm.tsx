"use client";

import { useActionState } from "react";
import { updateOrderStatus } from "@/app/admin/pedidos/actions";
import { PAID_FLOW, STATUS_LABEL } from "@/lib/order-status";
import { inputClass } from "@/components/ui";

export function OrderStatusForm({ id, status }: { id: string; status: string }) {
  const [state, action, pending] = useActionState(updateOrderStatus, undefined);
  return (
    <form action={action} className="flex flex-col gap-1.5">
      <input type="hidden" name="id" value={id} />
      <div className="flex gap-2">
        <select name="status" defaultValue={status} className={`${inputClass} py-1.5 text-sm`} aria-label="Estado da entrega">
          {PAID_FLOW.map((s) => (
            <option key={s} value={s}>{STATUS_LABEL[s]}</option>
          ))}
        </select>
        <button disabled={pending} className="rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-white hover:bg-ink-hover disabled:opacity-60">
          {pending ? "..." : "Guardar"}
        </button>
      </div>
      {state?.error && <p role="alert" className="text-xs font-medium text-ink">{state.error}</p>}
      {state?.ok && <p className="text-xs text-muted">Guardado.</p>}
    </form>
  );
}
