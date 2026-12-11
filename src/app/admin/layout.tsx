import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/session";

async function Gate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-ice">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <nav className="mb-8 flex items-center gap-6 border-b border-zinc-200 pb-4 text-sm font-semibold">
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-muted">Admin</span>
          <Link href="/admin/pedidos" className="text-ink">Pedidos</Link>
          <Link href="/admin/produtos" className="text-ink">Produtos</Link>
          <Link href="/admin/descontos" className="text-ink">Descontos</Link>
          <Link href="/admin/embaixadores" className="text-ink">Embaixadores</Link>
        </nav>
        <Suspense fallback={<p className="text-muted">A carregar...</p>}>
          <Gate>{children}</Gate>
        </Suspense>
      </div>
    </div>
  );
}
