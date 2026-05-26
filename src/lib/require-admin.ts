import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, isValidAdminCookieValue } from "@/lib/auth";

export async function requireAdmin() {
  const pin = process.env.ADMIN_PIN ?? "";
  if (!pin) return false;
  const cookie = (await cookies()).get(ADMIN_COOKIE_NAME)?.value;
  return isValidAdminCookieValue(pin, cookie);
}
