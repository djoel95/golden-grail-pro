import Link from "next/link";
import { logout } from "@/app/login/actions";
import BackNav from "@/components/layout/BackNav";

function NavLink({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="flex h-10 items-center rounded-lg px-3 text-sm text-[color:var(--muted)] hover:bg-white/5 hover:text-[color:var(--foreground)]"
    >
      {label}
    </Link>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full flex">
      <aside className="hidden w-64 shrink-0 border-r border-[color:var(--card-border)] bg-black/30 p-4 md:block">
        <div className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-4">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-lg bg-[color:var(--gold)]/15 ring-1 ring-[color:var(--gold)]/40" />
            <div>
              <div className="text-sm font-semibold tracking-tight">
                Golden Grail PRO
              </div>
              <div className="text-xs text-[color:var(--muted)]">Admin</div>
            </div>
          </div>

          <nav className="mt-4 space-y-1">
            <NavLink href="/" label="Dashboard" />
            <NavLink href="/members" label="Miembros" />
            <NavLink href="/cofres" label="Cofres" />
            <NavLink href="/activities" label="Actividades" />
            <NavLink href="/payments" label="Pagos" />
            <NavLink href="/weekly" label="Semana / Top 5" />
            <NavLink href="/penalties" label="Multas" />
            <NavLink href="/settings" label="Configuración" />
          </nav>
        </div>

        <form action={logout} className="mt-4">
          <button className="h-10 w-full rounded-lg border border-[color:var(--card-border)] bg-[color:var(--card)] px-3 text-sm text-[color:var(--foreground)] hover:border-[color:var(--gold)]">
            Cerrar sesión
          </button>
        </form>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-[color:var(--card-border)] bg-black/20 px-6 py-4">
          <div className="text-sm text-[color:var(--muted)]">
            Golden Grail • Sistema de Pagos PRO
          </div>
          <div className="hidden md:block">
            <div className="inline-flex items-center gap-2 rounded-full border border-[color:var(--card-border)] bg-[color:var(--card)] px-3 py-1 text-xs text-[color:var(--muted)]">
              <span className="h-2 w-2 rounded-full bg-[color:var(--gold)]" />
              Conectado
            </div>
          </div>
        </header>

        <main className="flex-1 px-6 py-8">
          <BackNav />
          {children}
        </main>
      </div>
    </div>
  );
}

