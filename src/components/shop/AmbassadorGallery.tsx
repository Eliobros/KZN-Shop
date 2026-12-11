"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AmbassadorPhotoData } from "@/lib/ambassadors";

type Props = { photos: AmbassadorPhotoData[]; variant?: "grid" | "carousel" };

/** Fotos de embaixadores. Tocar numa foto abre uma pre-visualizacao grande (sem links). */
export function AmbassadorGallery({ photos, variant = "grid" }: Props) {
  const [open, setOpen] = useState<number | null>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => setOpen(null), []);
  const step = useCallback(
    (dir: 1 | -1) => setOpen((i) => (i === null ? i : (i + dir + photos.length) % photos.length)),
    [photos.length],
  );

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, close, step]);

  const listClass =
    variant === "carousel"
      ? "-mx-6 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-6 px-6 pb-4"
      : "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4";
  const itemClass = variant === "carousel" ? "w-[62%] shrink-0 snap-start sm:w-[34%] lg:w-[22%]" : "";

  return (
    <>
      <ul className={listClass}>
        {photos.map((p, i) => (
          <li key={p.id} className={itemClass}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-label={`Ver foto ${i + 1} de ${photos.length}`}
              className="group relative block aspect-[3/4] w-full overflow-hidden rounded-lg bg-zinc-100"
            >
              <Image
                src={p.src}
                alt="Embaixador KZN"
                fill
                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 60vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </button>
          </li>
        ))}
      </ul>

      {open !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90" role="dialog" aria-modal="true" aria-label="Foto de embaixador">
          <button aria-label="Fechar" onClick={close} className="absolute inset-0 cursor-default" />
          <div className="relative h-[85vh] w-[92vw] max-w-3xl">
            <Image src={photos[open].src} alt="Embaixador KZN" fill sizes="92vw" className="object-contain" priority />
          </div>
          <button
            ref={closeBtn}
            type="button"
            aria-label="Fechar"
            onClick={close}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
          {photos.length > 1 && (
            <>
              <button type="button" aria-label="Foto anterior" onClick={() => step(-1)} className="absolute left-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink">
                ‹
              </button>
              <button type="button" aria-label="Foto seguinte" onClick={() => step(1)} className="absolute right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink">
                ›
              </button>
            </>
          )}
          <p className="absolute bottom-4 text-xs text-white/70" aria-live="polite">{open + 1} / {photos.length}</p>
        </div>
      )}
    </>
  );
}
