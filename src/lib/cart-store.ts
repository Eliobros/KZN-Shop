"use client";

import { useSyncExternalStore } from "react";

export type CartItem = {
  key: string; // productId|tamanho|cor
  productId: string;
  slug: string;
  nome: string;
  imagem: string;
  preco: number; // so para exibicao. O servidor volta a ler o preco no checkout.
  tamanho: string;
  cor: string;
  quantidade: number;
  max: number; // maximo por linha (estoque limitado)
};

const KEY = "kzn_cart_v1";
const EMPTY: CartItem[] = [];

let state: CartItem[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

const isStr = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length < 600;
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function parse(raw: string | null): CartItem[] {
  if (!raw) return EMPTY;
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return EMPTY;
    const out: CartItem[] = [];
    for (const i of data) {
      if (
        i &&
        isStr(i.key) && isStr(i.productId) && isStr(i.slug) && isStr(i.nome) && isStr(i.imagem) &&
        isStr(i.tamanho) && isStr(i.cor) && isNum(i.preco) && i.preco >= 0 &&
        Number.isInteger(i.max) && i.max >= 1 && Number.isInteger(i.quantidade) && i.quantidade >= 1
      ) {
        out.push({ ...i, quantidade: Math.min(i.quantidade, i.max) });
      }
    }
    return out.length ? out : EMPTY;
  } catch {
    return EMPTY;
  }
}

function load() {
  try {
    state = parse(localStorage.getItem(KEY));
  } catch {
    state = EMPTY;
  }
}

function emit() {
  listeners.forEach((l) => l());
}

function persist(next: CartItem[]) {
  state = next.length ? next : EMPTY;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Armazenamento indisponivel: a sacola fica so em memoria.
  }
  emit();
}

function subscribe(listener: () => void) {
  if (!loaded) {
    loaded = true;
    load();
    window.addEventListener("storage", (e) => {
      if (e.key === KEY || e.key === null) {
        load();
        emit();
      }
    });
  }
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useCartItems() {
  return useSyncExternalStore(subscribe, () => state, () => EMPTY);
}

export function addItem(item: Omit<CartItem, "key">, quantidade: number) {
  const key = `${item.productId}|${item.tamanho}|${item.cor}`;
  const existing = state.find((i) => i.key === key);
  if (existing) {
    persist(
      state.map((i) =>
        i.key === key ? { ...i, max: item.max, preco: item.preco, quantidade: Math.min(i.quantidade + quantidade, item.max) } : i,
      ),
    );
  } else {
    persist([...state, { ...item, key, quantidade: Math.min(quantidade, item.max) }]);
  }
}

export function setQuantity(key: string, quantidade: number) {
  persist(state.map((i) => (i.key === key ? { ...i, quantidade: Math.max(1, Math.min(quantidade, i.max)) } : i)));
}

export function removeItem(key: string) {
  persist(state.filter((i) => i.key !== key));
}

/** Atualiza precos na sacola com os valores atuais do servidor (por productId). */
export function updatePrices(prices: Record<string, number>) {
  persist(state.map((i) => (i.productId in prices ? { ...i, preco: prices[i.productId] } : i)));
}

export function clearCart() {
  persist(EMPTY);
}

export const cartCount = (items: CartItem[]) => items.reduce((n, i) => n + i.quantidade, 0);
export const cartSubtotal = (items: CartItem[]) => items.reduce((n, i) => n + i.preco * i.quantidade, 0);
