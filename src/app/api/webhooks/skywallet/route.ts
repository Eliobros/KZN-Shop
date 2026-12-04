import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { applyPaymentOutcome } from "@/lib/orders";
import { verifyWebhookSignature } from "@/lib/skywallet";

export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > 20_000) return NextResponse.json({ error: "Payload demasiado grande." }, { status: 413 });

  if (!verifyWebhookSignature(raw, request.headers.get("X-Webhook-Signature"))) {
    return NextResponse.json({ error: "Assinatura inválida." }, { status: 401 });
  }

  let p: Record<string, unknown>;
  try {
    p = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const expectedSk = process.env.SKYWALLET_SK_ID;
  if (expectedSk && typeof p.developer_sk_id === "string" && p.developer_sk_id !== expectedSk) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const orderRef = typeof p.order_id === "string" ? p.order_id : "";
  const status = p.status;
  if (!orderRef || (status !== "success" && status !== "failed")) return NextResponse.json({ ok: true, ignored: true });

  const order = await db.order.findUnique({ where: { referenciaPagamento: orderRef }, select: { id: true, total: true } });
  if (!order) return NextResponse.json({ ok: true, ignored: true });

  const amount = Number(p.amount);
  await applyPaymentOutcome(order, {
    status,
    amount: Number.isFinite(amount) ? amount : null,
    currency: typeof p.currency === "string" ? p.currency : null,
    error: typeof p.error === "string" ? p.error : null,
  });
  return NextResponse.json({ ok: true });
}
