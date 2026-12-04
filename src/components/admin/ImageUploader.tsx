"use client";

import { useRef, useState } from "react";
import { uploadImage } from "@/lib/upload-client";
import { btnSecondary } from "@/components/ui";

type Props = {
  name: string;
  label: string;
  multiple?: boolean;
  initial?: string[];
};

export function ImageUploader({ name, label, multiple = false, initial = [] }: Props) {
  const [urls, setUrls] = useState<string[]>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const input = useRef<HTMLInputElement>(null);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError(undefined);
    const uploaded: string[] = [];
    const errors: string[] = [];
    for (const file of Array.from(files)) {
      try {
        uploaded.push(await uploadImage(file));
      } catch (e) {
        errors.push(e instanceof Error ? e.message : "Falha no envio.");
      }
    }
    if (uploaded.length) setUrls((prev) => (multiple ? [...prev, ...uploaded] : [uploaded[0]]));
    if (errors.length) setError(errors.join(" "));
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-ink">{label}</span>

      {urls.map((u) => (
        <input key={u} type="hidden" name={name} value={u} />
      ))}

      {urls.length > 0 && (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {urls.map((u) => (
            <li key={u} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" className="aspect-[4/5] w-full rounded-lg border border-zinc-200 object-cover" />
              <button
                type="button"
                aria-label="Remover imagem"
                onClick={() => setUrls((prev) => prev.filter((x) => x !== u))}
                className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-xs text-white"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <div>
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple={multiple}
          hidden
          onChange={(e) => onFiles(e.target.files)}
        />
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className={btnSecondary}>
          {busy ? "A enviar..." : multiple ? "Adicionar imagens" : urls.length ? "Trocar imagem" : "Escolher imagem"}
        </button>
      </div>
      {error && <p role="alert" className="text-sm font-medium text-ink">{error}</p>}
    </div>
  );
}
