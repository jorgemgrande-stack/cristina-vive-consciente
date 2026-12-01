/**
 * Registrar el cobro de una factura. Datos de prueba que se borran al terminar.
 * Solo corre con SITE_TEST_DATABASE_URL (BD de pruebas con la migración 0037).
 */
import { describe, expect, it, vi } from "vitest";
import { paymentTimestamp, todayInSpain } from "../shared/invoicePayment";

const mail = vi.hoisted(() => ({ sendInvoiceEmail: vi.fn(async () => undefined) }));
vi.mock("./email", async (original) => ({ ...(await original<object>()), ...mail }));
vi.mock("./invoicePdf", () => ({ generateInvoicePdf: vi.fn(async () => Buffer.from("pdf")) }));

describe("fecha de cobro", () => {
  const now = new Date("2026-11-29T23:30:00Z"); // en España ya es día 30
  it("admite hoy y fechas anteriores; rechaza futuras e inexistentes", () => {
    expect(todayInSpain(now)).toBe("2026-11-30");
    expect(paymentTimestamp("2026-11-30", now)).not.toBeNull();
    expect(new Date(paymentTimestamp("2026-01-15", now)!).toISOString()).toBe("2026-01-15T12:00:00.000Z");
    for (const bad of ["2026-12-01", "2026-02-30", "1999-12-31", "", "15/01/2026"]) expect(paymentTimestamp(bad, now)).toBeNull();
  });
});

const URL = process.env.SITE_TEST_DATABASE_URL;
const d = describe.runIf(!!URL && /(_test|test_)/.test(URL ?? ""));

d("Registrar cobro de una factura", () => {
  it("una sola vez desde «Enviada», sin tocar número ni importes; la pagada no cambia y el envío no falla si otra acción se adelanta", async () => {
    process.env.DATABASE_URL = URL;
    const { crmRouter } = await import("./routers/crm");
    const dbm = await import("./db");
    const { clients, invoices } = await import("../drizzle/schema");
    const { eq } = await import("drizzle-orm");
    const conn = (await dbm.getDb())!;
    const admin = crmRouter.createCaller({ user: { id: 1, role: "admin" }, req: {}, res: {} } as any).invoices;
    const anon = crmRouter.createCaller({ user: null, req: {}, res: {} } as any).invoices;
    const tag = `cob${Date.now()}`;
    const [c] = (await conn.insert(clients).values({ firstName: "Prueba", lastName: tag, email: `${tag}@mail.test` })) as any;
    const make = async (n: number, extra: Record<string, unknown> = {}) => {
      const [r] = (await conn.insert(invoices).values({ clientId: c.insertId, invoiceNumber: `${tag}-${n}`, subtotal: "60.00", total: "60.00", concept: "Prueba", issuedAt: Date.parse("2026-03-01"), ...extra } as any)) as any;
      return r.insertId as number;
    };
    const row = async (id: number) => (await conn.select().from(invoices).where(eq(invoices.id, id)))[0];

    try {
      const id = await make(1);
      const pay = { id, paidOn: "2026-02-10", method: "bizum" as const, reference: "  Concepto 123  " };

      await expect(anon.registerPayment(pay)).rejects.toThrow();
      await expect(admin.registerPayment(pay)).rejects.toThrow(/Emite la factura/); // borrador
      await admin.update({ id, status: "sent" }); // emitir sin enviar correo
      await expect(admin.update({ id, status: "paid" })).rejects.toThrow(/Registrar cobro/); // ya no basta con el estado
      await expect(admin.registerPayment({ ...pay, paidOn: "2999-01-01" })).rejects.toThrow(/futura/);
      await expect(admin.registerPayment({ ...pay, method: "cheque" as any })).rejects.toThrow();
      expect(await row(id)).toMatchObject({ status: "sent", paidAt: null, paymentMethod: null });

      // Doble clic: dos peticiones a la vez, solo una gana
      const both = await Promise.allSettled([admin.registerPayment(pay), admin.registerPayment({ ...pay, method: "efectivo" })]);
      expect(both.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
      const paid = await row(id);
      expect(paid).toMatchObject({ status: "paid", paidAt: Date.parse("2026-02-10T12:00:00Z"), invoiceNumber: `${tag}-1`, subtotal: "60.00", total: "60.00" });
      await expect(admin.registerPayment({ ...pay, paidOn: "2026-02-11", method: "otro" })).rejects.toThrow(/ya figura como pagada/);
      expect(await row(id)).toMatchObject({ paidAt: paid.paidAt, paymentMethod: paid.paymentMethod, paymentReference: "Concepto 123" });

      // Guardar la factura pagada sin tocar el estado conserva el cobro
      await admin.update({ id, status: "paid", notes: "nota" });
      // Ni el desplegable ni una pantalla desactualizada cambian el estado de una pagada
      for (const status of ["draft", "sent", "cancelled"] as const) {
        await expect(admin.update({ id, status, notes: "intento" })).rejects.toThrow(/está pagada/);
      }
      await expect(admin.update({ id, status: "sent", revertPayment: true } as any)).rejects.toThrow(/está pagada/);
      expect(await row(id)).toMatchObject({ status: "paid", notes: "nota", paidAt: paid.paidAt, paymentMethod: paid.paymentMethod, paymentReference: "Concepto 123" });

      // Editar: las notas y el vencimiento también se pueden dejar vacíos
      await admin.update({ id, notes: "", dueAt: Date.parse("2026-04-01") });
      await admin.update({ id, dueAt: null });
      expect(await row(id)).toMatchObject({ status: "paid", notes: "", dueAt: null, paidAt: paid.paidAt });

      // Canceladas, fuera
      const cancelled = await make(2, { status: "cancelled" });
      await expect(admin.registerPayment({ ...pay, id: cancelled })).rejects.toThrow(/cancelada/);

      // Antigua pagada sin fecha ni forma: se lee y se conserva
      const old = await make(3, { status: "paid" });
      expect((await admin.get({ id: old })).invoice).toMatchObject({ status: "paid", paidAt: null, paymentMethod: null });
      await expect(admin.registerPayment({ ...pay, id: old })).rejects.toThrow(/ya figura como pagada/);

      expect(mail.sendInvoiceEmail).not.toHaveBeenCalled();

      // ── El correo sale y, mientras tanto, otra acción ya ha cambiado la factura: el envío es un éxito ──
      for (const [n, meanwhile, final] of [
        [4, async (i: number) => admin.update({ id: i, status: "sent" }), "sent"],
        [5, async (i: number) => { await admin.update({ id: i, status: "sent" }); await admin.registerPayment({ ...pay, id: i }); }, "paid"],
        [6, async () => undefined, "sent"], // sin cambios por medio: el borrador queda emitido
      ] as const) {
        const draft = await make(n);
        mail.sendInvoiceEmail.mockImplementationOnce(async () => { await meanwhile(draft); });
        await expect(admin.sendByEmail({ id: draft })).resolves.toMatchObject({ success: true, sentTo: `${tag}@mail.test` });
        expect((await row(draft)).status).toBe(final);
      }
      expect(mail.sendInvoiceEmail).toHaveBeenCalledTimes(3);
    } finally {
      await conn.delete(invoices).where(eq(invoices.clientId, c.insertId));
      await conn.delete(clients).where(eq(clients.id, c.insertId));
    }
  });
});
