import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserOrders } from "@/lib/orders-view";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  const orders = await getUserOrders(user.id, { sync: true });
  return NextResponse.json({ orders, now: Date.now() }, { headers: { "Cache-Control": "no-store" } });
}
