import { prisma } from "@/lib/db";
import { createMember, updateMember } from "./actions";

const ROLES = ["CALLER", "DPS", "HEALER", "SUPPORT", "TANK", "GA", "OTHER"] as const;

export default async function MembersPage() {
  const players = await prisma.player.findMany({
    orderBy: [{ active: "desc" }, { nick: "asc" }],
    select: {
      id: true,
      nick: true,
      role: true,
      cofreGroup: true,
      active: true,
      createdAt: true,
    },
  });

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Miembros</h1>
        <p className="mt-2 text-sm text-[color:var(--muted)]">
          Esta lista está conectada a Neon. Aquí podrás mantener nicks, rol y cofre.
        </p>
      </div>

      <section className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
        <h2 className="text-sm font-medium">Agregar miembro</h2>
        <form action={createMember} className="mt-4 grid gap-3 md:grid-cols-4">
          <input
            name="nick"
            className="h-10 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm outline-none focus:border-[color:var(--gold)]"
            placeholder="Nick (Albion)"
            required
          />
          <select
            name="role"
            className="h-10 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm outline-none focus:border-[color:var(--gold)]"
            defaultValue="DPS"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <input
            name="cofreGroup"
            className="h-10 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm outline-none focus:border-[color:var(--gold)]"
            placeholder='Cofre (0-15, "RP", "CALLER")'
          />
          <button className="h-10 rounded-lg bg-[color:var(--gold)] px-4 text-sm font-medium text-black hover:opacity-95">
            Crear
          </button>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)]">
        <div className="flex items-center justify-between border-b border-[color:var(--card-border)] px-5 py-3">
          <div className="text-sm font-medium">Listado</div>
          <div className="text-xs text-[color:var(--muted)]">{players.length} miembros</div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-[color:var(--muted)]">
              <tr className="border-b border-[color:var(--card-border)]">
                <th className="px-5 py-3">Nick</th>
                <th className="px-5 py-3">Rol</th>
                <th className="px-5 py-3">Cofre</th>
                <th className="px-5 py-3">Activo</th>
                <th className="px-5 py-3">Guardar</th>
              </tr>
            </thead>
            <tbody>
              {players.map((p) => (
                <tr
                  key={p.id}
                  className="border-b border-[color:var(--card-border)] last:border-b-0"
                >
                  <td className="px-5 py-3">
                    <div className="font-medium">{p.nick}</div>
                    <div className="text-xs text-[color:var(--muted)]">
                      {new Intl.DateTimeFormat("es-ES", { dateStyle: "medium" }).format(p.createdAt)}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <form action={updateMember} className="flex items-center gap-2">
                      <input type="hidden" name="id" value={p.id} />
                      <select
                        name="role"
                        defaultValue={p.role}
                        className="h-9 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-2 text-sm outline-none focus:border-[color:var(--gold)]"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      <input
                        name="cofreGroup"
                        defaultValue={p.cofreGroup ?? ""}
                        className="h-9 w-32 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-2 text-sm outline-none focus:border-[color:var(--gold)]"
                        placeholder="0-15 / RP"
                      />
                      <select
                        name="active"
                        defaultValue={p.active ? "1" : "0"}
                        className="h-9 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-2 text-sm outline-none focus:border-[color:var(--gold)]"
                      >
                        <option value="1">Sí</option>
                        <option value="0">No</option>
                      </select>
                      <button className="h-9 rounded-lg border border-[color:var(--gold)] bg-[color:var(--gold-soft)] px-3 text-sm hover:opacity-95">
                        Guardar
                      </button>
                    </form>
                  </td>
                  <td className="px-5 py-3 text-[color:var(--muted)]">
                    {p.cofreGroup ?? "—"}
                  </td>
                  <td className="px-5 py-3 text-[color:var(--muted)]">
                    {p.active ? "Sí" : "No"}
                  </td>
                  <td className="px-5 py-3 text-[color:var(--muted)]">
                    {/* botón está dentro del form */}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

