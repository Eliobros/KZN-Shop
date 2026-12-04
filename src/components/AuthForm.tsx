"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/(auth)/actions";
import { btnPrimary, inputClass } from "./ui";

export function AuthForm({
  action,
  submitLabel,
  children,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  submitLabel: string;
  children: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="flex flex-col gap-4">
      {children}
      {state?.error && <p role="alert" className="text-sm font-medium text-ink underline decoration-wavy">{state.error}</p>}
      {state?.info && <p className="text-sm text-muted">{state.info}</p>}
      <button disabled={pending} className={btnPrimary}>
        {pending ? "Aguarde..." : submitLabel}
      </button>
    </form>
  );
}

export function Field(props: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const { label, ...input } = props;
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
      {label}
      <input {...input} required className={inputClass} />
    </label>
  );
}
