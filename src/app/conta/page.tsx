import { Suspense } from "react";
import { OrderHistory } from "@/components/account/OrderHistory";
import { btnSecondary } from "@/components/ui";
import { requireUser } from "@/lib/auth/session";
import { getServerNow, getUserOrders } from "@/lib/orders-view";
import { logOut } from "../(auth)/actions";

async function Account() {
  const user = await requireUser("/conta");
  const orders = await getUserOrders(user.id, { sync: true });
  const now = await getServerNow();

  return (
    <>
      <h1 className="text-2xl font-black">Olá, {user.name}</h1>
      <p className="mt-2 text-sm text-muted">{user.email}</p>

      <h2 className="mb-4 mt-10 text-lg font-black">Os meus pedidos</h2>
      <OrderHistory initial={orders} serverNow={now} />

      <form action={logOut} className="mt-10">
        <button className={btnSecondary}>Terminar sessão</button>
      </form>
    </>
  );
}

export default function Page() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Suspense fallback={<p className="text-muted">A carregar...</p>}>
        <Account />
      </Suspense>
    </main>
  );
}
