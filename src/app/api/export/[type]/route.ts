import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { toCsv } from "@/lib/csv";
import { requireAdmin } from "@/lib/require-admin";
import { getPaymentsSummary } from "@/lib/services/payments";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ type: string }> },
) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { type } = await ctx.params;
  const now = new Date().toISOString().slice(0, 10);

  if (type === "players") {
    const players = await prisma.player.findMany({
      orderBy: { nick: "asc" },
    });
    const rows = [
      ["nick", "role", "cofre", "penaltyLevel", "active"],
      ...players.map((p) => [
        p.nick,
        p.role,
        p.cofreGroup ?? "",
        p.penaltyLevel ?? "",
        p.active ? "yes" : "no",
      ]),
    ];
    return csvResponse(rows, `jugadores-${now}.csv`);
  }

  if (type === "payments") {
    const summary = await getPaymentsSummary();
    const rows = [
      [
        "nick",
        "cofre",
        "pendingSilver",
        "pendingItems",
        "paidSilver",
        "paidItems",
        "attendances",
      ],
      ...summary.map((s) => [
        s.nick,
        s.cofreGroup ?? "",
        s.pendingSilver.toString(),
        s.pendingItems.toString(),
        s.paidSilver.toString(),
        s.paidItems.toString(),
        String(s.attendances),
      ]),
    ];
    return csvResponse(rows, `pagos-${now}.csv`);
  }

  if (type === "activities") {
    const activities = await prisma.activity.findMany({
      orderBy: { legacyId: "asc" },
      include: {
        looter: { select: { nick: true } },
        participants: {
          include: { player: { select: { nick: true } } },
        },
      },
    });
    const rows = [
      [
        "legacyId",
        "fecha",
        "lootSilver",
        "lootItems",
        "estado",
        "looter",
        "nick",
        "pagoSilver",
        "pagoItems",
        "silverPaid",
        "itemsPaid",
      ],
    ];
    for (const a of activities) {
      for (const p of a.participants) {
        rows.push([
          String(a.legacyId ?? ""),
          a.activityDate?.toISOString().slice(0, 10) ?? "",
          a.lootSilverTotal.toString(),
          a.lootItemsTotal.toString(),
          a.paymentStatus,
          a.looter?.nick ?? "",
          p.player.nick,
          p.payoutSilver.toString(),
          p.payoutItems.toString(),
          p.silverPaid ? "yes" : "no",
          p.itemsPaid ? "yes" : "no",
        ]);
      }
    }
    return csvResponse(rows, `actividades-${now}.csv`);
  }

  if (type === "penalties") {
    const penalties = await prisma.penalty.findMany({
      orderBy: { penaltyDate: "desc" },
      include: { player: { select: { nick: true } } },
    });
    const rows = [
      ["fecha", "nick", "nivel", "monto", "pagada", "notas"],
      ...penalties.map((p) => [
        p.penaltyDate.toISOString().slice(0, 10),
        p.player.nick,
        p.level,
        p.amount.toString(),
        p.paid ? "yes" : "no",
        p.notes ?? "",
      ]),
    ];
    return csvResponse(rows, `multas-${now}.csv`);
  }

  if (type === "backup") {
    const [players, activities, penalties, taxes, treasury] = await Promise.all([
      prisma.player.findMany(),
      prisma.activity.findMany({ include: { participants: true } }),
      prisma.penalty.findMany(),
      prisma.adminTax.findMany(),
      prisma.guildTreasury.findMany(),
    ]);
    const payload = {
      exportedAt: new Date().toISOString(),
      players,
      activities,
      penalties,
      taxes,
      treasury,
    };
    const json = JSON.stringify(payload, (_key, value) =>
      typeof value === "bigint" ? value.toString() : value,
    );
    return new NextResponse(json, {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="golden-grail-backup-${now}.json"`,
      },
    });
  }

  return NextResponse.json({ error: "Tipo inválido" }, { status: 400 });
}

function csvResponse(rows: string[][], filename: string) {
  const bom = "\uFEFF";
  const body = bom + toCsv(rows);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
