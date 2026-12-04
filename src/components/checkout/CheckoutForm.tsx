"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useState, useTransition } from "react";
import { placeOrder, previewDiscount } from "@/app/checkout/actions";
import { PROVINCIAS } from "@/lib/catalog";
import { cartSubtotal, updatePrices, useCartItems } from "@/lib/cart-store";
import { formatMT } from "@/lib/format";
import { btnPrimary, btnSecondary, inputClass } from "@/components/ui";

// Leaflet depende de `window`: so carrega no navegador.
const LocationPicker = dynamic(() => import("./LocationPicker"), {
  ssr: false,
  loading: () => <div className="h-[340px] animate-pulse rounded-lg border border-zinc-200 bg-ice" aria-label="A carregar mapa" />,
});

function Label({ text, hint, children }: { text: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
      {text}
      {children}
      {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

export function CheckoutForm({ defaultName }: { defaultName: string }) {
  const items = useCartItems();
  const [state, action, pending] = useActionState(placeOrder, undefined);
  const [metodo, setMetodo] = useState<"DOMICILIO" | "LEVANTAMENTO">("DOMICILIO");
  const [sameNumber, setSameNumber] = useState(true);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const subtotal = cartSubtotal(items);
  const [codeInput, setCodeInput] = useState("");
  const [discount, setDiscount] = useState<{ codigo: string; desconto: number; forSubtotal: number } | null>(null);
  const [discountError, setDiscountError] = useState<string>();
  const [checking, startCheck] = useTransition();
  const applied = discount && Math.abs(discount.forSubtotal - subtotal) < 0.005 ? discount : null;
  const total = Math.max(0, subtotal - (applied?.desconto ?? 0));

  // Se o servidor corrigiu precos, atualiza a sacola para o cliente ver o novo total.
  useEffect(() => {
    if (state?.prices) updatePrices(state.prices);
  }, [state]);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-lg border border-zinc-200 bg-ice p-10">
        <p className="text-muted">A sua sacola está vazia.</p>
        <Link href="/colecoes" className={btnPrimary}>Ver coleções</Link>
      </div>
    );
  }

  const cartPayload = JSON.stringify(
    items.map((i) => ({ productId: i.productId, tamanho: i.tamanho, cor: i.cor, quantidade: i.quantidade })),
  );
  function applyCode() {
    const code = codeInput.trim();
    if (!code) return;
    setDiscountError(undefined);
    startCheck(async () => {
      const r = await previewDiscount(cartPayload, code);
      if (r.ok) setDiscount({ codigo: r.codigo, desconto: r.desconto, forSubtotal: r.subtotal });
      else {
        setDiscount(null);
        setDiscountError(r.error);
      }
    });
  }

  const optionClass = (on: boolean) =>
    `flex cursor-pointer flex-col gap-1 rounded-lg border p-4 text-sm transition-colors ${on ? "border-ink bg-ice" : "border-zinc-300 bg-white"}`;

  return (
    <form action={action} className="grid gap-10 lg:grid-cols-[1fr_380px]">
      <input type="hidden" name="cart" value={cartPayload} />
      <input type="hidden" name="expectedTotal" value={total} />
      <input type="hidden" name="codigo" value={applied?.codigo ?? ""} />
      {metodo === "DOMICILIO" && pin && (
        <>
          <input type="hidden" name="latitude" value={pin.lat} />
          <input type="hidden" name="longitude" value={pin.lng} />
        </>
      )}

      <div className="flex flex-col gap-10">
        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-black">Contacto</h2>
          <Label text="Nome completo">
            <input name="nomeCliente" required minLength={3} maxLength={100} defaultValue={defaultName} autoComplete="name" className={inputClass} />
          </Label>
          <Label text="Telefone de contacto" hint="Usaremos este número para combinar a entrega.">
            <input name="telefone" type="tel" required inputMode="tel" placeholder="84 123 4567" autoComplete="tel" className={inputClass} />
          </Label>
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-black">Entrega</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={optionClass(metodo === "DOMICILIO")}>
              <span className="flex items-center gap-2 font-semibold text-ink">
                <input type="radio" name="metodoEntrega" value="DOMICILIO" checked={metodo === "DOMICILIO"} onChange={() => setMetodo("DOMICILIO")} className="accent-black" />
                Entrega ao domicílio
              </span>
              <span className="text-xs text-muted">Receba em casa.</span>
            </label>
            <label className={optionClass(metodo === "LEVANTAMENTO")}>
              <span className="flex items-center gap-2 font-semibold text-ink">
                <input type="radio" name="metodoEntrega" value="LEVANTAMENTO" checked={metodo === "LEVANTAMENTO"} onChange={() => setMetodo("LEVANTAMENTO")} className="accent-black" />
                Levantamento
              </span>
              <span className="text-xs text-muted">O local é combinado por telefone.</span>
            </label>
          </div>

          {metodo === "DOMICILIO" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Label text="Província">
                  <select name="provincia" required defaultValue="" className={inputClass}>
                    <option value="" disabled>Escolher...</option>
                    {PROVINCIAS.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </Label>
                <Label text="Cidade / Distrito">
                  <input name="cidade" required minLength={2} maxLength={100} placeholder="Ex.: Marracuene" className={inputClass} />
                </Label>
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-ink">Local exato no mapa</span>
                <LocationPicker value={pin} onChange={setPin} />
              </div>
              <Label text="Bairro e ponto de referência" hint="Obrigatório. Ajuda o estafeta a encontrar a morada.">
                <textarea name="endereco" required minLength={3} maxLength={300} rows={3} placeholder="Ex.: Bairro Polana Caniço, perto da escola..." className={inputClass} />
              </Label>
            </>
          )}
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-lg font-black">Pagamento M-Pesa</h2>
          <label className="flex items-center gap-3 text-sm text-ink">
            <input type="checkbox" checked={sameNumber} onChange={(e) => setSameNumber(e.target.checked)} className="h-4 w-4 accent-black" />
            Pagar com o mesmo número de contacto
          </label>
          {!sameNumber && (
            <Label text="Número M-Pesa" hint="Deve começar por 84 ou 85.">
              <input name="telefoneMpesa" type="tel" required inputMode="tel" placeholder="84 123 4567" className={inputClass} />
            </Label>
          )}
          <p className="text-xs text-muted">
            Ao confirmar, você recebe um pedido de pagamento no telemóvel. Introduza o PIN M-Pesa para concluir. O número tem de começar por 84 ou 85.
          </p>
        </section>
      </div>

      <aside className="h-fit rounded-lg border border-zinc-200 bg-ice p-6 lg:sticky lg:top-24">
        <h2 className="text-lg font-black">Resumo</h2>
        <ul className="mt-4 divide-y divide-zinc-200">
          {items.map((i) => (
            <li key={i.key} className="flex gap-3 py-3">
              <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded bg-zinc-100">
                <Image src={i.imagem} alt="" fill sizes="56px" className="object-cover" />
              </div>
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold text-ink">{i.nome}</p>
                <p className="text-xs text-muted">{i.tamanho} · {i.cor} · x{i.quantidade}</p>
              </div>
              <span className="text-sm font-semibold text-ink">{formatMT(i.preco * i.quantidade)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 flex flex-col gap-2 border-t border-zinc-200 pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatMT(subtotal)}</dd></div>
          {applied && (
            <div className="flex justify-between"><dt className="text-muted">Desconto ({applied.codigo})</dt><dd>−{formatMT(applied.desconto)}</dd></div>
          )}
          <div className="flex justify-between"><dt className="text-muted">Entrega</dt><dd className="text-muted">A combinar</dd></div>
          <div className="flex justify-between text-base font-black text-ink"><dt>Total</dt><dd>{formatMT(total)}</dd></div>
        </dl>

        <div className="mt-4 border-t border-zinc-200 pt-4">
          <label htmlFor="codeInput" className="text-sm font-medium text-ink">Código de desconto</label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="codeInput"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyCode();
                }
              }}
              maxLength={30}
              className={`${inputClass} min-w-0 flex-1 uppercase`}
            />
            <button type="button" onClick={applyCode} disabled={checking || !codeInput.trim()} className="rounded-lg border border-zinc-300 bg-white px-4 text-sm font-semibold text-ink hover:bg-ice disabled:opacity-60">
              {checking ? "..." : "Aplicar"}
            </button>
          </div>
          {discountError && <p role="alert" className="mt-2 text-xs font-medium text-ink">{discountError}</p>}
          {applied && <p className="mt-2 text-xs text-muted">Código {applied.codigo} aplicado.</p>}
        </div>

        {state?.error && (
          <p role="alert" className="mt-4 rounded-lg border border-ink bg-white p-3 text-sm font-medium text-ink">
            {state.error}
          </p>
        )}

        <button disabled={pending} className={`${btnPrimary} mt-5 w-full py-4`}>
          {pending ? "A enviar pedido de pagamento..." : `Pagar ${formatMT(total)}`}
        </button>
        <Link href="/colecoes" className={`${btnSecondary} mt-3 w-full`}>Continuar a comprar</Link>
      </aside>
    </form>
  );
}
