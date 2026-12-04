import { createHmac, createHash, randomBytes } from "node:crypto";

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET em falta ou demasiado curto (min. 32 caracteres).");
  return s;
}

export const hmac = (value: string) => createHmac("sha256", secret()).update(value).digest("hex");
export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
export const randomToken = () => randomBytes(32).toString("base64url");
