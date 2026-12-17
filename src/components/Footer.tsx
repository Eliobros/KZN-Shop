import Image from "next/image";
import Link from "next/link";
import { COLECOES, colecaoSlug } from "@/lib/catalog";
import { SUPPORT_EMAIL, storeWhatsapp } from "@/lib/site";

const BRAND_PHRASE = "Streetwear de impacto e elegância clássica moderna, feito em Moçambique.";

const help = [
  { label: "Criar conta", href: "/cadastro" },
  { label: "Entrar", href: "/entrar" },
  { label: "Os meus pedidos", href: "/conta" },
];

function ColumnTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-white">{children}</h2>;
}

function WhatsappIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 20.5l1.7-5.4A8.4 8.4 0 1 1 21 11.5z" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 6 9-6" />
    </svg>
  );
}

export function Footer() {
  const number = storeWhatsapp();
  const chat = number ? `https://wa.me/${number}` : null;
  const hello = chat ? `${chat}?text=${encodeURIComponent("Olá! Gostaria de falar com a KZN Shop.")}` : null;
  const link = "text-sm text-zinc-400 transition-colors hover:text-white";

  return (
    <footer className="bg-ink text-zinc-400">
      <div className="mx-auto max-w-6xl px-6 pb-8 pt-16">
        {/* Chamada para contacto */}
        <div className="flex flex-col gap-6 border-b border-zinc-800 pb-12 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-zinc-500">Fale connosco</p>
            <p className="mt-3 max-w-md text-2xl font-black leading-tight text-white sm:text-3xl">Dúvidas sobre um pedido ou uma peça?</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            {chat && hello && (
              <a
                href={hello}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-ink transition-colors hover:bg-zinc-200"
              >
                <WhatsappIcon />
                Falar no WhatsApp
              </a>
            )}
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-zinc-900"
            >
              <MailIcon />
              {SUPPORT_EMAIL}
            </a>
          </div>
        </div>

        {/* Colunas */}
        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <Link href="/" aria-label="KZN Shop, página inicial" className="inline-block">
              <Image src="/logo-kzn.png" alt="KZN" width={516} height={247} className="h-14 w-auto" />
            </Link>
            <p className="mt-4 max-w-xs text-sm">{BRAND_PHRASE}</p>
          </div>

          <nav aria-label="Coleções">
            <ColumnTitle>Coleções</ColumnTitle>
            <ul className="mt-4 flex flex-col gap-2.5">
              {COLECOES.map((c) => (
                <li key={c}><Link href={`/colecoes?colecao=${colecaoSlug(c)}`} className={link}>{c}</Link></li>
              ))}
              <li><Link href="/colecoes" className={link}>Ver tudo</Link></li>
              <li><Link href="/embaixadores" className={link}>Embaixadores</Link></li>
            </ul>
          </nav>

          <nav aria-label="Ajuda">
            <ColumnTitle>Ajuda</ColumnTitle>
            <ul className="mt-4 flex flex-col gap-2.5">
              {help.map((h) => (
                <li key={h.href}><Link href={h.href} className={link}>{h.label}</Link></li>
              ))}
              <li><a href={`mailto:${SUPPORT_EMAIL}`} className={link}>Suporte</a></li>
            </ul>
          </nav>

          <div>
            <ColumnTitle>Visite-nos</ColumnTitle>
            <ul className="mt-4 flex flex-col gap-2.5 text-sm">
              {chat && (
                <li>
                  <a href={chat} target="_blank" rel="noopener noreferrer" className={link}>WhatsApp +{number}</a>
                </li>
              )}
              <li><a href={`mailto:${SUPPORT_EMAIL}`} className={link}>{SUPPORT_EMAIL}</a></li>
              <li>Moçambique</li>
              <li>Pagamento por M-Pesa</li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-zinc-800 pt-6 text-xs text-zinc-500 sm:flex-row sm:justify-between">
          <p>© 2026 KZN SHOP. Todos os direitos reservados.</p>
          <p>Feito em Moçambique</p>
        </div>
      </div>
    </footer>
  );
}
