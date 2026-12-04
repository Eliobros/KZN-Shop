import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/session";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";

export const metadata: Metadata = { title: "Checkout | KZN Shop" };

async function Checkout() {
  const user = await requireUser("/checkout");
  return <CheckoutForm defaultName={user.name} />;
}

export default function Page() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="mb-8 text-4xl font-black">Checkout</h1>
      <Suspense fallback={<p className="text-muted">A carregar...</p>}>
        <Checkout />
      </Suspense>
    </main>
  );
}
