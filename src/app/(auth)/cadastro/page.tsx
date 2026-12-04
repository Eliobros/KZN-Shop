import Link from "next/link";
import { Suspense } from "react";
import { AuthForm, Field } from "@/components/AuthForm";
import { safeNext, withNext } from "@/lib/auth/redirect";
import { signUp } from "../actions";

async function SignUpForm({ searchParams }: Pick<PageProps<"/cadastro">, "searchParams">) {
  const next = safeNext((await searchParams).next);
  return (
    <>
      <h1 className="text-2xl font-black">Criar conta</h1>
      <AuthForm action={signUp} submitLabel="Criar conta">
        {next && <input type="hidden" name="next" value={next} />}
        <Field label="Nome" name="name" autoComplete="name" />
        <Field label="E-mail" name="email" type="email" autoComplete="email" />
        <Field label="Palavra-passe" name="password" type="password" minLength={8} autoComplete="new-password" />
        <Field label="Confirmar palavra-passe" name="confirm" type="password" autoComplete="new-password" />
      </AuthForm>
      <p className="text-sm text-muted">
        Já tem conta? <Link href={withNext("/entrar", next)} className="font-medium text-ink underline">Entrar</Link>
      </p>
    </>
  );
}

export default function Page(props: PageProps<"/cadastro">) {
  return (
    <Suspense fallback={<p className="text-muted">A carregar...</p>}>
      <SignUpForm searchParams={props.searchParams} />
    </Suspense>
  );
}
