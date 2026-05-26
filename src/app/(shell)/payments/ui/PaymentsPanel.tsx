"use client";

import { Fragment, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatAmount, formatDate } from "@/lib/format";
import type { SerializedPlayerPaymentSummary } from "@/lib/services/payments";
import { markParticipantPaid, markPlayerAllPaid } from "../actions";

type Props = {
  rows: SerializedPlayerPaymentSummary[];
};

function hasDebt(row: SerializedPlayerPaymentSummary) {
  return BigInt(row.pendingSilver) > 0n || BigInt(row.pendingItems) > 0n;
}

export default function PaymentsPanel({ rows }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [onlyDebtors, setOnlyDebtors] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const totals = useMemo(() => {
    let pendingSilver = 0n;
    let pendingItems = 0n;
    let debtors = 0;
    for (const r of rows) {
      pendingSilver += BigInt(r.pendingSilver);
      pendingItems += BigInt(r.pendingItems);
      if (hasDebt(r)) debtors++;
    }
    return { pendingSilver, pendingItems, debtors };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows
      .filter((r) => (onlyDebtors ? hasDebt(r) : true))
      .filter((r) => (q ? r.nick.toLowerCase().includes(q) : true))
      .sort((a, b) => {
        const debtA = BigInt(a.pendingSilver) + BigInt(a.pendingItems);
        const debtB = BigInt(b.pendingSilver) + BigInt(b.pendingItems);
        if (debtA !== debtB) return debtB > debtA ? 1 : -1;
        return a.nick.localeCompare(b.nick);
      });
  }, [rows, onlyDebtors, query]);

  function refresh() {
    startTransition(() => {
      router.refresh();
    });
  }

  async function onMarkPlayer(playerId: string, opts: { silver?: boolean; items?: boolean }) {
    await markPlayerAllPaid({
      playerId,
      markSilver: opts.silver,
      markItems: opts.items,
    });
    refresh();
  }

  async function onMarkParticipation(
    participationId: string,
    opts: { silver?: boolean; items?: boolean },
  ) {
    await markParticipantPaid({
      participationId,
      markSilver: opts.silver,
      markItems: opts.items,
    });
    refresh();
  }

  return (
    <div className="space-y-6">
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
          <div className="text-xs text-[color:var(--muted)]">Silver pendiente (total)</div>
          <div className="mt-2 text-2xl font-semibold text-[color:var(--gold)]">
            {formatAmount(totals.pendingSilver)}
          </div>
        </div>
        <div className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
          <div className="text-xs text-[color:var(--muted)]">Items pendiente (total)</div>
          <div className="mt-2 text-2xl font-semibold text-[color:var(--gold)]">
            {formatAmount(totals.pendingItems)}
          </div>
        </div>
        <div className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
          <div className="text-xs text-[color:var(--muted)]">Jugadores con deuda</div>
          <div className="mt-2 text-2xl font-semibold">{totals.debtors}</div>
          <div className="mt-1 text-sm text-[color:var(--muted)]">
            de {rows.length} activos
          </div>
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar nick..."
          className="h-10 w-full max-w-xs rounded-lg border border-[color:var(--card-border)] bg-[color:var(--card)] px-3 text-sm outline-none focus:border-[color:var(--gold)]"
        />
        <label className="flex items-center gap-2 text-sm text-[color:var(--muted)]">
          <input
            type="checkbox"
            checked={onlyDebtors}
            onChange={(e) => setOnlyDebtors(e.target.checked)}
            className="accent-[color:var(--gold)]"
          />
          Solo con deuda ahora
        </label>
        {pending ? (
          <span className="text-xs text-[color:var(--muted)]">Actualizando...</span>
        ) : null}
      </section>

      <section className="overflow-hidden rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-[color:var(--muted)]">
              <tr className="border-b border-[color:var(--card-border)]">
                <th className="px-5 py-3">Nick</th>
                <th className="px-5 py-3">Cofre</th>
                <th className="px-5 py-3">Silver pend.</th>
                <th className="px-5 py-3">Items pend.</th>
                <th className="px-5 py-3">Asistencias</th>
                <th className="px-5 py-3">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => {
                const silverPending = BigInt(row.pendingSilver);
                const itemsPending = BigInt(row.pendingItems);
                const expanded = expandedId === row.playerId;

                return (
                  <Fragment key={row.playerId}>
                    <tr className="border-b border-[color:var(--card-border)] hover:bg-white/[0.02]">
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId(expanded ? null : row.playerId)
                          }
                          className="text-left"
                        >
                          <div className="font-medium">{row.nick}</div>
                          <div className="text-xs text-[color:var(--muted)]">
                            {row.role} · {expanded ? "Ocultar" : "Ver deudas"}
                          </div>
                        </button>
                      </td>
                      <td className="px-5 py-3 text-[color:var(--muted)]">
                        {row.cofreGroup ?? "—"}
                      </td>
                      <td className="px-5 py-3">
                        {silverPending > 0n ? (
                          <span className="font-medium text-amber-200">
                            {formatAmount(silverPending)}
                          </span>
                        ) : (
                          <span className="text-[color:var(--muted)]">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        {itemsPending > 0n ? (
                          <span className="font-medium text-amber-200">
                            {formatAmount(itemsPending)}
                          </span>
                        ) : (
                          <span className="text-[color:var(--muted)]">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-[color:var(--muted)]">
                        {row.attendances}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex flex-wrap gap-2">
                          {silverPending > 0n ? (
                            <button
                              type="button"
                              disabled={pending}
                              onClick={() =>
                                onMarkPlayer(row.playerId, { silver: true })
                              }
                              className="h-8 rounded-lg border border-[color:var(--gold)] bg-[color:var(--gold-soft)] px-2 text-xs hover:opacity-95 disabled:opacity-50"
                            >
                              ✓ Silver
                            </button>
                          ) : null}
                          {itemsPending > 0n ? (
                            <button
                              type="button"
                              disabled={pending}
                              onClick={() =>
                                onMarkPlayer(row.playerId, { items: true })
                              }
                              className="h-8 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 text-xs hover:opacity-95 disabled:opacity-50"
                            >
                              ✓ Items
                            </button>
                          ) : null}
                          {silverPending > 0n && itemsPending > 0n ? (
                            <button
                              type="button"
                              disabled={pending}
                              onClick={() =>
                                onMarkPlayer(row.playerId, {
                                  silver: true,
                                  items: true,
                                })
                              }
                              className="h-8 rounded-lg bg-[color:var(--gold)] px-2 text-xs font-medium text-black hover:opacity-95 disabled:opacity-50"
                            >
                              ✓ Todo
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                    {expanded && row.debts.length > 0 ? (
                      <tr
                        key={`${row.playerId}-debts`}
                        className="border-b border-[color:var(--card-border)] bg-black/20"
                      >
                        <td colSpan={6} className="px-5 py-4">
                          <div className="text-xs font-medium text-[color:var(--muted)]">
                            Deudas por actividad
                          </div>
                          <div className="mt-3 space-y-2">
                            {row.debts.map((d) => {
                              const silver = BigInt(d.payoutSilver);
                              const items = BigInt(d.payoutItems);
                              const showSilver = !d.silverPaid && silver > 0n;
                              const showItems = !d.itemsPaid && items > 0n;

                              return (
                                <div
                                  key={d.participationId}
                                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[color:var(--card-border)] bg-[color:var(--card)] px-4 py-3"
                                >
                                  <div>
                                    <div className="font-medium">
                                      Actividad #{d.legacyId ?? "—"}
                                    </div>
                                    <div className="text-xs text-[color:var(--muted)]">
                                      {formatDate(
                                        d.activityDate
                                          ? new Date(d.activityDate)
                                          : null,
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-4 text-sm">
                                    {showSilver ? (
                                      <span>
                                        Silver:{" "}
                                        <span className="text-amber-200">
                                          {formatAmount(silver)}
                                        </span>
                                      </span>
                                    ) : null}
                                    {showItems ? (
                                      <span>
                                        Items:{" "}
                                        <span className="text-amber-200">
                                          {formatAmount(items)}
                                        </span>
                                      </span>
                                    ) : null}
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    {showSilver ? (
                                      <button
                                        type="button"
                                        disabled={pending}
                                        onClick={() =>
                                          onMarkParticipation(d.participationId, {
                                            silver: true,
                                          })
                                        }
                                        className="h-8 rounded-lg border border-[color:var(--gold)] bg-[color:var(--gold-soft)] px-2 text-xs disabled:opacity-50"
                                      >
                                        Pagar silver
                                      </button>
                                    ) : null}
                                    {showItems ? (
                                      <button
                                        type="button"
                                        disabled={pending}
                                        onClick={() =>
                                          onMarkParticipation(d.participationId, {
                                            items: true,
                                          })
                                        }
                                        className="h-8 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 text-xs disabled:opacity-50"
                                      >
                                        Pagar items
                                      </button>
                                    ) : null}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    ) : expanded ? (
                      <tr
                        key={`${row.playerId}-empty`}
                        className="border-b border-[color:var(--card-border)] bg-black/20"
                      >
                        <td
                          colSpan={6}
                          className="px-5 py-4 text-sm text-[color:var(--muted)]"
                        >
                          Sin deudas pendientes.
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-[color:var(--muted)]">
            {onlyDebtors
              ? "Nadie tiene deuda pendiente con este filtro."
              : "No hay jugadores que coincidan."}
          </div>
        ) : null}
      </section>
    </div>
  );
}
