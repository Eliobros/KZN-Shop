"use client";

import { useState } from "react";
import { addItem } from "@/lib/cart-store";
import { useCartUI } from "@/components/cart/CartProvider";
import { btnPrimary } from "@/components/ui";

export type AddToCartProduct = {
  id: string;
  slug: string;
  nome: string;
  imagem: string;
  preco: number;
  tamanhos: string[];
  cores: string[];
  estoque: number;
};

const MAX_PER_LINE = 10;

function Option({ on, disabled, onClick, children }: { on: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={`min-w-12 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-40 ${
        on ? "border-ink bg-ink text-white" : "border-zinc-300 bg-white text-ink-soft hover:border-ink"
      }`}
    >
      {children}
    </button>
  );
}

export function AddToCart({ product }: { product: AddToCartProduct }) {
  const { openCart } = useCartUI();
  const [tamanho, setTamanho] = useState(product.tamanhos.length === 1 ? product.tamanhos[0] : "");
  const [cor, setCor] = useState(product.cores.length === 1 ? product.cores[0] : "");
  const [quantidade, setQuantidade] = useState(1);
  const [error, setError] = useState<string>();

  const max = Math.min(product.estoque, MAX_PER_LINE);
  const soldOut = max <= 0;

  function add() {
    if (!tamanho) return setError("Escolha o tamanho.");
    if (!cor) return setError("Escolha a cor.");
    setError(undefined);
    addItem(
      { productId: product.id, slug: product.slug, nome: product.nome, imagem: product.imagem, preco: product.preco, tamanho, cor, quantidade, max },
      quantidade,
    );
    setQuantidade(1);
    openCart();
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="mb-2 text-sm font-semibold text-ink">Tamanho{tamanho && <span className="font-normal text-muted"> · {tamanho}</span>}</p>
        <div className="flex flex-wrap gap-2">
          {product.tamanhos.map((t) => (
            <Option key={t} on={tamanho === t} disabled={soldOut} onClick={() => setTamanho(t)}>{t}</Option>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-ink">Cor{cor && <span className="font-normal text-muted"> · {cor}</span>}</p>
        <div className="flex flex-wrap gap-2">
          {product.cores.map((c) => (
            <Option key={c} on={cor === c} disabled={soldOut} onClick={() => setCor(c)}>{c}</Option>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-ink">Quantidade</p>
        <div className="inline-flex items-center rounded-lg border border-zinc-300">
          <button
            type="button"
            aria-label="Diminuir quantidade"
            disabled={soldOut || quantidade <= 1}
            onClick={() => setQuantidade((q) => q - 1)}
            className="h-11 w-11 text-lg text-ink disabled:text-zinc-300"
          >
            −
          </button>
          <span className="w-10 text-center font-semibold" aria-live="polite">{quantidade}</span>
          <button
            type="button"
            aria-label="Aumentar quantidade"
            disabled={soldOut || quantidade >= max}
            onClick={() => setQuantidade((q) => q + 1)}
            className="h-11 w-11 text-lg text-ink disabled:text-zinc-300"
          >
            +
          </button>
        </div>
        {!soldOut && product.estoque <= 5 && <p className="mt-2 text-xs text-muted">Restam apenas {product.estoque} em estoque.</p>}
      </div>

      {error && <p role="alert" className="text-sm font-medium text-ink">{error}</p>}

      <button type="button" onClick={add} disabled={soldOut} className={`${btnPrimary} w-full py-4`}>
        {soldOut ? "Esgotado" : "Adicionar à sacola"}
      </button>
    </div>
  );
}
