import { prisma } from "@/lib/db";

export type CofreGroupRow = {
  group: string;
  count: number;
  nicks: string[];
};

const NUMERIC_GROUPS = Array.from({ length: 16 }, (_, i) => String(i));

function sortGroupKey(a: string, b: string) {
  const na = Number(a);
  const nb = Number(b);
  const aNum = !Number.isNaN(na) && a === String(na);
  const bNum = !Number.isNaN(nb) && b === String(nb);
  if (aNum && bNum) return na - nb;
  if (aNum) return -1;
  if (bNum) return 1;
  return a.localeCompare(b);
}

export async function getCofresGroups(): Promise<CofreGroupRow[]> {
  const players = await prisma.player.findMany({
    where: { active: true },
    orderBy: { nick: "asc" },
    select: { nick: true, cofreGroup: true, role: true },
  });

  const map = new Map<string, string[]>();

  for (const g of NUMERIC_GROUPS) {
    map.set(g, []);
  }

  for (const p of players) {
    const raw = (p.cofreGroup ?? "0").trim();
    const key = raw === "" ? "0" : raw;
    if (!NUMERIC_GROUPS.includes(key)) continue;
    const list = map.get(key) ?? [];
    list.push(p.nick);
    map.set(key, list);
  }

  const rows: CofreGroupRow[] = [...map.entries()]
    .map(([group, nicks]) => ({
      group,
      count: nicks.length,
      nicks,
    }))
    .sort((a, b) => sortGroupKey(a.group, b.group));

  const special = new Map<string, string[]>();
  for (const p of players) {
    const key = (p.cofreGroup ?? "").trim();
    if (!key || NUMERIC_GROUPS.includes(key)) continue;
    const list = special.get(key) ?? [];
    list.push(p.nick);
    special.set(key, list);
  }

  const specialRows = [...special.entries()]
    .map(([group, nicks]) => ({ group, count: nicks.length, nicks }))
    .sort((a, b) => sortGroupKey(a.group, b.group));

  return [...rows, ...specialRows];
}
