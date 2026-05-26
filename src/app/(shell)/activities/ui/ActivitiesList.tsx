"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { formatAmount, formatDate } from "@/lib/format";
import { markActivityPaid, updateActivityDate } from "../actions";

type Row = {
  id: string;
  legacyId: number | null;
  activityDate: string | null;
  lootSilverTotal: string;
  lootItemsTotal: string;
  scoutExtra: number;
  paymentStatus: string;
  looterNick: string | null;
  participantCount: number;
};

const statusLabel: Record<string, string> = {
  PENDING: "Pendiente",
  PARTIAL: "Parcial",
  PAID: "Pagada",
};

function toDateInputValue(iso: string | null) {
  if (!iso) return "";
  return iso.slice(0, 10);
}

export default function ActivitiesList({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function refresh() {
    startTransition(() => router.refresh());
  }

  async function mark(id: string, opts: { silver?: boolean; items?: boolean }) {
    await markActivityPaid({ activityId: id, ...opts });
    refresh();
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] px-5 py-10 text-center text-sm text-[color:var(--muted)]">
        No hay actividades con este filtro.
      </div>
    );
  }

  return (
    <section className="overflow-hidden rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)]">
      {pending ? (
        <div className="border-b border-[color:var(--card-border)] px-5 py-2 text-xs text-[color:var(--muted)]">
          Actualizando...
        </div>
      ) : null}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-[color:var(--muted)]">
            <tr className="border-b border-[color:var(--card-border)]">
              <th className="px-5 py-3">ID</th>
              <th className="px-5 py-3">Fecha</th>
              <th className="px-5 py-3">Loot</th>
              <th className="px-5 py-3">Jugadores</th>
              <th className="px-5 py-3">Looter</th>
              <th className="px-5 py-3">Estado</th>
              <th className="px-5 py-3">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr
                key={a.id}
                className="border-b border-[color:var(--card-border)] last:border-b-0"
              >
                <td className="px-5 py-3 font-medium">#{a.legacyId ?? "—"}</td>
                <td className="px-5 py-3">
                  <form
                    action={updateActivityDate}
                    className="flex items-center gap-1"
                  >
                    <input type="hidden" name="activityId" value={a.id} />
                    <input
                      type="date"
                      name="activityDate"
                      defaultValue={toDateInputValue(a.activityDate)}
                      required
                      className="h-8 w-[130px] rounded-lg border border-[color:var(--card-border)] bg-black/20 px-2 text-xs outline-none focus:border-[color:var(--gold)]"
                    />
                    <button
                      type="submit"
                      disabled={pending}
                      className="h-8 rounded-lg border border-[color:var(--card-border)] px-2 text-xs hover:border-[color:var(--gold)] disabled:opacity-50"
                      title="Guardar fecha"
                    >
                      ✓
                    </button>
                  </form>
                </td>
                <td className="px-5 py-3">
                  <div>{formatAmount(BigInt(a.lootSilverTotal))} silver</div>
                  <div className="text-xs text-[color:var(--muted)]">
                    {formatAmount(BigInt(a.lootItemsTotal))} items
                    {a.scoutExtra > 0 ? ` · scout +${a.scoutExtra}` : ""}
                  </div>
                </td>
                <td className="px-5 py-3">{a.participantCount}</td>
                <td className="px-5 py-3 text-[color:var(--muted)]">
                  {a.looterNick ?? "—"}
                </td>
                <td className="px-5 py-3">
                  <span
                    className={
                      a.paymentStatus === "PAID"
                        ? "text-emerald-300"
                        : a.paymentStatus === "PARTIAL"
                          ? "text-amber-200"
                          : "text-[color:var(--muted)]"
                    }
                  >
                    {statusLabel[a.paymentStatus] ?? a.paymentStatus}
                  </span>
                </td>
                <td className="px-5 py-3">
                  {a.paymentStatus !== "PAID" ? (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => mark(a.id, { silver: true, items: true })}
                      className="h-8 rounded-lg bg-[color:var(--gold)] px-2 text-xs font-medium text-black disabled:opacity-50"
                    >
                      Marcar pagada
                    </button>
                  ) : (
                    <span className="text-xs text-[color:var(--muted)]">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
