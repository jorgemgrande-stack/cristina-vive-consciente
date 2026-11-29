/**
 * Cambios de estado de una factura. Es el ÚNICO sitio que puede dejarla en «Pagada»: estado y datos del cobro se
 * escriben en una sola sentencia condicionada al estado de partida, así que repetir la petición no sobrescribe nada.
 */
import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";
import { invoices } from "../drizzle/schema";
import { paymentTimestamp, type PaymentMethod } from "../shared/invoicePayment";
import { getDb } from "./db";

export type InvoiceStatus = "draft" | "sent" | "paid" | "cancelled";

async function db() {
  const d = await getDb();
  if (!d) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Base de datos no disponible" });
  return d;
}

async function statusOf(id: number): Promise<InvoiceStatus> {
  const [row] = await (await db()).select({ status: invoices.status }).from(invoices).where(eq(invoices.id, id)).limit(1);
  if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Factura no encontrada" });
  return row.status;
}

/** Registra un cobro ya recibido fuera del CRM. Solo desde «Enviada». No envía ningún correo. */
export async function registerInvoicePayment(input: { id: number; paidOn: string; method: PaymentMethod; reference?: string }) {
  const paidAt = paymentTimestamp(input.paidOn);
  if (paidAt === null) throw new TRPCError({ code: "BAD_REQUEST", message: "La fecha de cobro no es válida: no puede ser futura." });
  const result = await (await db())
    .update(invoices)
    .set({ status: "paid", paidAt, paymentMethod: input.method, paymentReference: input.reference?.trim() || null })
    .where(and(eq(invoices.id, input.id), eq(invoices.status, "sent")));
  if ((result[0] as { affectedRows: number }).affectedRows) return;

  const status = await statusOf(input.id);
  if (status === "paid") throw new TRPCError({ code: "CONFLICT", message: "Esta factura ya figura como pagada: no se ha cambiado el cobro registrado." });
  if (status === "cancelled") throw new TRPCError({ code: "BAD_REQUEST", message: "La factura está cancelada: no admite cobros." });
  throw new TRPCError({ code: "BAD_REQUEST", message: "Emite la factura (estado «Enviada») antes de registrar el cobro." });
}

/**
 * Resto de cambios de estado. Salir de «Pagada» borra el cobro, así que exige `revertPayment`: una pantalla
 * desactualizada que reenvíe el estado antiguo no puede deshacer un cobro sin querer.
 */
export async function changeInvoiceStatus(id: number, from: InvoiceStatus, to: InvoiceStatus, revertPayment = false) {
  if (to === "paid") throw new TRPCError({ code: "BAD_REQUEST", message: "Para marcarla como pagada usa «Registrar cobro»." });
  if (from === "paid" && !revertPayment) {
    throw new TRPCError({ code: "CONFLICT", message: "La factura tiene un cobro registrado. Recarga la página antes de cambiar su estado." });
  }
  const result = await (await db())
    .update(invoices)
    .set({ status: to, ...(from === "paid" ? { paidAt: null, paymentMethod: null, paymentReference: null } : {}) })
    .where(and(eq(invoices.id, id), eq(invoices.status, from)));
  if (!(result[0] as { affectedRows: number }).affectedRows) {
    throw new TRPCError({ code: "CONFLICT", message: "La factura ha cambiado mientras tanto. Recarga la página." });
  }
}
