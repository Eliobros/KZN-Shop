import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { AmbassadorGallery } from "@/components/shop/AmbassadorGallery";
import { ProductCard } from "@/components/shop/ProductCard";
import { CategoryIcon, type CategoryIconName } from "@/components/shop/CategoryIcon";
import { btnPrimary, btnSecondary } from "@/components/ui";
import { categoriaSlug } from "@/lib/catalog";
import { getAmbassadorPhotos } from "@/lib/ambassadors";
import { formatMT } from "@/lib/format";
import { getCategoryMinPrices, getProducts } from "@/lib/products";

/* ------------------------------------------------------------------ *
 * CONTEUDO EDITAVEL
 * Categorias e produtos reais vem da base de dados quando existirem.
 * Os valores abaixo sao o texto e os precos por omissao.
 * ------------------------------------------------------------------ */

// Imagem de destaque do hero. Coloque o ficheiro em /public e indique o caminho, ex.: "/hero.jpg".
const HERO_IMAGE = "/foto_bg.jpg";
const HERO_TAG = "Novos Fatos de Treino KZN disponíveis.";

// `nome` tem de ser igual a uma categoria de src/lib/catalog.ts.
// `preco` so e usado enquanto a categoria ainda nao tem produtos cadastrados.
const CATEGORIES: { nome: string; preco: number; icon: CategoryIconName; badge?: string }[] = [
  { nome: "Camisas", preco: 750, icon: "camisa" },
  { nome: "Camisas Oversize", preco: 1200, icon: "oversize" },
  { nome: "Camisolas", preco: 1800, icon: "camisola" },
  { nome: "Camisolas com Zíper", preco: 1670, icon: "ziper" },
  { nome: "Calções", preco: 1500, icon: "calcao" },
  { nome: "Bonés", preco: 450, icon: "bone" },
  { nome: "Polo's", preco: 970, icon: "polo", badge: "A CONFIRMAR" },
  { nome: "Blusões", preco: 1700, icon: "blusao", badge: "EM BREVE" },
];

// Mostrados so enquanto ainda nao ha produtos cadastrados no admin.
const FEATURED_FALLBACK = [
  { nome: "Camisa Blessed", detalhe: "Coroa de espinhos" },
  { nome: "Camisa Blessed", detalhe: "Mãos em oração" },
  { nome: "Camisa Branca KZN", detalhe: "Polo's" },
  { nome: "Camisa normal", detalhe: "God is good all the time" },
];

const EXPERIENCE = [
  { n: "01", titulo: "Coleções Exclusivas", texto: "Peças de edição limitada, pensadas para quem não passa despercebido." },
  { n: "02", titulo: "Acesso a Membros", texto: "Crie a sua conta para comprar, acompanhar pedidos e receber novidades primeiro." },
  { n: "03", titulo: "Pagamentos Locais", texto: "Pague com M-Pesa e eMola, de forma simples e segura." },
];

/* ------------------------------------------------------------------ */

function Eyebrow({ children, light = false }: { children: React.ReactNode; light?: boolean }) {
  return (
    <p className={`text-xs font-medium uppercase tracking-[0.2em] ${light ? "text-zinc-400" : "text-muted"}`}>{children}</p>
  );
}

function CategoryGrid({ minPrices }: { minPrices: Record<string, number> }) {
  return (
    <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {CATEGORIES.map((c) => {
        const preco = minPrices[c.nome] ?? c.preco;
        return (
          <li key={c.nome}>
            <Link
              href={`/colecoes?categoria=${categoriaSlug(c.nome)}`}
              className="group relative flex h-full flex-col gap-4 rounded-lg border border-zinc-200 bg-white p-4 transition-colors hover:border-ink sm:p-5"
            >
              {c.badge && (
                <span className="absolute right-3 top-3 rounded bg-ink px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-white">
                  {c.badge}
                </span>
              )}
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-white">
                <CategoryIcon name={c.icon} />
              </span>
              <span>
                <span className="block text-sm font-semibold text-ink sm:text-base">{c.nome}</span>
                <span className="mt-1 block text-sm text-muted">{formatMT(preco)}</span>
              </span>
              <span className="mt-auto text-[11px] font-semibold uppercase tracking-wider text-ink">Ver peças →</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

async function Categories() {
  return <CategoryGrid minPrices={await getCategoryMinPrices()} />;
}

const carouselItem = "w-[68%] shrink-0 snap-start sm:w-[38%] lg:w-[24%]";

async function Featured() {
  const products = await getProducts({ take: 8 });

  return (
    <ul className="-mx-6 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-6 px-6 pb-4">
      {products.length > 0
        ? products.map((p) => (
            <li key={p.id} className={carouselItem}>
              <ProductCard product={p} />
            </li>
          ))
        : FEATURED_FALLBACK.map((p) => (
            <li key={p.detalhe} className={carouselItem}>
              <Link href="/colecoes" className="group block">
                <div className="aspect-[4/5] rounded-lg bg-zinc-200 transition-colors group-hover:bg-zinc-300" />
                <h3 className="mt-3 text-sm font-semibold text-ink">{p.nome}</h3>
                <p className="mt-0.5 text-xs text-muted">{p.detalhe}</p>
              </Link>
            </li>
          ))}
    </ul>
  );
}

async function Ambassadors() {
  const photos = await getAmbassadorPhotos({ take: 8 });
  return <AmbassadorGallery photos={photos} variant="carousel" />;
}

export default function Home() {
  return (
    <main>
      {/* 2. Hero */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:py-20 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div>
            <Eyebrow>KZN | The Gentle Man | The Gentle Woman</Eyebrow>
            <h1 className="mt-4 text-5xl font-black leading-[1.05] sm:text-7xl">A atitude é sua.</h1>
            <p className="mt-6 max-w-xl text-lg text-muted">
              Descubra as nossas coleções exclusivas. Moda streetwear de impacto e elegância clássica moderna para quem sabe o que quer.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/colecoes" className={btnPrimary}>Ver coleções</Link>
              <Link href="/cadastro" className={btnSecondary}>Criar conta para comprar</Link>
            </div>
          </div>

          <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-zinc-200">
            {HERO_IMAGE && <Image src={HERO_IMAGE} alt="Coleção KZN" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />}
            <span className="absolute bottom-4 left-4 right-4 rounded-lg bg-white px-4 py-3 text-sm font-semibold text-ink sm:right-auto">
              {HERO_TAG}
            </span>
          </div>
        </div>
      </section>

      {/* 3. Categorias */}
      <section className="bg-ice">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
          <Eyebrow>Categorias</Eyebrow>
          <h2 className="mt-3 text-3xl font-black sm:text-4xl">Escolha a sua peça por categoria.</h2>
          <Suspense fallback={<CategoryGrid minPrices={{}} />}>
            <Categories />
          </Suspense>
        </div>
      </section>

      {/* 4. Em destaque */}
      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
          <Eyebrow>Em destaque</Eyebrow>
          <h2 className="mt-3 text-3xl font-black sm:text-4xl">Lançamentos recentes.</h2>
          <Suspense fallback={<p className="mt-10 text-muted">A carregar...</p>}>
            <Featured />
          </Suspense>
          <div className="mt-6">
            <Link href="/colecoes" className={btnSecondary}>Ver toda a coleção</Link>
          </div>
        </div>
      </section>

      {/* Embaixadores */}
      <section className="bg-ice">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
          <Eyebrow>Embaixadores</Eyebrow>
          <h2 className="mt-3 text-3xl font-black sm:text-4xl">Quem veste KZN.</h2>
          <div className="mt-10">
            <Suspense fallback={<p className="text-muted">A carregar...</p>}>
              <Ambassadors />
            </Suspense>
          </div>
          <div className="mt-6">
            <Link href="/embaixadores" className={btnSecondary}>Ver todas as fotos</Link>
          </div>
        </div>
      </section>

      {/* 5. A experiencia KZN */}
      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
          <Eyebrow>A experiência KZN</Eyebrow>
          <h2 className="mt-3 max-w-2xl text-3xl font-black sm:text-4xl">Compre com segurança. Vista com confiança.</h2>
          <p className="mt-4 max-w-2xl text-muted">
            Entregamos em todo o território moçambicano. Escolha a entrega ao domicílio ou o levantamento, pague pelo telemóvel e acompanhe o seu pedido na sua conta.
          </p>
          <ul className="mt-10 grid gap-4 md:grid-cols-3">
            {EXPERIENCE.map((e) => (
              <li key={e.n} className="rounded-lg border border-zinc-200 bg-ice p-6">
                <span className="text-sm font-black text-muted">{e.n}</span>
                <h3 className="mt-3 text-lg font-black text-ink">{e.titulo}</h3>
                <p className="mt-2 text-sm text-muted">{e.texto}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 6. Autenticidade */}
      <section className="bg-ink text-white">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
          <Eyebrow light>Autenticidade</Eyebrow>
          <h2 className="mt-3 max-w-2xl text-3xl font-black text-white sm:text-5xl">Feito para quem tem atitude.</h2>
          <p className="mt-5 max-w-xl text-zinc-300">
            Cada peça KZN nasce para marcar presença. Qualidade, estilo e identidade moçambicana em cada detalhe.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/cadastro" className={btnSecondary}>Criar Conta / Entrar</Link>
            <Link
              href="/colecoes"
              className="inline-flex items-center justify-center rounded-lg border border-zinc-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-ink-hover"
            >
              Explorar Coleção
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
