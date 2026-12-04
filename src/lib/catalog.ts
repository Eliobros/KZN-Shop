import { slugify } from "./format";

export const CATEGORIAS = [
  "Camisas",
  "Camisas Oversize",
  "Camisolas",
  "Camisolas com Zíper",
  "Calções",
  "Bonés",
  "Polo's",
  "Blusões",
] as const;

export const COLECOES = ["KZN", "The Gentle Woman", "The Gentle Man"] as const;

export const TAMANHOS = ["XS", "S", "M", "L", "XL", "XXL", "Único"] as const;

export const CORES = ["Preto", "Branco", "Cinza", "Bege", "Rosa", "Azul", "Verde", "Vermelho", "Castanho"] as const;

export type Categoria = (typeof CATEGORIAS)[number];
export type Colecao = (typeof COLECOES)[number];

/** Valores usados nos URLs de filtro, ex.: /colecoes?categoria=camisas-oversize */
export const categoriaSlug = (c: string) => slugify(c);
export const colecaoSlug = (c: string) => slugify(c);
export const categoriaFromSlug = (s?: string) => CATEGORIAS.find((c) => slugify(c) === s);
export const colecaoFromSlug = (s?: string) => COLECOES.find((c) => slugify(c) === s);

export const PROVINCIAS = [
  "Maputo Cidade",
  "Maputo Província",
  "Gaza",
  "Inhambane",
  "Sofala",
  "Manica",
  "Tete",
  "Zambézia",
  "Nampula",
  "Cabo Delgado",
  "Niassa",
] as const;

export const METODOS_ENTREGA = ["DOMICILIO", "LEVANTAMENTO"] as const;