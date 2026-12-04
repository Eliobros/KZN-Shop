import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth/session";
import { CartButton } from "./cart/CartButton";
import { MenuButton } from "./MenuButton";

function HeaderView({ account }: { account: { name: string } | null }) {
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" aria-label="KZN Shop, página inicial" className="text-2xl font-black tracking-tighter text-ink">
          KZN
        </Link>
        <div className="flex items-center gap-1">
          <CartButton />
          <MenuButton account={account} />
        </div>
      </div>
    </header>
  );
}

async function HeaderWithUser() {
  const user = await getCurrentUser();
  return <HeaderView account={user ? { name: user.name } : null} />;
}

export function Header() {
  return (
    <Suspense fallback={<HeaderView account={null} />}>
      <HeaderWithUser />
    </Suspense>
  );
}
