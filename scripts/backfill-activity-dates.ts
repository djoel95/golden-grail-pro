import "dotenv/config";
import { prisma } from "../src/lib/db";

const START_YEAR = 2026;
const START_MONTH = 0;
const START_DAY = 1;

async function main() {
  const force = process.argv.includes("--force");
  const start = new Date(Date.UTC(START_YEAR, START_MONTH, START_DAY));

  const activities = await prisma.activity.findMany({
    where: force ? {} : { activityDate: null },
    orderBy: { legacyId: "asc" },
    select: { id: true, legacyId: true, activityDate: true },
  });

  console.log(
    `Backfill: ${activities.length} actividades desde ${start.toISOString().slice(0, 10)} (+1 día c/u)`,
  );

  for (let i = 0; i < activities.length; i++) {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + i);
    await prisma.activity.update({
      where: { id: activities[i].id },
      data: { activityDate: d },
    });
    if (i < 5 || i === activities.length - 1) {
      console.log(
        `  #${activities[i].legacyId ?? "?"} → ${d.toISOString().slice(0, 10)}`,
      );
    }
  }

  console.log("Done.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
