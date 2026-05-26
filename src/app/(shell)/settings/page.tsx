import Link from "next/link";
import { getTaxConfig } from "@/lib/services/tax-config";
import { updateTaxes } from "./actions";

const EXPORT_LINKS = [
  { type: "players", label: "Jugadores (CSV)" },
  { type: "payments", label: "Pagos / balances (CSV)" },
  { type: "activities", label: "Actividades (CSV)" },
  { type: "penalties", label: "Multas (CSV)" },
  { type: "backup", label: "Backup completo (JSON)" },
] as const;

export default async function SettingsPage() {
  const { taxScout, premios, weeklyBonus, discountTotal } = await getTaxConfig();

  return (
    <div className="mx-auto w-full max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Configuración</h1>
        <p className="mt-2 text-sm text-[color:var(--muted)]">
          Tasas usadas en el split de loot (equivalente a ADMIN_CONFIG del Excel).
        </p>
      </div>

      <section className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
        <form action={updateTaxes} className="space-y-4">
          <label className="block text-sm">
            <span className="text-[color:var(--muted)]">Tax scout (0–1)</span>
            <input
              name="taxScout"
              type="number"
              step="0.01"
              min={0}
              max={1}
              defaultValue={taxScout}
              className="mt-2 h-10 w-full rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm outline-none focus:border-[color:var(--gold)]"
            />
          </label>
          <label className="block text-sm">
            <span className="text-[color:var(--muted)]">Premios (0–1)</span>
            <input
              name="premios"
              type="number"
              step="0.01"
              min={0}
              max={1}
              defaultValue={premios}
              className="mt-2 h-10 w-full rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm outline-none focus:border-[color:var(--gold)]"
            />
          </label>
          <label className="block text-sm">
            <span className="text-[color:var(--muted)]">
              Bono semanal Top 5 (0–1)
            </span>
            <input
              name="weeklyBonus"
              type="number"
              step="0.01"
              min={0}
              max={1}
              defaultValue={weeklyBonus}
              className="mt-2 h-10 w-full rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm outline-none focus:border-[color:var(--gold)]"
            />
            <span className="mt-1 block text-xs text-[color:var(--muted)]">
              Porcentaje del total de impuestos de la semana repartido entre el Top 5.
            </span>
          </label>
          <p className="text-xs text-[color:var(--muted)]">
            Total descuento loot:{" "}
            <span className="text-[color:var(--foreground)]">
              {Math.round(discountTotal * 100)}%
            </span>
          </p>
          <button className="h-10 w-full rounded-lg bg-[color:var(--gold)] text-sm font-medium text-black hover:opacity-95">
            Guardar tasas
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
        <h2 className="text-sm font-medium">Exportar / backup</h2>
        <p className="mt-2 text-xs text-[color:var(--muted)]">
          Descarga datos para Excel o copia de seguridad. Requiere sesión admin.
        </p>
        <ul className="mt-4 space-y-2">
          {EXPORT_LINKS.map((l) => (
            <li key={l.type}>
              <a
                href={`/api/export/${l.type}`}
                className="flex h-10 items-center justify-between rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm hover:border-[color:var(--gold)]"
              >
                {l.label}
                <span className="text-xs text-[color:var(--muted)]">↓</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-[color:var(--muted)]">
          El saldo de caja premios se edita en el{" "}
          <Link href="/" className="text-[color:var(--gold)] hover:underline">
            Dashboard
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
