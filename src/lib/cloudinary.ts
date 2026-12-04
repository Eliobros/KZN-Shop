import { createHash } from "node:crypto";

export const UPLOAD_FOLDER = "kzn/produtos";
export const ALLOWED_FORMATS = "jpg,jpeg,png,webp";

export const REFUND_FOLDER = "kzn-reembolsos";
export const REFUND_IMAGE_FORMATS = "jpg,jpeg,png,webp";
export const REFUND_VIDEO_FORMATS = "mp4,mov,webm,m4v,3gp";
export const MAX_REFUND_VIDEO_SECONDS = 90;

function config() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) throw new Error("Variáveis CLOUDINARY_* em falta.");
  return { cloudName, apiKey, apiSecret };
}

/** Assina um upload direto do navegador. Os parametros assinados tem de coincidir com os enviados. */
export function signUpload(opts: { folder?: string; allowedFormats?: string } = {}) {
  const { cloudName, apiKey, apiSecret } = config();
  const folder = opts.folder ?? UPLOAD_FOLDER;
  const allowedFormats = opts.allowedFormats ?? ALLOWED_FORMATS;
  const timestamp = Math.floor(Date.now() / 1000);
  const toSign = `allowed_formats=${allowedFormats}&folder=${folder}&timestamp=${timestamp}`;
  const signature = createHash("sha1").update(toSign + apiSecret).digest("hex");
  return { cloudName, apiKey, timestamp, signature, folder, allowedFormats };
}

/** So aceita URLs da nossa conta Cloudinary. */
export function isOwnCloudinaryUrl(value: string) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && u.hostname === "res.cloudinary.com" && u.pathname.startsWith(`/${config().cloudName}/`);
  } catch {
    return false;
  }
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Valida um URL de prova de reembolso: tem de ser da nossa conta, do tipo certo (image/video)
 * e estar na pasta kzn-reembolsos, sem transformacoes. Devolve o public_id ou null.
 */
export function parseRefundAsset(url: string, kind: "image" | "video"): string | null {
  const formats = (kind === "image" ? REFUND_IMAGE_FORMATS : REFUND_VIDEO_FORMATS).split(",").join("|");
  const re = new RegExp(
    `^https://res\\.cloudinary\\.com/${escapeRe(config().cloudName)}/${kind}/upload/(?:v\\d+/)?(${escapeRe(REFUND_FOLDER)}/[A-Za-z0-9_-]+)\\.(?:${formats})$`,
    "i",
  );
  return re.exec(url)?.[1] ?? null;
}

/** Duracao (s) de um video no Cloudinary via Admin API. null se nao foi possivel verificar. */
export async function getVideoDuration(publicId: string): Promise<number | null> {
  try {
    const { cloudName, apiKey, apiSecret } = config();
    const path = publicId.split("/").map(encodeURIComponent).join("/");
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/resources/video/upload/${path}`, {
      headers: { Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString("base64")}` },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.duration === "number" ? data.duration : null;
  } catch (e) {
    console.error("[cloudinary] falha ao ler duracao do video", e);
    return null;
  }
}
