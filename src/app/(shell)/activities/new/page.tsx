import { prisma } from "@/lib/db";
import ActivityForm from "./ui/ActivityForm";

export default async function NewActivityPage() {
  const [players, taxes] = await Promise.all([
    prisma.player.findMany({
      where: { active: true },
      orderBy: [{ nick: "asc" }],
      select: {
        id: true,
        nick: true,
        role: true,
        cofreGroup: true,
      },
    }),
    prisma.adminTax.findMany(),
  ]);

  let taxScout = 0.1;
  let premios = 0.1;
  for (const t of taxes) {
    const rate = Number(t.rate);
    if (t.key === "tax_scout") taxScout = rate;
    if (t.key === "premios") premios = rate;
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Nueva actividad</h1>
        <p className="mt-2 text-sm text-[color:var(--muted)]">
          Montos, participantes, looter aleatorio y split automático (descuento{" "}
          {Math.round((taxScout + premios) * 100)}%).
        </p>
      </div>

      <ActivityForm
        players={players}
        discountTotal={taxScout + premios}
        taxScout={taxScout}
        premios={premios}
      />
    </div>
  );
}
