import Link from "next/link";
import { Suspense } from "react";
import { AuthForm, Field } from "@/components/AuthForm";
import { safeNext, withNext } from "@/lib/auth/redirect";
import { logIn } from "../actions";

async function LoginForm({ searchParams }: Pick<PageProps<"/entrar">, "searchParams">) {
  const next = safeNext((await searchParams).next);
  return (
    <>
      <h1 className="text-2xl font-black">Entrar</h1>
      <AuthForm action={logIn} submitLabel="Entrar">
        {next && <input type="hidden" name="next" value={next} />}
        <Field label="E-mail" name="email" type="email" autoComplete="email" />
        <Field label="Palavra-passe" name="password" type="password" autoComplete="current-password" />
      </AuthForm>
      <p className="text-sm text-muted">
        Ainda não tem conta? <Link href={withNext("/cadastro", next)} className="font-medium text-ink underline">Criar conta</Link>
      </p>
    </>
  );
}

export default function Page(props: PageProps<"/entrar">) {
  return (
    <Suspense fallback={<p className="text-muted">A carregar...</p>}>
      <LoginForm searchParams={props.searchParams} />
    </Suspense>
  );
}
