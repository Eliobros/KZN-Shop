"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { CATEGORIAS, COLECOES } from "@/lib/catalog";
import { isOwnCloudinaryUrl } from "@/lib/cloudinary";
import { slugify } from "@/lib/format";

export type ProductFormState = { error?: string } | undefined;

const imageUrl = z.string().refine(isOwnCloudinaryUrl, "Imagem inválida. Envie-a pelo formulário.");
const tag = z.string().trim().min(1).max(30);

const schema = z.object({
  nome: z.string().trim().min(2, "Indique o nome do produto.").max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "O slug só pode ter letras minúsculas, números e hífens."),
  preco: z.number({ error: "Preço inválido." }).positive("O preço deve ser maior que zero.").max(10_000_000),
  categoria: z.enum(CATEGORIAS, { error: "Escolha uma categoria." }),
  colecao: z.enum(COLECOES, { error: "Escolha uma coleção." }),
  imagemPrincipal: z.string().min(1, "Envie a imagem principal.").pipe(imageUrl),
  galeria: z.array(imageUrl).max(12, "No máximo 12 imagens na galeria."),
  tamanhos: z.array(tag).min(1, "Escolha pelo menos um tamanho.").max(12),
  cores: z.array(tag).min(1, "Escolha pelo menos uma cor.").max(20),
  tecido: z.string().trim().max(100),
  descricaoCurta: z.string().trim().min(1, "Escreva a descrição curta.").max(200, "Descrição curta: máximo 200 caracteres."),
  descricao: z.string().trim().min(1, "Escreva a descrição completa.").max(5000),
  estoque: z.number({ error: "Estoque inválido." }).int("O estoque deve ser inteiro.").min(0, "O estoque não pode ser negativo."),
  ativo: z.boolean(),
});

function parse(formData: FormData) {
  const text = (k: string) => String(formData.get(k) ?? "");
  const nome = text("nome");
  const num = (k: string) => (text(k).trim() === "" ? NaN : Number(text(k).replace(",", ".")));
  return schema.safeParse({
    nome,
    slug: text("slug").trim() || slugify(nome),
    preco: num("preco"),
    categoria: text("categoria"),
    colecao: text("colecao"),
    imagemPrincipal: text("imagemPrincipal"),
    galeria: formData.getAll("galeria").map(String).filter(Boolean),
    tamanhos: [...new Set(formData.getAll("tamanhos").map(String))],
    cores: [...new Set(formData.getAll("cores").map(String))],
    tecido: text("tecido"),
    descricaoCurta: text("descricaoCurta"),
    descricao: text("descricao"),
    estoque: num("estoque"),
    ativo: formData.get("ativo") === "on",
  });
}

export async function saveProduct(_: ProductFormState, formData: FormData): Promise<ProductFormState> {
  await requireAdmin();
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { tecido, ...rest } = parsed.data;
  const data = { ...rest, tecido: tecido || null };
  const id = String(formData.get("id") ?? "");

  try {
    if (id) await db.product.update({ where: { id }, data });
    else await db.product.create({ data });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2002") return { error: "Já existe um produto com este slug. Altere o slug." };
      if (e.code === "P2025") return { error: "Produto não encontrado." };
    }
    console.error(e);
    return { error: "Não foi possível guardar o produto." };
  }

  revalidatePath("/admin/produtos");
  redirect("/admin/produtos");
}

export async function deleteProduct(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (id) await db.product.deleteMany({ where: { id } });
  revalidatePath("/admin/produtos");
}
