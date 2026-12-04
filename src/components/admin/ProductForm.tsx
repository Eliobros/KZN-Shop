"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveProduct } from "@/app/admin/produtos/actions";
import { CATEGORIAS, COLECOES, CORES, TAMANHOS } from "@/lib/catalog";
import { slugify } from "@/lib/format";
import { btnPrimary, btnSecondary, inputClass } from "@/components/ui";
import { ImageUploader } from "./ImageUploader";
import { TagSelect } from "./TagSelect";

export type ProductFormValues = {
  id: string;
  nome: string;
  slug: string;
  preco: number;
  categoria: string;
  colecao: string;
  imagemPrincipal: string;
  galeria: string[];
  tamanhos: string[];
  cores: string[];
  tecido: string | null;
  descricaoCurta: string;
  descricao: string;
  estoque: number;
  ativo: boolean;
};

function Label({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
      {text}
      {children}
    </label>
  );
}

export function ProductForm({ product }: { product?: ProductFormValues }) {
  const [state, action, pending] = useActionState(saveProduct, undefined);
  const [nome, setNome] = useState(product?.nome ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(product));

  return (
    <form action={action} className="flex flex-col gap-8">
      {product && <input type="hidden" name="id" value={product.id} />}

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-black">Informação</h2>
        <Label text="Nome">
          <input
            name="nome"
            required
            maxLength={120}
            value={nome}
            onChange={(e) => {
              setNome(e.target.value);
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
            className={inputClass}
          />
        </Label>
        <Label text="Slug (endereço do produto)">
          <input
            name="slug"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
            className={inputClass}
          />
        </Label>
        <div className="grid gap-4 sm:grid-cols-2">
          <Label text="Categoria">
            <select name="categoria" required defaultValue={product?.categoria ?? ""} className={inputClass}>
              <option value="" disabled>Escolher...</option>
              {CATEGORIAS.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </Label>
          <Label text="Coleção">
            <select name="colecao" required defaultValue={product?.colecao ?? ""} className={inputClass}>
              <option value="" disabled>Escolher...</option>
              {COLECOES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </Label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Label text="Preço (MT)">
            <input name="preco" required inputMode="decimal" defaultValue={product?.preco ?? ""} className={inputClass} />
          </Label>
          <Label text="Estoque">
            <input
              name="estoque"
              type="number"
              min={0}
              step={1}
              required
              defaultValue={product?.estoque ?? 10}
              className={inputClass}
            />
          </Label>
        </div>
        <Label text="Tecido (opcional)">
          <input name="tecido" maxLength={100} defaultValue={product?.tecido ?? ""} placeholder="Ex.: 100% Algodão, Malha Peruana" className={inputClass} />
        </Label>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-black">Variantes</h2>
        <TagSelect name="tamanhos" label="Tamanhos" options={TAMANHOS} initial={product?.tamanhos} allowCustom />
        <TagSelect name="cores" label="Cores" options={CORES} initial={product?.cores} allowCustom />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-black">Descrição</h2>
        <Label text="Descrição curta (cards do catálogo)">
          <input name="descricaoCurta" required maxLength={200} defaultValue={product?.descricaoCurta} className={inputClass} />
        </Label>
        <Label text="Descrição completa (página do produto)">
          <textarea name="descricao" required rows={6} maxLength={5000} defaultValue={product?.descricao} className={inputClass} />
        </Label>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-black">Imagens</h2>
        <ImageUploader name="imagemPrincipal" label="Imagem principal" initial={product ? [product.imagemPrincipal] : []} />
        <ImageUploader name="galeria" label="Galeria" multiple initial={product?.galeria} />
      </section>

      <label className="flex items-center gap-3 text-sm font-medium text-ink">
        <input type="checkbox" name="ativo" defaultChecked={product?.ativo ?? true} className="h-4 w-4 accent-black" />
        Produto ativo (visível na loja)
      </label>

      {state?.error && (
        <p role="alert" className="rounded-lg border border-ink p-3 text-sm font-medium text-ink">
          {state.error}
        </p>
      )}

      <div className="flex gap-3">
        <button disabled={pending} className={btnPrimary}>
          {pending ? "A guardar..." : product ? "Guardar alterações" : "Criar produto"}
        </button>
        <Link href="/admin/produtos" className={btnSecondary}>Cancelar</Link>
      </div>
    </form>
  );
}
