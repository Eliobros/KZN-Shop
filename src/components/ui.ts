const base =
  "inline-flex items-center justify-center rounded-lg px-6 py-3 text-sm font-semibold transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

/** Botao primario: preto solido, texto branco. */
export const btnPrimary = `${base} bg-ink text-white hover:bg-ink-hover`;

/** Botao secundario: branco, texto preto, borda cinza clara. */
export const btnSecondary = `${base} border border-zinc-300 bg-white text-ink-soft hover:bg-ice`;

export const inputClass =
  "rounded-lg border border-zinc-300 bg-white px-3 py-2.5 font-normal text-ink-soft placeholder:text-zinc-400 focus:border-ink focus:outline-none";
