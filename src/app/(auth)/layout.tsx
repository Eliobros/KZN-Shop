export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="bg-ice py-16">
      <div className="mx-auto flex w-full max-w-sm flex-col gap-6 rounded-lg border border-zinc-200 bg-white p-8">
        {children}
      </div>
    </main>
  );
}
