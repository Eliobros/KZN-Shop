"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { CartDrawer } from "./CartDrawer";

type CartUI = { open: boolean; openCart: () => void; closeCart: () => void };

const Ctx = createContext<CartUI | null>(null);

export function useCartUI() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCartUI fora do CartProvider");
  return v;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const openCart = useCallback(() => setOpen(true), []);
  const closeCart = useCallback(() => setOpen(false), []);
  const value = useMemo(() => ({ open, openCart, closeCart }), [open, openCart, closeCart]);
  return (
    <Ctx.Provider value={value}>
      {children}
      <CartDrawer />
    </Ctx.Provider>
  );
}
