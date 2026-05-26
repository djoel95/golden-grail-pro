import Link from "next/link";
import { TreasuryCard } from "@/components/dashboard/TreasuryCard";
import { formatAmount } from "@/lib/format";
import { getDashboardStats } from "@/lib/services/stats";
import { getTreasurySummary } from "@/lib/services/treasury";

export default async function Home() {
  const [stats, treasury] = await Promise.all([
    getDashboardStats(),
    getTreasurySummary(),
  ]);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8">
      <div>
        <div className="inline-flex items-center gap-2 rounded-full border border-[color:var(--card-border)] bg-[color:var(--card)] px-3 py-1 text-xs text-[color:var(--muted)]">
          <span className="h-2 w-2 rounded-full bg-[color:var(--gold)]" />
          Golden Grail PRO · En vivo
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-2 max-w-xl text-sm text-[color:var(--muted)]">
          Resumen del gremio conectado a Neon.
        </p>
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
          <div className="text-xs text-[color:var(--muted)]">Pendiente ahora</div>
          <div className="mt-2 text-xl font-semibold text-[color:var(--gold)]">
            {formatAmount(stats.pendingSilver)}
          </div>
          <div className="mt-1 text-sm text-[color:var(--muted)]">
            + {formatAmount(stats.pendingItems)} items
          </div>
        </div>
        <div className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
          <div className="text-xs text-[color:var(--muted)]">Actividades</div>
          <div className="mt-2 text-2xl font-semibold">{stats.activityCount}</div>
          <div className="mt-1 text-sm text-[color:var(--muted)]">
            {stats.pendingActivities} con pagos pendientes
          </div>
        </div>
        <div className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
          <div className="text-xs text-[color:var(--muted)]">Miembros activos</div>
          <div className="mt-2 text-2xl font-semibold">{stats.playerCount}</div>
          <div className="mt-1 text-sm text-[color:var(--muted)]">
            Admin {Math.round(stats.discountTotal * 100)}% descuento
          </div>
        </div>
      </section>

      <TreasuryCard
        totalPremiosFund={treasury.totalPremiosFund}
        premiosSpent={treasury.premiosSpent}
        balance={treasury.balance}
        premiosRate={treasury.premiosRate}
        notes={treasury.notes}
      />

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
          <div className="text-xs text-[color:var(--muted)]">Loot histórico repartido</div>
          <div className="mt-2 text-lg font-semibold">
            {formatAmount(stats.totalDistributedSilver)} silver
          </div>
          <div className="text-sm text-[color:var(--muted)]">
            {formatAmount(stats.totalDistributedItems)} items
          </div>
        </div>
        <div className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
          <div className="text-sm font-medium">Accesos rápidos</div>
          <div className="mt-3 flex flex-wrap gap-2">
            <QuickLink href="/activities/new" label="Nueva actividad" primary />
            <QuickLink href="/payments" label="Panel pagos" />
            <QuickLink href="/members" label="Miembros" />
            <QuickLink href="/activities" label="Actividades" />
            <QuickLink href="/weekly" label="Top 5 semana" />
            <QuickLink href="/cofres" label="Cofres" />
            <QuickLink href="/penalties" label="Multas" />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
        <h2 className="text-sm font-medium">Top 10 asistencias</h2>
        <ol className="mt-4 space-y-2">
          {stats.top10.map((t, i) => (
            <li
              key={`${t.nick}-${i}`}
              className="flex items-center justify-between rounded-lg border border-[color:var(--card-border)] bg-black/10 px-4 py-2 text-sm"
            >
              <span>
                <span className="text-[color:var(--muted)]">{i + 1}.</span> {t.nick}
              </span>
              <span className="font-medium text-[color:var(--gold)]">{t.count}</span>
            </li>
          ))}
          {stats.top10.length === 0 ? (
            <li className="text-sm text-[color:var(--muted)]">Sin datos aún.</li>
          ) : null}
        </ol>
      </section>
    </div>
  );
}

function QuickLink({
  href,
  label,
  primary,
}: {
  href: string;
  label: string;
  primary?: boolean;
}) {
  return (
    <Link
      href={href}
      className={
        primary
          ? "rounded-lg bg-[color:var(--gold)] px-3 py-2 text-sm font-medium text-black hover:opacity-95"
          : "rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 py-2 text-sm hover:border-[color:var(--gold)]"
      }
    >
      {label}
    </Link>
  );
}
