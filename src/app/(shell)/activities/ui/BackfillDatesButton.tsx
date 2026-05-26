"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { backfillActivityDatesFromJanuary } from "../actions";

export default function BackfillDatesButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function run() {
    if (
      !confirm(
        "¿Asignar fechas desde 1 ene 2026 (+1 día por actividad) a todas las que no tienen fecha?",
      )
    ) {
      return;
    }
    setMessage(null);
    startTransition(async () => {
      try {
        const res = await backfillActivityDatesFromJanuary();
        setMessage(`Listo: ${res.updated} actividades actualizadas.`);
        router.refresh();
      } catch (e) {
        setMessage(e instanceof Error ? e.message : "Error");
      }
    });
  }

  return (
    <div className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-4">
      <div className="text-sm font-medium">Fechas del histórico importado</div>
      <p className="mt-1 text-xs text-[color:var(--muted)]">
        Actividad #1 → 1 ene 2026, #2 → 2 ene, etc. (solo las que no tienen fecha).
        Sirve para el Top 5 semanal.
      </p>
      <button
        type="button"
        onClick={run}
        disabled={pending}
        className="mt-3 h-9 rounded-lg border border-[color:var(--gold)] bg-[color:var(--gold-soft)] px-3 text-sm hover:opacity-95 disabled:opacity-50"
      >
        {pending ? "Asignando..." : "Asignar fechas desde 1 ene"}
      </button>
      {message ? (
        <p className="mt-2 text-xs text-emerald-300">{message}</p>
      ) : null}
    </div>
  );
}
