import type { Metadata } from "next";
import { Suspense } from "react";
import { AmbassadorGallery } from "@/components/shop/AmbassadorGallery";
import { getAmbassadorPhotos } from "@/lib/ambassadors";

export const metadata: Metadata = { title: "Embaixadores | KZN Shop", description: "Quem veste KZN." };

async function Gallery() {
  const photos = await getAmbassadorPhotos();
  return <AmbassadorGallery photos={photos} />;
}

export default function Page() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">Embaixadores</p>
      <h1 className="mb-8 mt-3 text-4xl font-black">Quem veste KZN.</h1>
      <Suspense fallback={<p className="text-muted">A carregar...</p>}>
        <Gallery />
      </Suspense>
    </main>
  );
}
