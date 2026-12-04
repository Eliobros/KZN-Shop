import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

function config() {
  const skId = process.env.SKYWALLET_SK_ID;
  const apiKey = process.env.SKYWALLET_API_KEY;
  if (!skId || !apiKey) throw new Error("SKYWALLET_SK_ID / SKYWALLET_API_KEY em falta.");
  const base = (process.env.SKYWALLET_API_BASE ?? "https://skywallet-api.bluesparkmz.com").replace(/\/+$/, "");
  return { skId, apiKey, base };
}

const headers = () => {
  const { skId, apiKey } = config();
  return { "X-SK-ID": skId, "X-API-Key": apiKey, "Content-Type": "application/json" };
};

/** Normaliza para 9 digitos. Aceita "84 123 4567", "+258841234567", etc. Devolve null se nao for M-Pesa (84/85). */
export function normalizeMpesaNumber(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("258")) d = d.slice(3);
  return /^8[45]\d{7}$/.test(d) ? d : null;
}

/** order_id: alfanumerico, sem hifens, max. 20 caracteres (limite M-Pesa). "KZN" + 16 hex = 19. */
export function newPaymentReference() {
  return `KZN${randomBytes(8).toString("hex").toUpperCase()}`;
}

export type PaymentRequestResult =
  | { kind: "accepted" }
  | { kind: "rejected"; message: string } // recusado de forma definitiva (4xx / success=false)
  | { kind: "unknown" }; // timeout, rede ou 5xx: o pagamento pode ter sido criado

export async function requestPayment(p: {
  msisdn: string;
  amount: number;
  orderId: string;
  description: string;
}): Promise<PaymentRequestResult> {
  const { base } = config();
  try {
    const res = await fetch(`${base}/api/developer/payment/request`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({
        msisdn: p.msisdn, // sempre string
        amount: p.amount,
        currency: "MZN",
        description: p.description,
        order_id: p.orderId,
      }),
      signal: AbortSignal.timeout(50_000),
      cache: "no-store",
    });
    if (res.status >= 500) return { kind: "unknown" };
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success === true && data?.status !== "failed") return { kind: "accepted" };
    const message = typeof data?.error === "string" ? data.error : typeof data?.message === "string" ? data.message : "";
    console.error("[skywallet] pedido recusado", res.status, data);
    return { kind: "rejected", message };
  } catch (e) {
    console.error("[skywallet] pedido sem resposta", e);
    return { kind: "unknown" };
  }
}

export type PaymentStatusResult =
  | { kind: "ok"; status: "pending" | "success" | "failed"; amount: number | null; currency: string | null; error: string | null }
  | { kind: "not_found" }
  | { kind: "error" };

export async function getPaymentStatus(orderId: string): Promise<PaymentStatusResult> {
  const { base } = config();
  try {
    const res = await fetch(`${base}/api/developer/payment/status?order_id=${encodeURIComponent(orderId)}`, {
      headers: headers(),
      signal: AbortSignal.timeout(30_000),
      cache: "no-store",
    });
    if (res.status === 404) return { kind: "not_found" };
    if (!res.ok) return { kind: "error" };
    const d = await res.json();
    if (d?.status !== "pending" && d?.status !== "success" && d?.status !== "failed") return { kind: "error" };
    const amount = Number(d.amount);
    return {
      kind: "ok",
      status: d.status,
      amount: Number.isFinite(amount) ? amount : null,
      currency: typeof d.currency === "string" ? d.currency : null,
      error: typeof d.error === "string" ? d.error : null,
    };
  } catch (e) {
    console.error("[skywallet] falha ao consultar estado", e);
    return { kind: "error" };
  }
}

/** Replica json.dumps(obj, separators=(',', ':'), sort_keys=True), incluindo ensure_ascii. */
function canonicalJson(value: unknown): string {
  const sort = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(sort);
    if (v && typeof v === "object") {
      return Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, x]) => [k, sort(x)]));
    }
    return v;
  };
  return JSON.stringify(sort(value)).replace(/[\u0080-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);
}

function safeEqualHex(a: string, b: string) {
  const x = Buffer.from(a.toLowerCase());
  const y = Buffer.from(b.toLowerCase());
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Valida X-Webhook-Signature (HMAC-SHA256 do JSON canonico). Aceita tambem o corpo bruto, caso ja venha canonico. */
export function verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.SKYWALLET_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const mac = (s: string) => createHmac("sha256", secret).update(s).digest("hex");
  let canonical: string | null = null;
  try {
    canonical = canonicalJson(JSON.parse(rawBody));
  } catch {
    return false;
  }
  return safeEqualHex(mac(canonical), signature) || safeEqualHex(mac(rawBody), signature);
}
