"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { CODE_REGEX, MAX_PERCENT, normalizeCode } from "@/lib/discounts";

export type DiscountFormState = { error?: string } | undefined;

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.");

const schema = z
  .object({
    codigo: z.string().transform(normalizeCode).pipe(z.string().regex(CODE_REGEX, "Código: 3 a 30 letras, números, - ou _.")),
    descricao: z.string().trim().min(2, "Indique o nome da campanha.").max(100),
    tipo: z.enum(["PERCENTAGEM", "VALOR_FIXO"], { error: "Escolha o tipo." }),
    valor: z.number({ error: "Valor inválido." }).positive("O valor deve ser maior que zero.").max(10_000_000),
    minimoCompra: z.number({ error: "Compra mínima inválida." }).min(0).max(10_000_000),
    inicio: day.or(z.literal("")),
    fim: day.or(z.literal("")),
    limiteUsos: z.number().int("O limite deve ser inteiro.").positive("O limite deve ser maior que zero.").nullable(),
    ativo: z.boolean(),
  })
  .refine((d) => d.tipo !== "PERCENTAGEM" || d.valor <= MAX_PERCENT, { message: `A percentagem máxima é ${MAX_PERCENT}%.`, path: ["valor"] })
  .refine((d) => !d.inicio || !d.fim || d.inicio <= d.fim, { message: "A data de fim deve ser depois da data de início.", path: ["fim"] });

const num = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim().replace(",", ".");
  return s === "" ? NaN : Number(s);
};

export async function saveDiscount(_: DiscountFormState, formData: FormData): Promise<DiscountFormState> {
  await requireAdmin();
  const limite = String(formData.get("limiteUsos") ?? "").trim();
  const parsed = schema.safeParse({
    codigo: String(formData.get("codigo") ?? ""),
    descricao: String(formData.get("descricao") ?? ""),
    tipo: String(formData.get("tipo") ?? ""),
    valor: num(formData.get("valor")),
    minimoCompra: formData.get("minimoCompra") === "" ? 0 : num(formData.get("minimoCompra")),
    inicio: String(formData.get("inicio") ?? ""),
    fim: String(formData.get("fim") ?? ""),
    limiteUsos: limite === "" ? null : Number(limite),
    ativo: formData.get("ativo") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { inicio, fim, ...d } = parsed.data;

  // Datas no fuso de Mocambique (UTC+2): inicio as 00:00, fim as 23:59:59.
  const data = {
    ...d,
    inicioEm: inicio ? new Date(`${inicio}T00:00:00+02:00`) : null,
    fimEm: fim ? new Date(`${fim}T23:59:59+02:00`) : null,
  };
  const id = String(formData.get("id") ?? "");

  try {
    if (id) await db.discountCode.update({ where: { id }, data });
    else await db.discountCode.create({ data });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2002") return { error: "Já existe um código com este nome." };
      if (e.code === "P2025") return { error: "Código não encontrado." };
    }
    console.error(e);
    return { error: "Não foi possível guardar o código." };
  }

  revalidatePath("/admin/descontos");
  redirect("/admin/descontos");
}

export async function deleteDiscount(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (/^[a-f\d]{24}$/i.test(id)) await db.discountCode.deleteMany({ where: { id } });
  revalidatePath("/admin/descontos");
}

export async function toggleDiscount(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!/^[a-f\d]{24}$/i.test(id)) return;
  const current = await db.discountCode.findUnique({ where: { id }, select: { ativo: true } });
  if (current) await db.discountCode.update({ where: { id }, data: { ativo: !current.ativo } });
  revalidatePath("/admin/descontos");
}
