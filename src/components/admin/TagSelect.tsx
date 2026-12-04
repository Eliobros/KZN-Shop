"use client";

import { useState } from "react";
import { inputClass } from "@/components/ui";

type Props = {
  name: string;
  label: string;
  options: readonly string[];
  initial?: string[];
  allowCustom?: boolean;
};

export function TagSelect({ name, label, options, initial = [], allowCustom = false }: Props) {
  const [selected, setSelected] = useState<string[]>(initial);
  const [extra, setExtra] = useState<string[]>(initial.filter((v) => !options.includes(v)));
  const [draft, setDraft] = useState("");

  const all = [...options, ...extra];
  const toggle = (v: string) =>
    setSelected((prev) => (prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]));

  function addCustom() {
    const v = draft.trim().slice(0, 30);
    if (!v) return;
    const existing = all.find((o) => o.toLowerCase() === v.toLowerCase());
    if (existing) {
      setSelected((prev) => (prev.includes(existing) ? prev : [...prev, existing]));
    } else {
      setExtra((prev) => [...prev, v]);
      setSelected((prev) => [...prev, v]);
    }
    setDraft("");
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-medium text-ink">{label}</legend>
      {selected.map((v) => (
        <input key={v} type="hidden" name={name} value={v} />
      ))}
      <div className="flex flex-wrap gap-2">
        {all.map((v) => {
          const on = selected.includes(v);
          return (
            <button
              key={v}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(v)}
              className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
                on ? "border-ink bg-ink text-white" : "border-zinc-300 bg-white text-ink-soft hover:bg-ice"
              }`}
            >
              {v}
            </button>
          );
        })}
      </div>
      {allowCustom && (
        <div className="flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustom();
              }
            }}
            placeholder="Outra cor..."
            maxLength={30}
            className={`${inputClass} flex-1`}
          />
          <button type="button" onClick={addCustom} className="rounded-lg border border-zinc-300 px-4 text-sm font-semibold">
            Adicionar
          </button>
        </div>
      )}
    </fieldset>
  );
}
