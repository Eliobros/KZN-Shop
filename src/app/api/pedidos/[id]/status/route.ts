import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { syncPendingOrder } from "@/lib/orders";

export async function GET(_req: Request, ctx: RouteContext<"/api/pedidos/[id]/status">) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  if (!/^[a-f\d]{24}$/i.test(id)) return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });

  let order = await db.order.findFirst({ where: { id, ...(user.role === "ADMIN" ? {} : { userId: user.id }) } });
  if (!order) return NextResponse.json({ error: "Pedido não encontrado." }, { status: 404 });

  if (order.status === "PENDING") {
    await syncPendingOrder(order);
    order = (await db.order.findUnique({ where: { id } })) ?? order;
  }

  return NextResponse.json(
    { status: order.status, error: order.status === "FAILED" ? order.erroPagamento : null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
