import { randomInt, timingSafeEqual } from "node:crypto";
import type { CodePurpose } from "@prisma/client";
import { db } from "@/lib/db";
import { hmac } from "./secret";

const TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 60 * 1000;

const hashCode = (userId: string, code: string) => hmac(`${userId}:${code}`);

/** Cria um codigo novo (invalida os anteriores). Devolve null se pediu ha menos de 60s. */
export async function issueCode(userId: string, purpose: CodePurpose) {
  const last = await db.verificationCode.findFirst({
    where: { userId, purpose },
    orderBy: { createdAt: "desc" },
  });
  if (last && Date.now() - last.createdAt.getTime() < RESEND_COOLDOWN_MS) return null;

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.$transaction([
    db.verificationCode.deleteMany({ where: { userId, purpose } }),
    db.verificationCode.create({
      data: { userId, purpose, codeHash: hashCode(userId, code), expiresAt: new Date(Date.now() + TTL_MS) },
    }),
  ]);
  return code;
}

export type CodeResult = "ok" | "invalid" | "expired" | "locked";

export async function consumeCode(userId: string, purpose: CodePurpose, code: string): Promise<CodeResult> {
  const rec = await db.verificationCode.findFirst({
    // No MongoDB o Prisma nao grava campos opcionais vazios, e `consumedAt: null`
    // so casa com null explicito. Por isso o filtro e feito aqui em codigo.
    where: { userId, purpose },
    orderBy: { createdAt: "desc" },
  });
  if (!rec || rec.consumedAt) return "expired";
  if (rec.expiresAt < new Date()) return "expired";
  if (rec.attempts >= MAX_ATTEMPTS) return "locked";

  const a = Buffer.from(rec.codeHash);
  const b = Buffer.from(hashCode(userId, code));
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    await db.verificationCode.update({ where: { id: rec.id }, data: { attempts: { increment: 1 } } });
    return "invalid";
  }
  await db.verificationCode.update({ where: { id: rec.id }, data: { consumedAt: new Date() } });
  return "ok";
}
