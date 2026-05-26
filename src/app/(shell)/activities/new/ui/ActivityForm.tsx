"use client";

import { useMemo, useState, useTransition } from "react";
import { calculateLootSplit } from "@/lib/services/loot-split";
import { parseLootInput } from "@/lib/parse-loot";
import { formatAmount } from "@/lib/format";
import { createActivity } from "../../actions";

type PlayerRole = "CALLER" | "DPS" | "HEALER" | "SUPPORT" | "TANK" | "GA" | "OTHER";

type PlayerLite = {
  id: string;
  nick: string;
  role: PlayerRole;
  cofreGroup: string | null;
};

type Props = {
  players: PlayerLite[];
  discountTotal: number;
  taxScout: number;
  premios: number;
};

type Selected = {
  playerId: string;
  includedInLootSplit: boolean;
};

function roleBadge(role: PlayerRole) {
  const map: Record<PlayerRole, string> = {
    CALLER: "border-[color:var(--gold)] bg-[color:var(--gold-soft)] text-[color:var(--foreground)]",
    HEALER: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
    DPS: "border-sky-500/30 bg-sky-500/10 text-sky-200",
    SUPPORT: "border-purple-500/30 bg-purple-500/10 text-purple-200",
    TANK: "border-amber-500/30 bg-amber-500/10 text-amber-200",
    GA: "border-pink-500/30 bg-pink-500/10 text-pink-200",
    OTHER: "border-[color:var(--card-border)] bg-black/10 text-[color:var(--muted)]",
  };
  return map[role];
}

export default function ActivityForm({
  players,
  discountTotal,
  taxScout,
  premios,
}: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [activityDate, setActivityDate] = useState(
    () => new Date().toISOString().slice(0, 10),
  );
  const [lootSilver, setLootSilver] = useState("");
  const [lootItems, setLootItems] = useState("");
  const [scoutExtra, setScoutExtra] = useState(0);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Selected[]>([]);
  const [looterId, setLooterId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [excludeRolesFromRandom, setExcludeRolesFromRandom] = useState<
    Record<PlayerRole, boolean>
  >({
    CALLER: true,
    HEALER: true,
    DPS: false,
    SUPPORT: false,
    TANK: false,
    GA: false,
    OTHER: false,
  });

  const byId = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);
  const selectedIds = useMemo(() => new Set(selected.map((s) => s.playerId)), [selected]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return players.slice(0, 30);
    return players
      .filter((p) => p.nick.toLowerCase().includes(q))
      .slice(0, 30);
  }, [players, query]);

  const selectedPlayers = useMemo(
    () => selected.map((s) => ({ ...s, player: byId.get(s.playerId)! })).filter((x) => x.player),
    [selected, byId],
  );

  function addPlayer(id: string) {
    if (selectedIds.has(id)) return;
    setSelected((prev) => [...prev, { playerId: id, includedInLootSplit: true }]);
  }

  function removePlayer(id: string) {
    setSelected((prev) => prev.filter((p) => p.playerId !== id));
    setLooterId((prev) => (prev === id ? null : prev));
  }

  function toggleIncluded(id: string) {
    setSelected((prev) =>
      prev.map((p) =>
        p.playerId === id ? { ...p, includedInLootSplit: !p.includedInLootSplit } : p,
      ),
    );
  }

  function setAllIncluded(value: boolean) {
    setSelected((prev) => prev.map((p) => ({ ...p, includedInLootSplit: value })));
  }

  function setIncludedByRole(role: PlayerRole, value: boolean) {
    setSelected((prev) =>
      prev.map((p) => {
        const pl = byId.get(p.playerId);
        if (!pl) return p;
        if (pl.role !== role) return p;
        return { ...p, includedInLootSplit: value };
      }),
    );
  }

  function pickRandomLooter() {
    const pool = selectedPlayers
      .map((s) => s.player)
      .filter((p) => !excludeRolesFromRandom[p.role]);
    const poolFallback = selectedPlayers.map((s) => s.player);
    const finalPool = pool.length > 0 ? pool : poolFallback;
    if (finalPool.length === 0) return;
    const pick = finalPool[Math.floor(Math.random() * finalPool.length)];
    setLooterId(pick.id);
  }

  const looter = looterId ? byId.get(looterId) : null;

  const eligibleCount = selected.filter((s) => s.includedInLootSplit).length;

  const lootSilverTotal = parseLootInput(lootSilver);
  const lootItemsTotal = parseLootInput(lootItems);

  const preview = useMemo(() => {
    if (selected.length === 0) return [];
    const splits = calculateLootSplit({
      lootSilverTotal,
      lootItemsTotal,
      scoutExtra,
      participants: selected,
      discountTotal,
    });
    return splits.map((s) => ({
      ...s,
      player: byId.get(s.playerId),
    }));
  }, [
    selected,
    lootSilverTotal,
    lootItemsTotal,
    scoutExtra,
    discountTotal,
    byId,
  ]);

  const netSilver = Number(lootSilverTotal) * (1 - discountTotal);
  const netItems = Number(lootItemsTotal) * (1 - discountTotal);

  function handleSave() {
    setError(null);
    if (selected.length === 0) {
      setError("Selecciona al menos un participante.");
      return;
    }
    if (lootSilverTotal <= 0n && lootItemsTotal <= 0n) {
      setError("Ingresa monto de Silver o Items.");
      return;
    }

    startTransition(async () => {
      try {
        await createActivity({
          activityDate,
          lootSilverTotal: lootSilverTotal.toString(),
          lootItemsTotal: lootItemsTotal.toString(),
          scoutExtra,
          looterPlayerId: looterId,
          participants: selected,
          discountTotal,
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Error al guardar.");
      }
    });
  }

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
        <h2 className="text-sm font-medium">Datos de la actividad</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <label className="block text-sm">
            <span className="text-xs text-[color:var(--muted)]">Fecha</span>
            <input
              type="date"
              value={activityDate}
              onChange={(e) => setActivityDate(e.target.value)}
              className="mt-2 h-10 w-full rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm outline-none focus:border-[color:var(--gold)]"
            />
          </label>
          <label className="block text-sm">
            <span className="text-xs text-[color:var(--muted)]">Monto Silver</span>
            <input
              value={lootSilver}
              onChange={(e) => setLootSilver(e.target.value)}
              className="mt-2 h-10 w-full rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm outline-none focus:border-[color:var(--gold)]"
              placeholder="20000000"
            />
          </label>
          <label className="block text-sm">
            <span className="text-xs text-[color:var(--muted)]">Monto Items</span>
            <input
              value={lootItems}
              onChange={(e) => setLootItems(e.target.value)}
              className="mt-2 h-10 w-full rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm outline-none focus:border-[color:var(--gold)]"
              placeholder="40000000"
            />
          </label>
          <label className="block text-sm">
            <span className="text-xs text-[color:var(--muted)]">Scout extra (+divisor)</span>
            <input
              type="number"
              min={0}
              value={scoutExtra}
              onChange={(e) => setScoutExtra(Number(e.target.value) || 0)}
              className="mt-2 h-10 w-full rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm outline-none focus:border-[color:var(--gold)]"
            />
          </label>
        </div>
        <p className="mt-3 text-xs text-[color:var(--muted)]">
          Descuento {Math.round(discountTotal * 100)}% (scout {Math.round(taxScout * 100)}% + premios{" "}
          {Math.round(premios * 100)}%) → Neto: {formatAmount(Math.floor(netSilver))} silver /{" "}
          {formatAmount(Math.floor(netItems))} items · Divisor: {eligibleCount + scoutExtra}
        </p>
      </section>

      <section className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-medium">Participantes</div>
            <div className="mt-1 text-xs text-[color:var(--muted)]">
              Seleccionados: {selected.length} · Cuentan para loot: {eligibleCount}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="h-10 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-4 text-sm hover:border-[color:var(--gold)]"
              disabled={selected.length === 0}
            >
              Ajustar split
            </button>
            <button
              type="button"
              onClick={pickRandomLooter}
              className="h-10 rounded-lg bg-[color:var(--gold)] px-4 text-sm font-medium text-black hover:opacity-95 disabled:opacity-50"
              disabled={selected.length === 0}
            >
              Elegir looter (random)
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div>
            <label className="text-xs text-[color:var(--muted)]">Buscar nick</label>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="mt-2 h-10 w-full rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm outline-none focus:border-[color:var(--gold)]"
              placeholder="Escribe para buscar..."
            />
            <div className="mt-2 max-h-72 overflow-auto rounded-lg border border-[color:var(--card-border)]">
              {filtered.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => addPlayer(p.id)}
                  disabled={selectedIds.has(p.id)}
                  className="flex w-full items-center justify-between gap-3 border-b border-[color:var(--card-border)] px-3 py-2 text-left text-sm hover:bg-white/5 disabled:opacity-40"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">{p.nick}</div>
                    <div className="truncate text-xs text-[color:var(--muted)]">
                      {p.cofreGroup ?? "—"} · {p.role}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-xs ${roleBadge(p.role)}`}
                  >
                    {p.role}
                  </span>
                </button>
              ))}
              {filtered.length === 0 ? (
                <div className="px-3 py-6 text-center text-sm text-[color:var(--muted)]">
                  Sin resultados.
                </div>
              ) : null}
            </div>
          </div>

          <div>
            <div className="text-xs text-[color:var(--muted)]">Seleccionados</div>
            <div className="mt-2 space-y-2">
              {selectedPlayers.map((s) => (
                <div
                  key={s.player.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[color:var(--card-border)] bg-black/10 px-3 py-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="truncate font-medium">{s.player.nick}</div>
                      {looterId === s.player.id ? (
                        <span className="rounded-full border border-[color:var(--gold)] bg-[color:var(--gold-soft)] px-2 py-0.5 text-xs">
                          LOOTER
                        </span>
                      ) : null}
                    </div>
                    <div className="truncate text-xs text-[color:var(--muted)]">
                      {s.player.cofreGroup ?? "—"} · {s.player.role} ·{" "}
                      {s.includedInLootSplit ? "Cuenta para loot" : "No cuenta"}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => toggleIncluded(s.player.id)}
                      className="h-9 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm hover:border-[color:var(--gold)]"
                    >
                      {s.includedInLootSplit ? "Excluir" : "Incluir"}
                    </button>
                    <button
                      type="button"
                      onClick={() => removePlayer(s.player.id)}
                      className="h-9 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm hover:border-red-500/50"
                    >
                      Quitar
                    </button>
                  </div>
                </div>
              ))}

              {selectedPlayers.length === 0 ? (
                <div className="rounded-lg border border-[color:var(--card-border)] bg-black/10 px-3 py-10 text-center text-sm text-[color:var(--muted)]">
                  Aún no seleccionas nicks.
                </div>
              ) : null}
            </div>

            <div className="mt-4 rounded-xl border border-[color:var(--card-border)] bg-black/10 p-4">
              <div className="text-xs text-[color:var(--muted)]">Looter asignado</div>
              <div className="mt-2 text-sm">
                {looter ? (
                  <span className="font-medium">{looter.nick}</span>
                ) : (
                  <span className="text-[color:var(--muted)]">—</span>
                )}
              </div>
              <div className="mt-1 text-xs text-[color:var(--muted)]">
                Por defecto el random excluye CALLER y HEALER (configurable en el modal).
              </div>
            </div>
          </div>
        </div>
      </section>

      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-[color:var(--card-border)] bg-[color:var(--card)]">
            <div className="flex items-center justify-between border-b border-[color:var(--card-border)] px-5 py-4">
              <div>
                <div className="text-sm font-medium">Ajustar split / Looter</div>
                <div className="mt-1 text-xs text-[color:var(--muted)]">
                  Mantienes asistencia, pero decides quién recibe loot.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="h-9 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm hover:border-[color:var(--gold)]"
              >
                Cerrar
              </button>
            </div>

            <div className="px-5 py-4 space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setAllIncluded(true)}
                  className="h-9 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm hover:border-[color:var(--gold)]"
                >
                  Marcar todos
                </button>
                <button
                  type="button"
                  onClick={() => setAllIncluded(false)}
                  className="h-9 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm hover:border-[color:var(--gold)]"
                >
                  Desmarcar todos
                </button>
                <button
                  type="button"
                  onClick={() => setIncludedByRole("CALLER", false)}
                  className="h-9 rounded-lg border border-[color:var(--gold)] bg-[color:var(--gold-soft)] px-3 text-sm hover:opacity-95"
                >
                  Excluir CALLER
                </button>
                <button
                  type="button"
                  onClick={() => setIncludedByRole("HEALER", false)}
                  className="h-9 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 text-sm hover:opacity-95"
                >
                  Excluir HEALER
                </button>
              </div>

              <div className="rounded-xl border border-[color:var(--card-border)] bg-black/10 p-4">
                <div className="text-sm font-medium">Random looter (opciones)</div>
                <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
                  {(
                    Object.keys(excludeRolesFromRandom) as Array<PlayerRole>
                  ).map((role) => (
                    <label
                      key={role}
                      className="flex items-center gap-2 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 py-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={excludeRolesFromRandom[role]}
                        onChange={(e) =>
                          setExcludeRolesFromRandom((prev) => ({
                            ...prev,
                            [role]: e.target.checked,
                          }))
                        }
                      />
                      <span className="truncate">
                        Excluir {role}
                      </span>
                    </label>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-[color:var(--muted)]">
                    Si excluyes demasiado y no queda pool, el random usa todos.
                  </div>
                  <button
                    type="button"
                    onClick={pickRandomLooter}
                    className="h-9 rounded-lg bg-[color:var(--gold)] px-3 text-sm font-medium text-black hover:opacity-95"
                  >
                    Elegir looter ahora
                  </button>
                </div>
              </div>

              <div className="max-h-80 overflow-auto rounded-xl border border-[color:var(--card-border)]">
                {selectedPlayers.map((s) => (
                  <div
                    key={s.player.id}
                    className="flex items-center justify-between gap-3 border-b border-[color:var(--card-border)] px-4 py-3 last:border-b-0"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <div className="truncate font-medium">{s.player.nick}</div>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-xs ${roleBadge(
                            s.player.role,
                          )}`}
                        >
                          {s.player.role}
                        </span>
                        {looterId === s.player.id ? (
                          <span className="rounded-full border border-[color:var(--gold)] bg-[color:var(--gold-soft)] px-2 py-0.5 text-xs">
                            LOOTER
                          </span>
                        ) : null}
                      </div>
                      <div className="truncate text-xs text-[color:var(--muted)]">
                        Cofre: {s.player.cofreGroup ?? "—"}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setLooterId(s.player.id)}
                        className="h-9 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm hover:border-[color:var(--gold)]"
                      >
                        Marcar looter
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleIncluded(s.player.id)}
                        className="h-9 rounded-lg border border-[color:var(--card-border)] bg-black/20 px-3 text-sm hover:border-[color:var(--gold)]"
                      >
                        {s.includedInLootSplit ? "Excluir" : "Incluir"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[color:var(--card-border)] px-5 py-4">
              <div className="text-xs text-[color:var(--muted)]">
                Seleccionados: {selected.length} · En split: {eligibleCount}
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="h-10 rounded-lg bg-[color:var(--gold)] px-4 text-sm font-medium text-black hover:opacity-95"
              >
                Aplicar
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {preview.length > 0 ? (
        <section className="rounded-xl border border-[color:var(--card-border)] bg-[color:var(--card)] p-5">
          <h2 className="text-sm font-medium">Preview del reparto</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-[color:var(--muted)]">
                <tr className="border-b border-[color:var(--card-border)]">
                  <th className="py-2 pr-4">Nick</th>
                  <th className="py-2 pr-4">Rol</th>
                  <th className="py-2 pr-4">Silver</th>
                  <th className="py-2 pr-4">Items</th>
                  <th className="py-2">En split</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((row) => (
                  <tr
                    key={row.playerId}
                    className="border-b border-[color:var(--card-border)] last:border-b-0"
                  >
                    <td className="py-2 pr-4 font-medium">
                      {row.player?.nick ?? "—"}
                      {looterId === row.playerId ? (
                        <span className="ml-2 rounded-full border border-[color:var(--gold)] bg-[color:var(--gold-soft)] px-2 py-0.5 text-xs">
                          LOOTER
                        </span>
                      ) : null}
                    </td>
                    <td className="py-2 pr-4 text-[color:var(--muted)]">
                      {row.player?.role ?? "—"}
                    </td>
                    <td className="py-2 pr-4">{formatAmount(row.payoutSilver)}</td>
                    <td className="py-2 pr-4">{formatAmount(row.payoutItems)}</td>
                    <td className="py-2">
                      {row.payoutSilver > 0n || row.payoutItems > 0n ? "Sí" : "No"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {error ? (
            <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {error}
            </div>
          ) : null}

          <button
            type="button"
            onClick={handleSave}
            disabled={pending}
            className="mt-4 h-11 w-full rounded-lg bg-[color:var(--gold)] text-sm font-medium text-black hover:opacity-95 disabled:opacity-50 md:w-auto md:px-8"
          >
            {pending ? "Guardando..." : "Guardar actividad"}
          </button>
        </section>
      ) : null}
    </div>
  );
}

