import Image from "next/image";
import Link from "next/link";
import { COLECOES, colecaoSlug } from "@/lib/catalog";
import { btnPrimary } from "@/components/ui";
import { normalizeWhatsappNumber } from "@/lib/whatsapp";

const BRAND_PHRASE = "Streetwear de impacto e elegância clássica moderna, feito em Moçambique.";

const help = [
  { label: "Criar conta", href: "/cadastro" },
  { label: "Entrar", href: "/entrar" },
  { label: "Os meus pedidos", href: "/conta" },
];

function ColumnTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-ink">{children}</h2>;
}

export function Footer() {
  const number = normalizeWhatsappNumber(process.env.NEXT_PUBLIC_STORE_WHATSAPP);
  const chat = number ? `https://wa.me/${number}` : null;
  const hello = chat ? `${chat}?text=${encodeURIComponent("Olá! Gostaria de falar com a KZN Shop.")}` : null;
  const link = "text-sm text-muted hover:text-ink";

  return (
    <footer className="border-t border-zinc-200 bg-ice">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-1">
          <Link href="/" aria-label="KZN Shop, página inicial" className="inline-block"><Image src="/logo-kzn.png" alt="KZN" width={516} height={247} className="h-12 w-auto" /></Link>
          <p className="mt-3 max-w-xs text-sm text-muted">{BRAND_PHRASE}</p>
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
          </ul>
        </nav>

        <div>
          <ColumnTitle>Visite-nos</ColumnTitle>
          {chat && hello ? (
            <div className="mt-4 flex flex-col items-start gap-3">
              <a href={chat} target="_blank" rel="noopener noreferrer" className={btnPrimary}>WhatsApp</a>
              <a href={hello} target="_blank" rel="noopener noreferrer" className={`${link} underline`}>Fale connosco</a>
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted">Contacto em breve.</p>
          )}
        </div>
      </div>

      <div className="border-t border-zinc-200">
        <p className="mx-auto max-w-6xl px-6 py-5 text-xs text-muted">© 2026 KZN SHOP</p>
      </div>
    </footer>
  );
}
