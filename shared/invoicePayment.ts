/** Cobro de una factura recibido fuera del CRM: formas de pago y fechas (comunes a servidor y pantalla). */
export const PAYMENT_METHODS = {
  transferencia: "Transferencia",
  bizum: "Bizum",
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
  otro: "Otro",
} as const;
export type PaymentMethod = keyof typeof PAYMENT_METHODS;
export const PAYMENT_METHOD_KEYS = Object.keys(PAYMENT_METHODS) as [PaymentMethod, ...PaymentMethod[]];

export const paymentMethodLabel = (m: string | null | undefined): string | null =>
  m ? (PAYMENT_METHODS[m as PaymentMethod] ?? m) : null;

/** Hoy en España, como AAAA-MM-DD. */
export const todayInSpain = (now: Date = new Date()): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

/**
 * AAAA-MM-DD → instante a guardar (mediodía UTC: es el mismo día en cualquier huso español).
 * `null` si la fecha no existe, es futura o es anterior a 2000. Puede ser anterior a la emisión (pago por adelantado).
 */
export function paymentTimestamp(day: string, now: Date = new Date()): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const ts = Date.parse(`${day}T12:00:00Z`);
  if (Number.isNaN(ts) || new Date(ts).toISOString().slice(0, 10) !== day) return null;
  return day < "2000-01-01" || day > todayInSpain(now) ? null : ts;
}

export const formatPaymentDate = (ts: number | null | undefined): string | null =>
  ts ? new Date(ts).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Madrid" }) : null;
