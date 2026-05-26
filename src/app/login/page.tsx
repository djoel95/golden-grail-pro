import { loginWithPin } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="flex-1">
      <div className="mx-auto flex w-full max-w-md flex-col px-6 py-16">
        <div className="rounded-2xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[color:var(--card-border)] px-3 py-1 text-xs text-[color:var(--muted)]">
            <span className="h-2 w-2 rounded-full bg-[color:var(--gold)]" />
            Golden Grail • Admin
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight">
            Acceso administrador
          </h1>
          <p className="mt-2 text-sm text-[color:var(--muted)]">
            Ingresa tu PIN para gestionar miembros, actividades y pagos.
          </p>

          <form action={loginWithPin} className="mt-6 space-y-3">
            <label className="block text-sm">
              <span className="text-[color:var(--muted)]">PIN</span>
              <input
                name="pin"
                type="password"
                inputMode="numeric"
                autoComplete="current-password"
                className="mt-2 h-11 w-full rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm outline-none focus:border-[color:var(--gold)]"
                placeholder="••••"
                required
              />
            </label>

            {error ? (
              <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
                PIN incorrecto.
              </div>
            ) : null}

            <button className="h-11 w-full rounded-lg bg-[color:var(--gold)] text-sm font-medium text-black hover:opacity-95">
              Entrar
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-[color:var(--muted)]">
          Consejo: cambia <code>ADMIN_PIN</code> en tu <code>.env</code>.
        </p>
      </div>
    </main>
  );
}

