"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";

const createSchema = z.object({
  nick: z.string().trim().min(2).max(32),
  role: z.enum(["CALLER", "DPS", "HEALER", "SUPPORT", "TANK", "GA", "OTHER"]),
  cofreGroup: z.string().trim().max(24).optional().or(z.literal("")),
});

export async function createMember(formData: FormData) {
  const parsed = createSchema.parse({
    nick: formData.get("nick"),
    role: formData.get("role"),
    cofreGroup: formData.get("cofreGroup"),
  });

  await prisma.player.create({
    data: {
      nick: parsed.nick,
      role: parsed.role,
      cofreGroup: parsed.cofreGroup ? parsed.cofreGroup : null,
      active: true,
    },
  });

  revalidatePath("/members");
}

const updateSchema = z.object({
  id: z.string().min(1),
  role: z.enum(["CALLER", "DPS", "HEALER", "SUPPORT", "TANK", "GA", "OTHER"]),
  cofreGroup: z.string().trim().max(24).optional().or(z.literal("")),
  active: z.enum(["0", "1"]),
});

export async function updateMember(formData: FormData) {
  const parsed = updateSchema.parse({
    id: formData.get("id"),
    role: formData.get("role"),
    cofreGroup: formData.get("cofreGroup"),
    active: formData.get("active"),
  });

  await prisma.player.update({
    where: { id: parsed.id },
    data: {
      role: parsed.role,
      cofreGroup: parsed.cofreGroup ? parsed.cofreGroup : null,
      active: parsed.active === "1",
    },
  });

  revalidatePath("/members");
}

