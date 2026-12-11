"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { addAmbassadorPhotos } from "@/app/admin/embaixadores/actions";
import { btnPrimary } from "@/components/ui";
import { uploadImage } from "@/lib/upload-client";

export function AmbassadorUploader() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string>();

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files);
    setBusy(true);
    setError(undefined);
    setDone(0);
    setTotal(list.length);

    const urls: string[] = [];
    const errors: string[] = [];
    for (const f of list) {
      try {
        urls.push(await uploadImage(f));
      } catch (e) {
        errors.push(e instanceof Error ? e.message : "Falha no envio.");
      }
      setDone((n) => n + 1);
    }

    if (urls.length) {
      const r = await addAmbassadorPhotos(urls);
      if (r?.error) errors.push(r.error);
      else router.refresh();
    }
    if (errors.length) setError(errors.join(" "));
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  return (
    <div className="flex flex-col gap-2">
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => onFiles(e.target.files)} />
      <div>
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className={btnPrimary}>
          {busy ? `A enviar ${done}/${total}...` : "Adicionar fotos"}
        </button>
      </div>
      <p className="text-xs text-muted">JPG, PNG ou WebP, até 10 MB cada. Pode escolher várias de uma vez.</p>
      {error && <p role="alert" className="text-sm font-medium text-ink">{error}</p>}
    </div>
  );
}
