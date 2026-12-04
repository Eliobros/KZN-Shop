"use client";

import { useRef, useState, useTransition } from "react";
import { requestRefund } from "@/app/conta/actions";
import { btnPrimary, btnSecondary, inputClass } from "@/components/ui";
import { MAX_VIDEO_SECONDS, uploadRefundPhoto, uploadRefundVideo } from "@/lib/upload-client";

export function RefundForm({ orderId, onDone, onCancel }: { orderId: string; onDone: () => void; onCancel: () => void }) {
  const [reason, setReason] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [video, setVideo] = useState<string>();
  const [busy, setBusy] = useState<"photos" | "video" | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string>();
  const [submitting, startSubmit] = useTransition();
  const photoInput = useRef<HTMLInputElement>(null);
  const videoInput = useRef<HTMLInputElement>(null);

  async function onPhotos(files: FileList | null) {
    if (!files?.length) return;
    setError(undefined);
    const room = 2 - photos.length;
    const picked = Array.from(files).slice(0, room);
    if (files.length > room) setError("São necessárias exatamente 2 fotos. As restantes foram ignoradas.");
    setBusy("photos");
    for (const f of picked) {
      try {
        setProgress(0);
        const url = await uploadRefundPhoto(f, setProgress);
        setPhotos((p) => (p.length < 2 ? [...p, url] : p));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Falha no envio da foto.");
      }
    }
    setBusy(null);
    if (photoInput.current) photoInput.current.value = "";
  }

  async function onVideo(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setError(undefined);
    setBusy("video");
    setProgress(0);
    try {
      setVideo(await uploadRefundVideo(file, setProgress));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha no envio do vídeo.");
    }
    setBusy(null);
    if (videoInput.current) videoInput.current.value = "";
  }

  function submit() {
    setError(undefined);
    if (reason.trim().length < 15) return setError("Descreva o problema com pelo menos 15 caracteres.");
    if (photos.length !== 2) return setError("Envie exatamente 2 fotos.");
    if (!video) return setError("Envie o vídeo de prova.");
    startSubmit(async () => {
      const r = await requestRefund({ orderId, reason, photos, video });
      if (r?.ok) onDone();
      else setError(r?.error ?? "Não foi possível enviar o pedido.");
    });
  }

  const disabled = busy !== null || submitting;

  return (
    <div className="mt-4 flex flex-col gap-5 rounded-lg border border-ink p-4">
      <h3 className="text-sm font-black uppercase tracking-wider text-ink">Pedido de reembolso</h3>

      <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
        Descreva o defeito ou problema
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={4}
          maxLength={1000}
          placeholder="Ex.: A costura da manga descosturou na primeira lavagem..."
          className={inputClass}
        />
      </label>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-ink">Fotos de prova ({photos.length}/2)</p>
        <div className="flex gap-3">
          {photos.map((u) => (
            <div key={u} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" className="h-24 w-20 rounded-lg border border-zinc-200 object-cover" />
              <button
                type="button"
                aria-label="Remover foto"
                onClick={() => setPhotos((p) => p.filter((x) => x !== u))}
                className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-xs text-white"
              >
                ×
              </button>
            </div>
          ))}
        </div>
        {photos.length < 2 && (
          <div>
            <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => onPhotos(e.target.files)} />
            <button type="button" disabled={disabled} onClick={() => photoInput.current?.click()} className={btnSecondary}>
              {busy === "photos" ? `A enviar... ${progress}%` : "Escolher fotos"}
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-ink">Vídeo de prova (máx. {MAX_VIDEO_SECONDS} segundos)</p>
        {video && (
          <div className="flex flex-col gap-2">
            <video src={video} controls preload="metadata" className="max-h-56 w-full rounded-lg border border-zinc-200 bg-black" />
            <button type="button" onClick={() => setVideo(undefined)} className="self-start text-xs font-medium text-muted underline hover:text-ink">
              Remover vídeo
            </button>
          </div>
        )}
        {!video && (
          <div>
            <input ref={videoInput} type="file" accept="video/mp4,video/quicktime,video/webm,video/*" hidden onChange={(e) => onVideo(e.target.files)} />
            <button type="button" disabled={disabled} onClick={() => videoInput.current?.click()} className={btnSecondary}>
              {busy === "video" ? `A enviar vídeo... ${progress}%` : "Escolher vídeo"}
            </button>
          </div>
        )}
      </div>

      {error && <p role="alert" className="rounded-lg border border-ink p-3 text-sm font-medium text-ink">{error}</p>}

      <div className="flex gap-3">
        <button type="button" onClick={submit} disabled={disabled} className={btnPrimary}>
          {submitting ? "A enviar pedido..." : "Enviar pedido de reembolso"}
        </button>
        <button type="button" onClick={onCancel} disabled={submitting} className={btnSecondary}>Cancelar</button>
      </div>
    </div>
  );
}
