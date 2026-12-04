import { notFound } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { ProductForm } from "@/components/admin/ProductForm";

async function EditProduct({ params }: Pick<PageProps<"/admin/produtos/[id]/editar">, "params">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) notFound();
  const p = await db.product.findUnique({ where: { id } });
  if (!p) notFound();
  return (
    <ProductForm
      product={{
        id: p.id,
        nome: p.nome,
        slug: p.slug,
        preco: p.preco,
        categoria: p.categoria,
        colecao: p.colecao,
        imagemPrincipal: p.imagemPrincipal,
        galeria: p.galeria,
        tamanhos: p.tamanhos,
        cores: p.cores,
        tecido: p.tecido,
        descricaoCurta: p.descricaoCurta,
        descricao: p.descricao,
        estoque: p.estoque,
        ativo: p.ativo,
      }}
    />
  );
}

export default function Page(props: PageProps<"/admin/produtos/[id]/editar">) {
  return (
    <div className="max-w-2xl rounded-lg border border-zinc-200 bg-white p-8">
      <h1 className="mb-8 text-3xl font-black">Editar produto</h1>
      <Suspense fallback={<p className="text-muted">A carregar...</p>}>
        <EditProduct params={props.params} />
      </Suspense>
    </div>
  );
}
