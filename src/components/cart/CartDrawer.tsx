"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { cartCount, cartSubtotal, removeItem, setQuantity, useCartItems } from "@/lib/cart-store";
import { formatMT } from "@/lib/format";
import { btnPrimary, btnSecondary } from "@/components/ui";
import { useCartUI } from "./CartProvider";

export function CartDrawer() {
  const { open, closeCart } = useCartUI();
  const items = useCartItems();
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeCart();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, closeCart]);

  if (!open) return null;

  const count = cartCount(items);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Sacola de compras">
      <button aria-label="Fechar sacola" onClick={closeCart} className="absolute inset-0 bg-black/40" />
      <aside className="relative flex h-full w-full max-w-md flex-col bg-white">
        <header className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <h2 className="text-lg font-black">Sacola{count > 0 && ` (${count})`}</h2>
          <button ref={closeBtn} type="button" aria-label="Fechar sacola" onClick={closeCart} className="p-2 text-ink">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <p className="text-muted">A sua sacola está vazia.</p>
            <Link href="/colecoes" onClick={closeCart} className={btnSecondary}>Ver coleções</Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-zinc-200 overflow-y-auto px-6">
              {items.map((i) => (
                <li key={i.key} className="flex gap-4 py-5">
                  <Link href={`/produto/${i.slug}`} onClick={closeCart} className="relative h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
                    <Image src={i.imagem} alt="" fill sizes="80px" className="object-cover" />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex justify-between gap-2">
                      <Link href={`/produto/${i.slug}`} onClick={closeCart} className="text-sm font-semibold text-ink">
                        {i.nome}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(i.key)}
                        aria-label={`Remover ${i.nome}`}
                        className="text-xs text-muted underline hover:text-ink"
                      >
                        Remover
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-muted">Tamanho {i.tamanho} · {i.cor}</p>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center rounded-lg border border-zinc-300">
                        <button
                          type="button"
                          aria-label="Diminuir quantidade"
                          disabled={i.quantidade <= 1}
                          onClick={() => setQuantity(i.key, i.quantidade - 1)}
                          className="h-8 w-8 text-ink disabled:text-zinc-300"
                        >
                          −
                        </button>
                        <span className="w-8 text-center text-sm" aria-live="polite">{i.quantidade}</span>
                        <button
                          type="button"
                          aria-label="Aumentar quantidade"
                          disabled={i.quantidade >= i.max}
                          onClick={() => setQuantity(i.key, i.quantidade + 1)}
                          className="h-8 w-8 text-ink disabled:text-zinc-300"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-ink">{formatMT(i.preco * i.quantidade)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <footer className="flex flex-col gap-3 border-t border-zinc-200 bg-ice px-6 py-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted">Subtotal</span>
                <span className="text-lg font-black text-ink">{formatMT(cartSubtotal(items))}</span>
              </div>
              <p className="text-xs text-muted">Códigos de desconto e confirmação do pagamento no checkout.</p>
              <Link href="/checkout" onClick={closeCart} className={btnPrimary}>Finalizar compra</Link>
              <button type="button" onClick={closeCart} className={btnSecondary}>Continuar a comprar</button>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
