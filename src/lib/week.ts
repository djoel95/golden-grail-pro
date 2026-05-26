/** Semana ISO: lunes 00:00 UTC → domingo 23:59:59 UTC */
export function getWeekBounds(reference = new Date()) {
  const d = new Date(reference);
  const day = d.getUTCDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;

  const start = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + diffToMonday),
  );
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 6);
  end.setUTCHours(23, 59, 59, 999);

  return { start, end };
}

export function shiftWeek(bounds: { start: Date; end: Date }, weeks: number) {
  const start = new Date(bounds.start);
  start.setUTCDate(start.getUTCDate() + weeks * 7);
  return getWeekBounds(start);
}

export function formatWeekLabel(start: Date, end: Date) {
  const fmt = new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  return `${fmt.format(start)} – ${fmt.format(end)}`;
}
