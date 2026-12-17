"use server";

import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { consumeCode, issueCode } from "@/lib/auth/codes";
import { createSession, destroySession } from "@/lib/auth/session";
import { sendVerificationEmail, sendWelcomeEmail } from "@/lib/email";
import { safeNext, withNext } from "@/lib/auth/redirect";

export type FormState = { error?: string; info?: string } | undefined;

const email = z.string().trim().toLowerCase().email("E-mail inv�lido.");
const signUpSchema = z
  .object({
    name: z.string().trim().min(2, "Indique o seu nome.").max(80),
    email,
    password: z.string().min(8, "A palavra-passe deve ter pelo menos 8 caracteres.").max(72),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { message: "As palavras-passe n�o coincidem.", path: ["confirm"] });

const DUMMY_HASH = bcrypt.hashSync("dummy-password", 12);

async function sendCode(userId: string, to: string, name: string) {
  const code = await issueCode(userId, "SIGNUP");
  if (code) await sendVerificationEmail(to, name, code);
  return code !== null;
}

export async function signUp(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { name, email, password } = parsed.data;

  const existing = await db.user.findUnique({ where: { email } });
  if (existing?.emailVerifiedAt) return { error: "J� existe uma conta com este e-mail. Inicie sess�o." };

  const passwordHash = await hashPassword(password);
  const user = existing
    ? await db.user.update({ where: { id: existing.id }, data: { name, passwordHash } })
    : await db.user.create({ data: { name, email, passwordHash } });

  try {
    await sendCode(user.id, email, name);
  } catch (e) {
    console.error(e);
    return { error: "N�o foi poss�vel enviar o c�digo. Tente novamente." };
  }
  redirect(withNext(`/verificar?email=${encodeURIComponent(email)}`, safeNext(formData.get("next"))));
}

export async function verifyEmail(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = z
    .object({ email, code: z.string().trim().regex(/^\d{6}$/, "O c�digo tem 6 d�gitos.") })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (!user) return { error: "C�digo inv�lido ou expirado." };

  const result = await consumeCode(user.id, "SIGNUP", parsed.data.code);
  if (result === "invalid") return { error: "C�digo incorreto." };
  if (result === "locked") return { error: "Demasiadas tentativas. Pe�a um novo c�digo." };
  if (result === "expired") return { error: "C�digo expirado. Pe�a um novo c�digo." };

  const firstVerification = !user.emailVerifiedAt;
  await db.user.update({ where: { id: user.id }, data: { emailVerifiedAt: user.emailVerifiedAt ?? new Date() } });
  await createSession(user.id);
  if (firstVerification) {
    // Boas-vindas: uma falha de e-mail nunca deve impedir o cliente de entrar.
    try {
      await sendWelcomeEmail(user.email, user.name);
    } catch (e) {
      console.error("[welcome] e-mail de boas-vindas falhou", e);
    }
  }
  redirect(safeNext(formData.get("next")) ?? "/conta");
}

export async function resendCode(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = email.safeParse(formData.get("email"));
  if (!parsed.success) return { error: "E-mail inv�lido." };
  const user = await db.user.findUnique({ where: { email: parsed.data } });
  // Resposta igual quer a conta exista ou nao.
  if (user && !user.emailVerifiedAt) {
    try {
      const sent = await sendCode(user.id, user.email, user.name);
      if (!sent) return { error: "Aguarde 1 minuto antes de pedir outro c�digo." };
    } catch (e) {
      console.error(e);
      return { error: "N�o foi poss�vel enviar o c�digo. Tente novamente." };
    }
  }
  return { info: "Se o e-mail existir, envi�mos um novo c�digo." };
}

export async function logIn(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = z.object({ email, password: z.string().min(1) }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "E-mail ou palavra-passe incorretos." };

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  const ok = await verifyPassword(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) return { error: "E-mail ou palavra-passe incorretos." };

  if (!user.emailVerifiedAt) {
    try {
      await sendCode(user.id, user.email, user.name);
    } catch (e) {
      console.error(e);
    }
    redirect(withNext(`/verificar?email=${encodeURIComponent(user.email)}`, safeNext(formData.get("next"))));
  }
  await createSession(user.id);
  redirect(safeNext(formData.get("next")) ?? (user.role === "ADMIN" ? "/admin" : "/conta"));
}

export async function logOut() {
  await destroySession();
  redirect("/");
}
