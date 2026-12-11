import Image from "next/image";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { AmbassadorUploader } from "@/components/admin/AmbassadorUploader";
import { DeleteAmbassadorButton } from "@/components/admin/DeleteAmbassadorButton";
import { deleteAmbassadorPhoto, moveAmbassadorPhoto, toggleAmbassadorPhoto } from "./actions";

const small = "text-xs font-medium text-ink underline";

async function Photos() {
  await requireAdmin();
  const photos = await db.ambassadorPhoto.findMany({ orderBy: [{ ordem: "desc" }, { createdAt: "desc" }] });

  if (photos.length === 0) {
    return (
      <p className="rounded-lg border border-zinc-200 bg-white p-10 text-center text-muted">
        Ainda não há fotos enviadas. Enquanto não houver, o site mostra 3 fotos de exemplo.
      </p>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {photos.map((p, i) => (
        <li key={p.id} className="flex flex-col gap-2 rounded-lg border border-zinc-200 bg-white p-2">
          <div className="relative aspect-[3/4] overflow-hidden rounded bg-zinc-100">
            <Image src={p.imagem} alt="" fill sizes="25vw" className={`object-cover ${p.ativo ? "" : "opacity-40"}`} />
            {!p.ativo && (
              <span className="absolute left-2 top-2 rounded bg-ink px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white">Oculta</span>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-1">
            <div className="flex gap-3">
              <form action={moveAmbassadorPhoto}>
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="dir" value="up" />
                <button disabled={i === 0} aria-label="Mover para o início" className={`${small} disabled:opacity-30 disabled:no-underline`}>← Antes</button>
              </form>
              <form action={moveAmbassadorPhoto}>
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="dir" value="down" />
                <button disabled={i === photos.length - 1} aria-label="Mover para o fim" className={`${small} disabled:opacity-30 disabled:no-underline`}>Depois →</button>
              </form>
            </div>
            <div className="flex gap-3">
              <form action={toggleAmbassadorPhoto}>
                <input type="hidden" name="id" value={p.id} />
                <button className={small}>{p.ativo ? "Ocultar" : "Mostrar"}</button>
              </form>
              <DeleteAmbassadorButton id={p.id} action={deleteAmbassadorPhoto} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function Page() {
  return (
    <>
      <div className="mb-6 flex flex-col gap-4">
        <h1 className="text-3xl font-black">Embaixadores</h1>
        <p className="max-w-xl text-sm text-muted">
          Fotos de quem veste KZN. Aparecem na página inicial e em /embaixadores. A primeira da lista é a primeira no site.
        </p>
        <AmbassadorUploader />
      </div>
      <Suspense fallback={<p className="text-muted">A carregar...</p>}>
        <Photos />
      </Suspense>
    </>
  );
}
