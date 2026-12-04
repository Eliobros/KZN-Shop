import type { DiscountCode } from "@prisma/client";
import { db } from "@/lib/db";
import { formatMT } from "@/lib/format";

export const MAX_PERCENT = 90;
export const CODE_REGEX = /^[A-Z0-9_-]{3,30}$/;

export const normalizeCode = (v: string) => v.trim().toUpperCase();

export type DiscountResult =
  | { ok: true; code: DiscountCode; desconto: number }
  | { ok: false; error: string };

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Valida um codigo para um subtotal e calcula o desconto. Nunca deixa o total abaixo de 1 MT. */
export async function validateDiscount(rawCode: string, subtotal: number): Promise<DiscountResult> {
  const codigo = normalizeCode(rawCode);
  if (!CODE_REGEX.test(codigo)) return { ok: false, error: "Código de desconto inválido." };

  const code = await db.discountCode.findUnique({ where: { codigo } });
  const now = new Date();
  if (!code || !code.ativo) return { ok: false, error: "Código de desconto inválido." };
  if (code.inicioEm && code.inicioEm > now) return { ok: false, error: "Este código ainda não está ativo." };
  if (code.fimEm && code.fimEm < now) return { ok: false, error: "Este código já expirou." };
  if (code.limiteUsos != null && code.usos >= code.limiteUsos) return { ok: false, error: "Este código já atingiu o limite de utilizações." };
  if (subtotal < code.minimoCompra) {
    return { ok: false, error: `Este código exige uma compra mínima de ${formatMT(code.minimoCompra)}.` };
  }

  const raw = code.tipo === "PERCENTAGEM" ? (subtotal * code.valor) / 100 : code.valor;
  const desconto = round2(Math.max(0, Math.min(raw, subtotal - 1)));
  if (desconto <= 0) return { ok: false, error: "Este código não se aplica a esta compra." };
  return { ok: true, code, desconto };
}
