"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function BackNav() {
  const pathname = usePathname();

  if (pathname === "/" || pathname === "/login") return null;

  let href = "/";
  let label = "Volver al inicio";

  if (pathname.startsWith("/activities/new")) {
    href = "/activities";
    label = "Volver a actividades";
  } else if (pathname.startsWith("/activities")) {
    href = "/";
    label = "Volver al inicio";
  }

  return (
    <div className="mb-6">
      <Link
        href={href}
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-[color:var(--card-border)] bg-[color:var(--card)] px-3 text-sm text-[color:var(--muted)] transition-colors hover:border-[color:var(--gold)] hover:text-[color:var(--foreground)]"
      >
        <span aria-hidden>←</span>
        {label}
      </Link>
    </div>
  );
}
