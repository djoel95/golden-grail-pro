import Link from "next/link";
import { formatAmount } from "@/lib/format";
import { getWeekBounds, formatWeekLabel, shiftWeek } from "@/lib/week";
import { getWeeklyParticipationStats } from "@/lib/services/weekly-stats";

export default async function WeeklyPage({
  searchParams,
}: {
  searchParams: Promise<{ offset?: string }>;
}) {
  const { offset: offsetRaw } = await searchParams;
  const offset = Number(offsetRaw ?? "0") || 0;

  const bounds =
    offset === 0 ? getWeekBounds() : shiftWeek(getWeekBounds(), offset);
  const stats = await getWeeklyParticipationStats(bounds.start, bounds.end);

  const label = formatWeekLabel(bounds.start, bounds.end);
  const prevOffset = offset - 1;
  const nextOffset = offset + 1;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Premios semanales
          </h1>
          <p className="mt-2 text-sm text-[color:var(--muted)]">
            Top 5 por <strong className="font-medium text-[color:var(--foreground)]">asistencias</strong> en actividades con fecha dentro de esta semana.
            El bono ={" "}
            <span className="text-[color:var(--foreground)]">
              {Math.round(stats.weeklyBonusRate * 100)}%
            </span>{" "}
            de impuestos de esas mismas actividades (configurable en Ajustes).
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/weekly?offset=${prevOffset}`}
            className="h-10 rounded-lg border border-[color:var(--card-border)] bg-[color:var(--card)] px-3 text-sm leading-10 hover:border-[color:var(--gold)]"
          >
            ← Semana anterior
          </Link>
          {offset !== 0 ? (
            <Link
              href="/weekly"
              className="h-10 rounded-lg border border-[color:var(--card-border)] bg-[color:var(--card)] px-3 text-sm leading-10 hover:border-[color:var(--gold)]"
            >
              Semana actual
            </Link>
          ) : null}
          <Link
            href={`/weekly?offset=${nextOffset}`}
            className="h-10 rounded-lg border border-[color:var(--card-border)] bg-[color:var(--card)] px-3 text-sm leading-10 hover:border-[color:var(--gold)]"
          >
            Semana siguiente →
          </Link>
        </div>
      </div>

      <div className="inline-flex rounded-full border border-[color:var(--card-border)] bg-[color:var(--card)] px-3 py-1 text-xs text-[color:var(--muted)]">
        {label} (UTC)
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
          <div className="text-xs text-[color:var(--muted)]">
            Impuestos recaudados (semana)
          </div>
          <div className="mt-2 text-xl font-semibold">
            {formatAmount(stats.totalTaxCollected)}
          </div>
          <div className="mt-1 text-xs text-[color:var(--muted)]">
            Scout {Math.round(stats.taxScout * 100)}% + Premios{" "}
            {Math.round(stats.premios * 100)}%
          </div>
        </div>
        <div className="rounded-xl border border-[color:var(--gold)] bg-[color:var(--gold-soft)] p-5">
          <div className="text-xs text-[color:var(--muted)]">
            Fondo premios semana ({Math.round(stats.weeklyBonusRate * 100)}%)
          </div>
          <div className="mt-2 text-2xl font-semibold text-[color:var(--gold)]">
            {formatAmount(stats.bonusPool)}
          </div>
          <div className="mt-1 text-sm text-[color:var(--muted)]">
            {stats.top5.length > 0
              ? `${formatAmount(stats.bonusPerWinner)} c/u (top ${stats.top5.length})`
              : "Sin ganadores aún"}
          </div>
        </div>
        <div className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
          <div className="text-xs text-[color:var(--muted)]">Actividad</div>
          <div className="mt-2 text-xl font-semibold">
            {stats.totalParticipations} asistencias
          </div>
          <div className="mt-1 text-sm text-[color:var(--muted)]">
            {stats.activitiesInWeek} actividades · {stats.uniquePlayers} jugadores
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
        <h2 className="text-sm font-medium">Top 5 participación (semana)</h2>
        <ol className="mt-4 space-y-3">
          {stats.top5.map((row, i) => (
            <li
              key={row.playerId}
              className="flex items-center justify-between rounded-lg border border-[color:var(--card-border)] bg-black/10 px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[color:var(--gold)] bg-[color:var(--gold-soft)] text-sm font-semibold">
                  {i + 1}
                </span>
                <div>
                  <div className="font-medium">{row.nick}</div>
                  <div className="text-xs text-[color:var(--muted)]">
                    {row.count} actividad{row.count === 1 ? "" : "es"}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-medium text-[color:var(--gold)]">
                  {formatAmount(stats.bonusPerWinner)}
                </div>
                <div className="text-xs text-[color:var(--muted)]">premio est.</div>
              </div>
            </li>
          ))}
          {stats.top5.length === 0 ? (
            <li className="text-sm text-[color:var(--muted)]">
              No hay actividades con fecha en esta semana. Crea actividades nuevas con
              fecha en <Link href="/activities/new" className="text-[color:var(--gold)] underline">Nueva actividad</Link> para que cuenten aquí.
            </li>
          ) : null}
        </ol>
      </section>

      {stats.ranked.length > 5 ? (
        <section className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
          <h2 className="text-sm font-medium text-[color:var(--muted)]">
            Resto del ranking (hasta 20)
          </h2>
          <ul className="mt-3 space-y-1 text-sm">
            {stats.ranked.slice(5).map((r, i) => (
              <li key={r.playerId} className="flex justify-between py-1">
                <span>
                  {i + 6}. {r.nick}
                </span>
                <span className="text-[color:var(--muted)]">{r.count}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
