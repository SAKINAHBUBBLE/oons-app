// Partagé entre la liste (/app/achats) et le détail (/app/achats/[id]).
export function formatAmount(amountTotal: number | null, currency: string | null): string {
  if (amountTotal === null || !currency) return "";
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: currency.toUpperCase() }).format(
    amountTotal / 100,
  );
}

export function formatPurchaseDate(createdAt: string | null): string {
  if (!createdAt) return "";
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(
    new Date(createdAt),
  );
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  card: "Carte bancaire",
  paypal: "PayPal",
  link: "Link",
  sepa_debit: "Prélèvement SEPA",
  ideal: "iDEAL",
  bancontact: "Bancontact",
};

export function formatPaymentMethod(paymentMethodType: string | null): string {
  if (!paymentMethodType) return "Non renseigné";
  return PAYMENT_METHOD_LABELS[paymentMethodType] ?? paymentMethodType;
}
