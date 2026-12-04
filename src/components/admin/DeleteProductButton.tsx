"use client";

import { deleteProduct } from "@/app/admin/produtos/actions";

export function DeleteProductButton({ id, nome }: { id: string; nome: string }) {
  return (
    <form
      action={deleteProduct}
      onSubmit={(e) => {
        if (!confirm(`Eliminar "${nome}"? Esta ação não pode ser desfeita.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="text-sm font-medium text-muted underline hover:text-ink">Eliminar</button>
    </form>
  );
}
