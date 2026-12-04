"use client";

import { cartCount, useCartItems } from "@/lib/cart-store";
import { useCartUI } from "./CartProvider";

export function CartButton() {
  const count = cartCount(useCartItems());
  const { openCart } = useCartUI();
  return (
    <button
      type="button"
      onClick={openCart}
      aria-label={count ? `Sacola, ${count} ${count === 1 ? "item" : "itens"}` : "Sacola"}
      className="relative p-2 text-ink"
    >
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 8h14l-1 12H6L5 8z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      {count > 0 && (
        <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-bold text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </button>
  );
}
