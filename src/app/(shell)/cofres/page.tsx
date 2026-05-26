import Link from "next/link";
import { getCofresGroups } from "@/lib/services/cofres";

export default async function CofresPage() {
  const groups = await getCofresGroups();
  const numeric = groups.filter((g) => /^\d+$/.test(g.group));
  const special = groups.filter((g) => !/^\d+$/.test(g.group));
  const totalPlayers = groups.reduce((s, g) => s + g.count, 0);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Cofres</h1>
          <p className="mt-2 text-sm text-[color:var(--muted)]">
            Reparto por grupo de cofre (0–15) y etiquetas especiales (CALLER, RP, etc.).
          </p>
        </div>
        <Link
          href="/members"
          className="rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 py-2 text-sm hover:border-[color:var(--gold)]"
        >
          Editar en Miembros
        </Link>
      </div>

      <p className="text-sm text-[color:var(--muted)]">
        {totalPlayers} jugadores activos en {groups.filter((g) => g.count > 0).length}{" "}
        grupos
      </p>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-[color:var(--muted)]">
          Grupos 0–15
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {numeric.map((g) => (
            <CofreCard key={g.group} group={g.group} count={g.count} nicks={g.nicks} />
          ))}
        </div>
      </section>

      {special.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-sm font-medium text-[color:var(--muted)]">
            Especiales
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {special.map((g) => (
              <CofreCard
                key={g.group}
                group={g.group}
                count={g.count}
                nicks={g.nicks}
                highlight
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function CofreCard({
  group,
  count,
  nicks,
  highlight,
}: {
  group: string;
  count: number;
  nicks: string[];
  highlight?: boolean;
}) {
  return (
    <article
      className={
        highlight
          ? "rounded-xl border border-[color:var(--gold)]/40 bg-[color:var(--gold)]/5 p-4"
          : "rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-4"
      }
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-lg font-semibold">
          {/^\d+$/.test(group) ? `Cofre ${group}` : group}
        </span>
        <span className="rounded-full border border-[color:var(--card-border)] px-2 py-0.5 text-xs text-[color:var(--muted)]">
          {count}
        </span>
      </div>
      {nicks.length === 0 ? (
        <p className="mt-3 text-sm text-[color:var(--muted)]">Vacío</p>
      ) : (
        <ul className="mt-3 max-h-40 space-y-1 overflow-y-auto text-sm">
          {nicks.map((nick) => (
            <li key={nick} className="truncate text-[color:var(--foreground)]">
              {nick}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
