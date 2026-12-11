import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { PAID_OR_REFUND } from "@/lib/order-status";
import { buildReceiptPdf } from "@/lib/receipt";
import { normalizeWhatsappNumber } from "@/lib/whatsapp";

/** Recibo em PDF. So para pedidos ja pagos, e so para o dono do pedido (ou admin). */
export async function GET(_req: Request, ctx: RouteContext<"/api/pedidos/[id]/recibo">) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!/^[a-f\d]{24}$/i.test(id)) return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });

  const order = await db.order.findFirst({
    where: { id, ...(user.role === "ADMIN" ? {} : { userId: user.id }) },
    include: { items: true, user: { select: { email: true } } },
  });
  if (!order) return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });
  if (!(PAID_OR_REFUND as readonly string[]).includes(order.status)) {
    return NextResponse.json({ error: "O recibo só fica disponível depois do pagamento confirmado." }, { status: 409 });
  }

  const pdf = await buildReceiptPdf({
    referencia: order.referenciaPagamento,
    pagoEm: order.paidAt ?? order.createdAt,
    status: order.status,
    cliente: { nome: order.nomeCliente, email: order.user.email, telefone: order.telefone },
    telefoneMpesa: order.telefoneMpesa,
    entrega: {
      metodo: order.metodoEntrega,
      local: [order.referencePoint ?? order.endereco, order.cidade, order.provincia].filter(Boolean).join(", "),
    },
    itens: order.items.map((i) => ({ nome: i.nome, tamanho: i.tamanho, cor: i.cor, quantidade: i.quantidade, preco: i.preco })),
    subtotal: order.subtotal,
    desconto: order.desconto,
    codigoDesconto: order.codigoDesconto,
    total: order.total,
    lojaWhatsapp: normalizeWhatsappNumber(process.env.NEXT_PUBLIC_STORE_WHATSAPP),
  });

  return new Response(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="recibo-${order.referenciaPagamento}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
