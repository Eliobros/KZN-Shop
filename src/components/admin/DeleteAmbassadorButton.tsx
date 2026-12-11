"use client";

export function DeleteAmbassadorButton({ id, action }: { id: string; action: (formData: FormData) => Promise<void> }) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm("Eliminar esta foto do site?")) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="text-xs font-medium text-muted underline hover:text-ink">Eliminar</button>
    </form>
  );
}
