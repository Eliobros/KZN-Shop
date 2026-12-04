import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/session";
import { DiscountForm } from "@/components/admin/DiscountForm";

async function New() {
  await requireAdmin();
  return <DiscountForm />;
}

export default function Page() {
  return (
    <div className="max-w-xl rounded-lg border border-zinc-200 bg-white p-8">
      <h1 className="mb-8 text-3xl font-black">Novo código</h1>
      <Suspense fallback={<p className="text-muted">A carregar...</p>}>
        <New />
      </Suspense>
    </div>
  );
}
