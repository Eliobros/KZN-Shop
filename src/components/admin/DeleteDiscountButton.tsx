"use client";

import { deleteDiscount } from "@/app/admin/descontos/actions";

export function DeleteDiscountButton({ id, codigo }: { id: string; codigo: string }) {
  return (
    <form
      action={deleteDiscount}
      onSubmit={(e) => {
        if (!confirm(`Eliminar o código ${codigo}?`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="text-sm font-medium text-muted underline hover:text-ink">Eliminar</button>
    </form>
  );
}
