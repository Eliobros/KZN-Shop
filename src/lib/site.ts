import { normalizeWhatsappNumber } from "@/lib/whatsapp";

/** E-mail de suporte da loja (mostrado no rodape e usado como "responder para" nos e-mails). */
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "kznshop@yahoo.com";

/** URL publico do site, sem barra final. */
export function siteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

/** Numero de WhatsApp da loja (so digitos) ou null se nao estiver configurado. */
export const storeWhatsapp = () => normalizeWhatsappNumber(process.env.NEXT_PUBLIC_STORE_WHATSAPP);
