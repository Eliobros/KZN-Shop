import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/session";
import { ProductForm } from "@/components/admin/ProductForm";

async function NewProduct() {
  await requireAdmin();
  return <ProductForm />;
}

export default function Page() {
  return (
    <div className="max-w-2xl rounded-lg border border-zinc-200 bg-white p-8">
      <h1 className="mb-8 text-3xl font-black">Novo produto</h1>
      <Suspense fallback={<p className="text-muted">A carregar...</p>}>
        <NewProduct />
      </Suspense>
    </div>
  );
}
