import PaymentsPanel from "./ui/PaymentsPanel";
import {
  getPaymentsSummary,
  serializePaymentsSummary,
} from "@/lib/services/payments";

export default async function PaymentsPage() {
  const summary = await getPaymentsSummary();
  const rows = serializePaymentsSummary(summary);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Panel de pagos</h1>
        <p className="mt-2 text-sm text-[color:var(--muted)]">
          Balances por jugador. Marca silver o items como pagados y la lista se
          actualiza al instante.
        </p>
      </div>

      <PaymentsPanel rows={rows} />
    </div>
  );
}
