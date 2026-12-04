"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveDiscount } from "@/app/admin/descontos/actions";
import { btnPrimary, btnSecondary, inputClass } from "@/components/ui";

export type DiscountFormValues = {
  id: string;
  codigo: string;
  descricao: string;
  tipo: "PERCENTAGEM" | "VALOR_FIXO";
  valor: number;
  minimoCompra: number;
  inicio: string; // YYYY-MM-DD
  fim: string;
  limiteUsos: number | null;
  ativo: boolean;
};

function Label({ text, hint, children }: { text: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
      {text}
      {children}
      {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

export function DiscountForm({ discount }: { discount?: DiscountFormValues }) {
  const [state, action, pending] = useActionState(saveDiscount, undefined);
  return (
    <form action={action} className="flex flex-col gap-5">
      {discount && <input type="hidden" name="id" value={discount.id} />}
      <Label text="Código" hint="Em maiúsculas, sem espaços. Ex.: BLACKFRIDAY">
        <input name="codigo" required maxLength={30} defaultValue={discount?.codigo} className={`${inputClass} uppercase`} />
      </Label>
      <Label text="Campanha">
        <input name="descricao" required maxLength={100} defaultValue={discount?.descricao} placeholder="Ex.: Black Friday 2026" className={inputClass} />
      </Label>
      <div className="grid gap-4 sm:grid-cols-2">
        <Label text="Tipo">
          <select name="tipo" required defaultValue={discount?.tipo ?? "PERCENTAGEM"} className={inputClass}>
            <option value="PERCENTAGEM">Percentagem (%)</option>
            <option value="VALOR_FIXO">Valor fixo (MT)</option>
          </select>
        </Label>
        <Label text="Valor" hint="% (máx. 90) ou MT, conforme o tipo.">
          <input name="valor" required inputMode="decimal" defaultValue={discount?.valor} className={inputClass} />
        </Label>
      </div>
      <Label text="Compra mínima (MT)" hint="Deixe 0 para não exigir mínimo.">
        <input name="minimoCompra" inputMode="decimal" defaultValue={discount?.minimoCompra ?? 0} className={inputClass} />
      </Label>
      <div className="grid gap-4 sm:grid-cols-2">
        <Label text="Válido desde (opcional)">
          <input name="inicio" type="date" defaultValue={discount?.inicio} className={inputClass} />
        </Label>
        <Label text="Válido até (opcional)">
          <input name="fim" type="date" defaultValue={discount?.fim} className={inputClass} />
        </Label>
      </div>
      <Label text="Limite de utilizações (opcional)" hint="Deixe vazio para ilimitado.">
        <input name="limiteUsos" type="number" min={1} step={1} defaultValue={discount?.limiteUsos ?? ""} className={inputClass} />
      </Label>
      <label className="flex items-center gap-3 text-sm font-medium text-ink">
        <input type="checkbox" name="ativo" defaultChecked={discount?.ativo ?? true} className="h-4 w-4 accent-black" />
        Código ativo
      </label>

      {state?.error && (
        <p role="alert" className="rounded-lg border border-ink p-3 text-sm font-medium text-ink">{state.error}</p>
      )}
      <div className="flex gap-3">
        <button disabled={pending} className={btnPrimary}>{pending ? "A guardar..." : discount ? "Guardar alterações" : "Criar código"}</button>
        <Link href="/admin/descontos" className={btnSecondary}>Cancelar</Link>
      </div>
    </form>
  );
}
