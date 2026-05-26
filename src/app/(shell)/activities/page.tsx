import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import ActivitiesList from "./ui/ActivitiesList";
import BackfillDatesButton from "./ui/BackfillDatesButton";

export default async function ActivitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { filter } = await searchParams;

  let where: Prisma.ActivityWhereInput | undefined;
  if (filter === "paid") {
    where = { paymentStatus: "PAID" };
  } else if (filter === "pending") {
    where = { paymentStatus: { in: ["PENDING", "PARTIAL"] } };
  }

  const activities = await prisma.activity.findMany({
    where,
    orderBy: [{ legacyId: "desc" }],
    select: {
      id: true,
      legacyId: true,
      activityDate: true,
      lootSilverTotal: true,
      lootItemsTotal: true,
      scoutExtra: true,
      paymentStatus: true,
      looter: { select: { nick: true } },
      _count: { select: { participants: true } },
    },
    take: 200,
  });

  const rows = activities.map((a) => ({
    id: a.id,
    legacyId: a.legacyId,
    activityDate: a.activityDate?.toISOString() ?? null,
    lootSilverTotal: a.lootSilverTotal.toString(),
    lootItemsTotal: a.lootItemsTotal.toString(),
    scoutExtra: a.scoutExtra,
    paymentStatus: a.paymentStatus,
    looterNick: a.looter?.nick ?? null,
    participantCount: a._count.participants,
  }));

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Actividades</h1>
          <p className="mt-2 text-sm text-[color:var(--muted)]">
            Histórico importado y nuevas actividades. Marca pagos por actividad.
          </p>
        </div>
        <Link
          href="/activities/new"
          className="inline-flex h-10 items-center rounded-lg bg-[color:var(--gold)] px-4 text-sm font-medium text-black hover:opacity-95"
        >
          Nueva actividad
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        <FilterLink href="/activities" active={!filter} label="Todas" />
        <FilterLink href="/activities?filter=pending" active={filter === "pending"} label="Pendientes" />
        <FilterLink href="/activities?filter=paid" active={filter === "paid"} label="Pagadas" />
      </div>

      <BackfillDatesButton />

      <ActivitiesList rows={rows} />
    </div>
  );
}

function FilterLink({
  href,
  active,
  label,
}: {
  href: string;
  active: boolean;
  label: string;
}) {
  return (
    <Link
      href={href}
      className={
        active
          ? "rounded-lg border border-[color:var(--gold)] bg-[color:var(--gold-soft)] px-3 py-1.5 text-sm"
          : "rounded-lg border border-[color:var(--card-border)] bg-[color:var(--card)] px-3 py-1.5 text-sm text-[color:var(--muted)] hover:border-[color:var(--gold)]"
      }
    >
      {label}
    </Link>
  );
}
