import { formatAmount } from "@/lib/format";
import { updateTreasury } from "@/app/(shell)/settings/actions";

type Props = {
  totalPremiosFund: number;
  premiosSpent: number;
  balance: number;
  premiosRate: number;
  notes: string | null;
};

export function TreasuryCard({
  totalPremiosFund,
  premiosSpent,
  balance,
  premiosRate,
  notes,
}: Props) {
  return (
    <section className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-medium">Caja premios del gremio</h2>
          <p className="mt-1 text-xs text-[color:var(--muted)]">
            Acumulado histórico ({Math.round(premiosRate * 100)}% premios) − gastado
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs text-[color:var(--muted)]">Saldo</div>
          <div className="text-xl font-semibold text-[color:var(--gold)]">
            {formatAmount(balance)}
          </div>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-[color:var(--muted)]">Acumulado</dt>
          <dd className="font-medium">{formatAmount(totalPremiosFund)}</dd>
        </div>
        <div>
          <dt className="text-[color:var(--muted)]">Gastado (manual)</dt>
          <dd className="font-medium">{formatAmount(premiosSpent)}</dd>
        </div>
      </dl>

      <form action={updateTreasury} className="mt-4 space-y-3 border-t border-[color:var(--card-border)] pt-4">
        <label className="block text-sm">
          <span className="text-[color:var(--muted)]">Gastado registrado</span>
          <input
            name="premiosSpent"
            type="text"
            inputMode="numeric"
            defaultValue={String(premiosSpent)}
            className="mt-2 h-10 w-full rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm outline-none focus:border-[color:var(--gold)]"
          />
        </label>
        <label className="block text-sm">
          <span className="text-[color:var(--muted)]">Notas</span>
          <input
            name="notes"
            type="text"
            defaultValue={notes ?? ""}
            placeholder="Premios repartidos, eventos…"
            className="mt-2 h-10 w-full rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm outline-none focus:border-[color:var(--gold)]"
          />
        </label>
        <button className="h-10 w-full rounded-lg border border-[color:var(--gold)]/50 bg-[color:var(--gold)]/10 text-sm font-medium hover:bg-[color:var(--gold)]/20">
          Guardar caja
        </button>
      </form>
    </section>
  );
}
