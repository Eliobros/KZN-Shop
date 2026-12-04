import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { inputClass } from "@/components/ui";
import { safeNext } from "@/lib/auth/redirect";
import { resendCode, verifyEmail } from "../actions";

async function VerifyContent({ searchParams }: Pick<PageProps<"/verificar">, "searchParams">) {
  const raw = (await searchParams).email;
  const email = typeof raw === "string" ? raw : "";
  const next = safeNext((await searchParams).next);
  return (
    <>
      <h1 className="text-2xl font-black">Verifique o seu e-mail</h1>
      <p className="text-sm text-muted">Enviámos um código de 6 dígitos para <strong>{email}</strong>.</p>
      <AuthForm action={verifyEmail} submitLabel="Verificar">
        <input type="hidden" name="email" value={email} />
        {next && <input type="hidden" name="next" value={next} />}
        <label className="flex flex-col gap-1 text-sm font-medium">
          Código
          <input
            name="code"
            required
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            autoComplete="one-time-code"
            className={`${inputClass} text-center text-2xl tracking-[0.5em]`}
          />
        </label>
      </AuthForm>
      <AuthForm action={resendCode} submitLabel="Reenviar código">
        <input type="hidden" name="email" value={email} />
      </AuthForm>
    </>
  );
}

export default function Page(props: PageProps<"/verificar">) {
  return (
    <Suspense fallback={<p>A carregar...</p>}>
      <VerifyContent searchParams={props.searchParams} />
    </Suspense>
  );
}