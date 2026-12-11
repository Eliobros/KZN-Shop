"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { logOut } from "@/app/(auth)/actions";

type Props = { account: { name: string } | null };

export function MenuButton({ account }: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => setOpen(false);
  const link = "block border-b border-zinc-200 py-4 text-2xl font-semibold tracking-tight text-ink";

  return (
    <>
      <button
        type="button"
        aria-label="Abrir menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="p-2 text-ink"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Menu">
          <button aria-label="Fechar menu" onClick={close} className="absolute inset-0 bg-black/40" />
          <nav className="relative flex h-full w-full max-w-sm flex-col bg-white p-6">
            <button type="button" aria-label="Fechar menu" onClick={close} className="mb-6 self-end p-2 text-ink">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <Link href="/" onClick={close} className={link}>Início</Link>
            <Link href="/colecoes" onClick={close} className={link}>Coleções</Link>
            <Link href="/embaixadores" onClick={close} className={link}>Embaixadores</Link>
            {account ? (
              <>
                <Link href="/conta" onClick={close} className={link}>Olá, {account.name.split(" ")[0]}</Link>
                <form action={logOut} className="mt-6">
                  <button className="text-sm text-muted underline">Terminar sessão</button>
                </form>
              </>
            ) : (
              <>
                <Link href="/entrar" onClick={close} className={link}>Entrar</Link>
                <Link href="/cadastro" onClick={close} className={link}>Criar conta</Link>
              </>
            )}
          </nav>
        </div>
      )}
    </>
  );
}
