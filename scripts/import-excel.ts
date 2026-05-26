import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import * as XLSX from "xlsx";
import { z } from "zod";
import { prisma } from "../src/lib/db";

const argsSchema = z.object({
  file: z.string().min(1),
});

function parseArgs(argv: string[]) {
  // Usage: node scripts/import-excel.ts --file "/abs/path.xlsx"
  const fileIdx = argv.indexOf("--file");
  const file = fileIdx >= 0 ? argv[fileIdx + 1] : "";
  return argsSchema.parse({ file });
}

function normalizeRole(roleRaw: unknown) {
  const r = String(roleRaw ?? "")
    .trim()
    .toUpperCase();
  switch (r) {
    case "CALLER":
      return "CALLER" as const;
    case "DPS":
      return "DPS" as const;
    case "HEALER":
      return "HEALER" as const;
    case "SUPPORT":
      return "SUPPORT" as const;
    case "TANK":
      return "TANK" as const;
    case "GA":
      return "GA" as const;
    default:
      return "OTHER" as const;
  }
}

function parseEstado(raw: unknown) {
  const s = String(raw ?? "").trim();
  // Excel: "✅ | ✅", "❌ | ❌" and maybe mixed.
  const hasCheck = (part: string) => part.includes("✅");
  const parts = s.split("|").map((p) => p.trim());
  const silverPaid = parts[0] ? hasCheck(parts[0]) : false;
  const itemsPaid = parts[1] ? hasCheck(parts[1]) : false;
  return { silverPaid, itemsPaid };
}

function safeInt(raw: unknown) {
  if (raw == null || raw === "") return null;
  const n = Number(String(raw).replaceAll(",", "."));
  if (!Number.isFinite(n)) return null;
  return Math.trunc(n);
}

function safeBigInt(raw: unknown) {
  if (raw == null || raw === "") return null;
  // XLSX often returns numbers; sometimes strings.
  const n = Number(String(raw).replaceAll(".", "").replaceAll(",", "."));
  if (!Number.isFinite(n)) return null;
  return BigInt(Math.trunc(n));
}

function parseExcelDate(raw: unknown): Date | null {
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) return raw;
  const s = String(raw ?? "").trim();
  if (!s) return null;

  // dd.mm.yyyy (tu Excel)
  const mDot = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (mDot) {
    const d = Number(mDot[1]);
    const mo = Number(mDot[2]);
    const y = Number(mDot[3]);
    const dt = new Date(y, mo - 1, d);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }

  // dd,mm,yyyy (xlsx a veces serializa así)
  const mComma = s.match(/^(\d{1,2}),(\d{1,2}),(\d{4})$/);
  if (mComma) {
    const d = Number(mComma[1]);
    const mo = Number(mComma[2]);
    const y = Number(mComma[3]);
    const dt = new Date(y, mo - 1, d);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }

  // dd/mm/yyyy
  const mSlash = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (mSlash) {
    const d = Number(mSlash[1]);
    const mo = Number(mSlash[2]);
    const y = Number(mSlash[3]);
    const dt = new Date(y, mo - 1, d);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }

  // fallback: try Date parsing
  const dt = new Date(s);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

async function main() {
  const { file } = parseArgs(process.argv.slice(2));
  const abs = path.isAbsolute(file) ? file : path.resolve(process.cwd(), file);
  if (!fs.existsSync(abs)) {
    throw new Error(`File not found: ${abs}`);
  }

  const wb = XLSX.readFile(abs, { cellDates: true });

  if (!wb.Sheets.ADMIN_CONFIG || !wb.Sheets.Jugadores || !wb.Sheets.Registro_Actividades) {
    throw new Error(
      `Missing required sheets. Found: ${wb.SheetNames.join(", ")}. Need ADMIN_CONFIG, Jugadores, Registro_Actividades.`,
    );
  }

  console.log("Importing from:", abs);
  console.log("Sheets:", wb.SheetNames.join(", "));

  // 1) Admin taxes
  const adminRows = XLSX.utils.sheet_to_json(wb.Sheets.ADMIN_CONFIG, {
    header: ["label", "rate"],
    range: 1, // start from row 2 (A2)
    blankrows: false,
  }) as Array<{ label?: unknown; rate?: unknown }>;

  const taxes = adminRows
    .map((r) => ({
      label: String(r.label ?? "").trim(),
      rate: Number(r.rate ?? 0),
    }))
    .filter((t) => t.label.length > 0);

  await prisma.adminTax.deleteMany({});
  for (const t of taxes) {
    const key =
      t.label.toLowerCase().includes("scout") ? "tax_scout" : t.label.toLowerCase().includes("prem") ? "premios" : t.label.toLowerCase().replaceAll(" ", "_");
    await prisma.adminTax.upsert({
      where: { key },
      update: { label: t.label, rate: t.rate },
      create: { key, label: t.label, rate: t.rate },
    });
  }
  console.log(`AdminTax: ${taxes.length} rows upserted`);

  // 2) Players
  const playerRows = XLSX.utils.sheet_to_json(wb.Sheets.Jugadores, { defval: "" }) as Array<Record<string, unknown>>;
  // Expect columns: Nick, Role, Cofre, Nivel de Multa
  const players = playerRows
    .map((r) => ({
      nick: String(r["Nick"] ?? "").trim(),
      roleRaw: r["Role"],
      cofreGroup: String(r["Cofre"] ?? "").trim() || null,
      penaltyLevel: String(r["Nivel de Multa"] ?? "").trim() || null,
    }))
    .filter((p) => p.nick.length > 0);

  await prisma.activityParticipant.deleteMany({});
  await prisma.activity.deleteMany({});
  await prisma.player.deleteMany({});

  for (const p of players) {
    await prisma.player.create({
      data: {
        nick: p.nick,
        role: normalizeRole(p.roleRaw),
        cofreGroup: p.cofreGroup,
        penaltyLevel: p.penaltyLevel,
      },
    });
  }
  console.log(`Players: ${players.length} created`);

  const playerByNick = new Map<string, string>();
  for (const p of await prisma.player.findMany({ select: { id: true, nick: true } })) {
    playerByNick.set(p.nick, p.id);
    playerByNick.set(p.nick.toLowerCase(), p.id);
  }

  // 3) Activities + participants from Registro_Actividades
  const regRows = XLSX.utils.sheet_to_json(wb.Sheets.Registro_Actividades, { defval: "" }) as Array<Record<string, unknown>>;
  const dateByLegacyId = new Map<number, Date>();

  type ActivityKey = string; // `${legacyId}`
  const activities = new Map<
    ActivityKey,
    {
      legacyId: number;
      activityDate: Date | null;
      lootItemsTotal: bigint;
      lootSilverTotal: bigint;
      playersCountMeta: number | null;
      scoutExtra: number;
      participants: Array<{
        nick: string;
        payoutSilver: bigint | null;
        payoutItems: bigint | null;
        silverPaid: boolean;
        itemsPaid: boolean;
      }>;
    }
  >();

  for (const r of regRows) {
    const legacyId = safeInt(r["ID"]) ?? safeInt(r["ID "]);
    const nick = String(r["Nick"] ?? "").trim();
    const parsedDate = parseExcelDate(r["Fecha"]);
    const activityDate = parsedDate ?? (legacyId ? dateByLegacyId.get(legacyId) : null);

    if (!legacyId || !nick) continue;
    if (parsedDate) dateByLegacyId.set(legacyId, parsedDate);

    const key = `${legacyId}`;

    const lootItemsTotal = safeBigInt(r["Monto Items"]) ?? BigInt(0);
    const lootSilverTotal = safeBigInt(r["Monto Silver"]) ?? BigInt(0);
    const playersCountMeta = safeInt(r["Players"]);
    const scoutExtra = safeInt(r["Scout?"]) ?? 0;

    const payoutSilver = safeBigInt(r["Pago Silver"]);
    const payoutItems = safeBigInt(r["Pago Items"]);
    const { silverPaid, itemsPaid } = parseEstado(r["Estado"]);

    const entry = activities.get(key) ?? {
      legacyId,
      activityDate: activityDate ?? null,
      lootItemsTotal,
      lootSilverTotal,
      playersCountMeta,
      scoutExtra,
      participants: [],
    };

    // Keep the first valid activityDate we see (Excel ID es el único de la actividad)
    if (!entry.activityDate && activityDate) entry.activityDate = activityDate;

    // Keep the first non-zero totals we see for the activity.
    if (entry.lootItemsTotal === BigInt(0) && lootItemsTotal !== BigInt(0)) entry.lootItemsTotal = lootItemsTotal;
    if (entry.lootSilverTotal === BigInt(0) && lootSilverTotal !== BigInt(0)) entry.lootSilverTotal = lootSilverTotal;
    if (!entry.playersCountMeta && playersCountMeta) entry.playersCountMeta = playersCountMeta;
    if (!entry.scoutExtra && scoutExtra) entry.scoutExtra = scoutExtra;

    entry.participants.push({ nick, payoutSilver, payoutItems, silverPaid, itemsPaid });
    activities.set(key, entry);
  }

  let createdActivities = 0;
  let createdParticipants = 0;
  let missingPlayers = 0;

  for (const a of activities.values()) {
    const act = await prisma.activity.create({
      data: {
        legacyId: a.legacyId,
        activityDate: a.activityDate,
        lootItemsTotal: a.lootItemsTotal,
        lootSilverTotal: a.lootSilverTotal,
        playersCountMeta: a.playersCountMeta,
        scoutExtra: a.scoutExtra,
      },
      select: { id: true },
    });
    createdActivities++;

    for (const p of a.participants) {
      const playerId = playerByNick.get(p.nick) ?? playerByNick.get(p.nick.toLowerCase());
      if (!playerId) {
        missingPlayers++;
        continue;
      }
      await prisma.activityParticipant.upsert({
        where: {
          activityId_playerId: {
            activityId: act.id,
            playerId,
          },
        },
        update: {
          attended: true,
          includedInLootSplit: true,
          payoutSilver: p.payoutSilver ?? BigInt(0),
          payoutItems: p.payoutItems ?? BigInt(0),
          silverPaid: p.silverPaid,
          itemsPaid: p.itemsPaid,
        },
        create: {
          activityId: act.id,
          playerId,
          attended: true,
          includedInLootSplit: true,
          payoutSilver: p.payoutSilver ?? BigInt(0),
          payoutItems: p.payoutItems ?? BigInt(0),
          silverPaid: p.silverPaid,
          itemsPaid: p.itemsPaid,
        },
      });
      createdParticipants++;
    }
  }

  console.log(`Activities: ${createdActivities} created`);
  console.log(`Participants: ${createdParticipants} created`);
  console.log(`Missing players referenced by Registro_Actividades: ${missingPlayers}`);

  console.log("Done.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

