"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { PROVINCIAS } from "@/lib/catalog";
import { formatMT } from "@/lib/format";
import { validateDiscount } from "@/lib/discounts";
import { markOrderFailed } from "@/lib/orders";
import { newPaymentReference, normalizeMpesaNumber, requestPayment } from "@/lib/skywallet";

export type CheckoutState = { error?: string; prices?: Record<string, number> } | undefined;

const MAX_PENDING = 3;

const cartItem = z.object({
  productId: z.string().regex(/^[a-f\d]{24}$/i),
  tamanho: z.string().min(1).max(30),
  cor: z.string().min(1).max(30),
  quantidade: z.number().int().min(1).max(10),
});

/** Contacto: telemovel mocambicano (82 a 87), com ou sem +258. */
function normalizeContact(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("258")) d = d.slice(3);
  return /^8[2-7]\d{7}$/.test(d) ? d : null;
}

const base = z.object({
  nomeCliente: z.string().trim().min(3, "Indique o nome completo.").max(100),
  telefone: z.string().transform((v, ctx) => {
    const n = normalizeContact(v);
    if (!n) ctx.addIssue({ code: "custom", message: "Telefone de contacto inválido. Ex.: 84 123 4567." });
    return n ?? "";
  }),
  telefoneMpesa: z.string(),
  metodoEntrega: z.enum(["DOMICILIO", "LEVANTAMENTO"], { error: "Escolha entrega ou levantamento." }),
  provincia: z.string().trim(),
  cidade: z.string().trim().max(100),
  endereco: z.string().trim().max(300),
  latitude: z.string(),
  longitude: z.string(),
  expectedTotal: z.number().finite(),
});

class StockError extends Error {}

const round2 = (n: number) => Math.round(n * 100) / 100;

export type DiscountPreview = { ok: true; codigo: string; desconto: number; total: number; subtotal: number } | { ok: false; error: string };

/** Pre-visualiza o desconto no checkout. O calculo definitivo e refeito em placeOrder. */
export async function previewDiscount(cartJson: string, codigo: string): Promise<DiscountPreview> {
  await requireUser("/checkout");
  let cart: z.infer<typeof cartItem>[];
  try {
    const r = z.array(cartItem).min(1).max(30).safeParse(JSON.parse(cartJson));
    if (!r.success) return { ok: false, error: "Sacola inválida." };
    cart = r.data;
  } catch {
    return { ok: false, error: "Sacola inválida." };
  }
  const products = await db.product.findMany({ where: { id: { in: [...new Set(cart.map((c) => c.productId))] }, ativo: true } });
  const byId = new Map(products.map((p) => [p.id, p]));
  let subtotal = 0;
  for (const c of cart) {
    const p = byId.get(c.productId);
    if (!p) return { ok: false, error: "Alguns produtos da sacola já não estão disponíveis." };
    subtotal += p.preco * c.quantidade;
  }
  subtotal = round2(subtotal);
  const d = await validateDiscount(codigo, subtotal);
  if (!d.ok) return { ok: false, error: d.error };
  return { ok: true, codigo: d.code.codigo, desconto: d.desconto, subtotal, total: round2(subtotal - d.desconto) };
}

export async function placeOrder(_: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const user = await requireUser("/checkout");

  // 1) Validacao dos campos
  const text = (k: string) => String(formData.get(k) ?? "");
  const parsed = base.safeParse({
    nomeCliente: text("nomeCliente"),
    telefone: text("telefone"),
    telefoneMpesa: text("telefoneMpesa"),
    metodoEntrega: text("metodoEntrega"),
    provincia: text("provincia"),
    cidade: text("cidade"),
    endereco: text("endereco"),
    latitude: text("latitude"),
    longitude: text("longitude"),
    expectedTotal: Number(text("expectedTotal")),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const f = parsed.data;

  const msisdn = normalizeMpesaNumber(f.telefoneMpesa.trim() || f.telefone);
  if (!msisdn) return { error: "O número M-Pesa deve começar por 84 ou 85 e ter 9 dígitos." };

  const domicilio = f.metodoEntrega === "DOMICILIO";
  if (domicilio) {
    if (!(PROVINCIAS as readonly string[]).includes(f.provincia)) return { error: "Escolha a província." };
    if (f.cidade.length < 2) return { error: "Indique a cidade ou distrito." };
    if (f.endereco.length < 3) return { error: "Indique o bairro e o ponto de referência." };
  }

  // Pino do mapa (opcional): so coordenadas validas dentro de Mocambique.
  let latitude: number | null = null;
  let longitude: number | null = null;
  if (domicilio && (f.latitude || f.longitude)) {
    const la = Number(f.latitude);
    const lo = Number(f.longitude);
    const inMozambique = Number.isFinite(la) && Number.isFinite(lo) && la >= -27.5 && la <= -10 && lo >= 30 && lo <= 41.5;
    if (!inMozambique) return { error: "A localização marcada no mapa está fora de Moçambique. Ajuste o pino." };
    latitude = Math.round(la * 1e6) / 1e6;
    longitude = Math.round(lo * 1e6) / 1e6;
  }

  let cart: z.infer<typeof cartItem>[];
  try {
    const r = z.array(cartItem).min(1, "A sacola está vazia.").max(30).safeParse(JSON.parse(text("cart")));
    if (!r.success) return { error: r.error.issues[0]?.message ?? "Sacola inválida." };
    cart = r.data;
  } catch {
    return { error: "Sacola inválida." };
  }

  // 2) Limite de pedidos pendentes (protege o estoque e o limite de 10 pedidos/min da Skywallet)
  const pending = await db.order.count({
    where: { userId: user.id, status: "PENDING", createdAt: { gte: new Date(Date.now() - 15 * 60 * 1000) } },
  });
  if (pending >= MAX_PENDING) {
    return { error: "Tem pagamentos por confirmar. Conclua-os (ou aguarde) antes de fazer outro pedido." };
  }

  // 3) Precos, disponibilidade e variantes lidos SEMPRE do banco
  const products = await db.product.findMany({ where: { id: { in: [...new Set(cart.map((c) => c.productId))] }, ativo: true } });
  const byId = new Map(products.map((p) => [p.id, p]));
  const lines: (z.infer<typeof cartItem> & { product: (typeof products)[number] })[] = [];
  for (const c of cart) {
    const p = byId.get(c.productId);
    if (!p) return { error: "Alguns produtos da sacola já não estão disponíveis. Remova-os e tente de novo." };
    if (!p.tamanhos.includes(c.tamanho) || !p.cores.includes(c.cor)) {
      return { error: `A variante escolhida de "${p.nome}" já não existe. Remova-o da sacola e adicione de novo.` };
    }
    lines.push({ ...c, product: p });
  }
  const subtotal = round2(lines.reduce((n, l) => n + l.product.preco * l.quantidade, 0));

  let desconto = 0;
  let codigoAplicado: { id: string; codigo: string; limiteUsos: number | null } | null = null;
  const codigoRaw = text("codigo").trim();
  if (codigoRaw) {
    const d = await validateDiscount(codigoRaw, subtotal);
    if (!d.ok) return { error: d.error };
    desconto = d.desconto;
    codigoAplicado = { id: d.code.id, codigo: d.code.codigo, limiteUsos: d.code.limiteUsos };
  }
  const total = round2(subtotal - desconto);

  if (Math.abs(total - f.expectedTotal) > 0.009) {
    return {
      error: `Os valores foram atualizados. O novo total é ${formatMT(total)}. Confira e confirme de novo.`,
      prices: Object.fromEntries(products.map((p) => [p.id, p.preco])),
    };
  }

  // 4) Cria o pedido (PENDING) e reserva o estoque de forma atomica
  const referencia = newPaymentReference();
  let order;
  try {
    order = await db.$transaction(async (tx) => {
      for (const l of lines) {
        const r = await tx.product.updateMany({
          where: { id: l.product.id, ativo: true, estoque: { gte: l.quantidade } },
          data: { estoque: { decrement: l.quantidade } },
        });
        if (r.count !== 1) throw new StockError(`"${l.product.nome}" não tem estoque suficiente.`);
      }
      if (codigoAplicado) {
        const used = await tx.discountCode.updateMany({
          where: {
            id: codigoAplicado.id,
            ativo: true,
            ...(codigoAplicado.limiteUsos != null && { usos: { lt: codigoAplicado.limiteUsos } }),
          },
          data: { usos: { increment: 1 } },
        });
        if (used.count !== 1) throw new StockError("Este código já não está disponível.");
      }
      return tx.order.create({
        data: {
          userId: user.id,
          status: "PENDING",
          subtotal,
          desconto,
          codigoDesconto: codigoAplicado?.codigo ?? null,
          total,
          nomeCliente: f.nomeCliente,
          telefone: f.telefone,
          telefoneMpesa: msisdn,
          metodoEntrega: f.metodoEntrega,
          provincia: domicilio ? f.provincia : "",
          cidade: domicilio ? f.cidade : "",
          endereco: domicilio ? f.endereco : "",
          referencePoint: domicilio ? f.endereco : null,
          latitude,
          longitude,
          referenciaPagamento: referencia,
          items: {
            create: lines.map((l) => ({
              productId: l.product.id,
              nome: l.product.nome,
              imagem: l.product.imagemPrincipal,
              preco: l.product.preco,
              tamanho: l.tamanho,
              cor: l.cor,
              quantidade: l.quantidade,
            })),
          },
        },
      });
    });
  } catch (e) {
    if (e instanceof StockError) return { error: e.message };
    console.error("[checkout] falha ao criar pedido", e);
    return { error: "Não foi possível criar o pedido. Tente novamente." };
  }

  // 5) Dispara a cobranca M-Pesa
  const result = await requestPayment({
    msisdn,
    amount: order.total,
    orderId: referencia,
    description: `Pedido KZN Shop ${referencia}`,
  });

  if (result.kind === "rejected") {
    await markOrderFailed(order.id, "Pedido de pagamento recusado.");
    return { error: "Não foi possível iniciar o pagamento. Verifique o número M-Pesa e tente novamente." };
  }
  // "accepted" ou "unknown" (sem resposta): o polling e o webhook resolvem o estado final.
  redirect(`/pedido/${order.id}`);
}
