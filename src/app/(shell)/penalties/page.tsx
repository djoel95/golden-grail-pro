import { prisma } from "@/lib/db";
import { formatAmount, formatDate } from "@/lib/format";
import { PENALTY_LEVEL_OPTIONS } from "@/lib/penalty-levels";
import {
  createPenalty,
  markPenaltyPaidForm,
  markPenaltyUnpaidForm,
} from "./actions";

export default async function PenaltiesPage() {
  const [players, penalties] = await Promise.all([
    prisma.player.findMany({
      where: { active: true },
      orderBy: { nick: "asc" },
      select: { id: true, nick: true, penaltyLevel: true },
    }),
    prisma.penalty.findMany({
      orderBy: [{ penaltyDate: "desc" }],
      take: 100,
      include: {
        player: { select: { nick: true } },
      },
    }),
  ]);

  const pendingTotal = penalties
    .filter((p) => !p.paid)
    .reduce((s, p) => s + p.amount, 0n);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Multas</h1>
        <p className="mt-2 text-sm text-[color:var(--muted)]">
          Registro de quién fue multado, nivel, monto y si ya pagó al gremio.
        </p>
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
          <div className="text-xs text-[color:var(--muted)]">Multas pendientes</div>
          <div className="mt-2 text-2xl font-semibold text-amber-200">
            {formatAmount(pendingTotal)} silver
          </div>
          <div className="mt-1 text-sm text-[color:var(--muted)]">
            {penalties.filter((p) => !p.paid).length} registros sin pagar
          </div>
        </div>
        <div className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5 text-sm text-[color:var(--muted)]">
          <div className="font-medium text-[color:var(--foreground)]">
            Niveles (Excel)
          </div>
          <ul className="mt-2 space-y-1">
            <li>Nivel 1 → 500.000</li>
            <li>Nivel 2 → 3.000.000</li>
            <li>Nivel 3 → 6.000.000</li>
            <li>Nivel 4 → 1.000.000</li>
          </ul>
        </div>
      </section>

      <section className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
        <h2 className="text-sm font-medium">Registrar multa</h2>
        <form action={createPenalty} className="mt-4 grid gap-3 md:grid-cols-2">
          <select
            name="playerId"
            required
            className="h-10 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm outline-none focus:border-[color:var(--gold)]"
          >
            <option value="">Jugador...</option>
            {players.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nick}
                {p.penaltyLevel ? ` (${p.penaltyLevel})` : ""}
              </option>
            ))}
          </select>
          <select
            name="level"
            required
            className="h-10 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm outline-none focus:border-[color:var(--gold)]"
            defaultValue="Nivel 1"
          >
            {PENALTY_LEVEL_OPTIONS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <input
            name="penaltyDate"
            type="date"
            className="h-10 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm outline-none focus:border-[color:var(--gold)]"
          />
          <input
            name="amount"
            className="h-10 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm outline-none focus:border-[color:var(--gold)]"
            placeholder="Monto custom (opcional)"
          />
          <input
            name="notes"
            className="h-10 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm outline-none focus:border-[color:var(--gold)] md:col-span-2"
            placeholder="Motivo / notas"
          />
          <button className="h-10 rounded-lg bg-[color:var(--gold)] px-4 text-sm font-medium text-black hover:opacity-95 md:col-span-2 md:w-fit">
            Guardar multa
          </button>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)]">
        <div className="border-b border-[color:var(--card-border)] px-5 py-3 text-sm font-medium">
          Historial ({penalties.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-[color:var(--muted)]">
              <tr className="border-b border-[color:var(--card-border)]">
                <th className="px-5 py-3">Fecha</th>
                <th className="px-5 py-3">Nick</th>
                <th className="px-5 py-3">Nivel</th>
                <th className="px-5 py-3">Monto</th>
                <th className="px-5 py-3">Notas</th>
                <th className="px-5 py-3">Estado</th>
                <th className="px-5 py-3">Acción</th>
              </tr>
            </thead>
            <tbody>
              {penalties.map((p) => (
                <tr
                  key={p.id}
                  className="border-b border-[color:var(--card-border)] last:border-b-0"
                >
                  <td className="px-5 py-3 text-[color:var(--muted)]">
                    {formatDate(p.penaltyDate)}
                  </td>
                  <td className="px-5 py-3 font-medium">{p.player.nick}</td>
                  <td className="px-5 py-3">{p.level}</td>
                  <td className="px-5 py-3">{formatAmount(p.amount)}</td>
                  <td className="max-w-[200px] truncate px-5 py-3 text-[color:var(--muted)]">
                    {p.notes ?? "—"}
                  </td>
                  <td className="px-5 py-3">
                    {p.paid ? (
                      <span className="text-emerald-300">Pagada</span>
                    ) : (
                      <span className="text-amber-200">Pendiente</span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    {p.paid ? (
                      <form action={markPenaltyUnpaidForm}>
                        <input type="hidden" name="penaltyId" value={p.id} />
                        <button className="text-xs text-[color:var(--muted)] hover:text-[color:var(--foreground)]">
                          Marcar pendiente
                        </button>
                      </form>
                    ) : (
                      <form action={markPenaltyPaidForm}>
                        <input type="hidden" name="penaltyId" value={p.id} />
                        <button className="h-8 rounded-lg border border-[color:var(--gold)] bg-[color:var(--gold-soft)] px-2 text-xs">
                          ✓ Pagada
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {penalties.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-[color:var(--muted)]">
            Aún no hay multas registradas.
          </div>
        ) : null}
      </section>
    </div>
  );
}
