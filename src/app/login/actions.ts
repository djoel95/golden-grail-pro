"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE_NAME, createAdminCookieValue } from "@/lib/auth";

export async function loginWithPin(formData: FormData) {
  const pin = String(formData.get("pin") ?? "");
  const expected = process.env.ADMIN_PIN ?? "";
  if (!expected) {
    throw new Error("Missing ADMIN_PIN env var");
  }

  if (pin !== expected) {
    redirect("/login?error=1");
  }

  const value = await createAdminCookieValue(expected);
  (await cookies()).set(ADMIN_COOKIE_NAME, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });

  redirect("/");
}

export async function logout() {
  (await cookies()).delete(ADMIN_COOKIE_NAME);
  redirect("/login");
}

