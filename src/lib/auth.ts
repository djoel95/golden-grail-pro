export const ADMIN_COOKIE_NAME = "gg_admin";

function base64url(bytes: Uint8Array) {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes)
      .toString("base64")
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replaceAll("=", "");
  }
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

async function hmacSha256(secret: string, payload: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return base64url(new Uint8Array(sig));
}

export async function createAdminCookieValue(secretPin: string) {
  const payload = "admin";
  const sig = await hmacSha256(secretPin, payload);
  return `${payload}.${sig}`;
}

export async function isValidAdminCookieValue(
  secretPin: string,
  value: string | undefined,
) {
  if (!value) return false;
  const [payload, sig] = value.split(".");
  if (payload !== "admin" || !sig) return false;
  const expected = await hmacSha256(secretPin, payload);
  if (sig.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) {
    diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}
