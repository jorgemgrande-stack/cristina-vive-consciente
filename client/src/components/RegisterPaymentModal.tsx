/** «Registrar cobro»: el mismo modal en el listado y en la ficha de la factura. */
import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { PAYMENT_METHODS, formatPaymentDate, todayInSpain, type PaymentMethod } from "@shared/invoicePayment";

export interface PayableInvoice {
  id: number;
  invoiceNumber: string;
  clientName: string;
  total: string;
  /** Fecha de pago anotada antes de existir este flujo (la factura sigue sin cobrar) */
  notedPaidAt?: number | null;
}

const inputClass = "w-full px-3 py-2.5 text-sm bg-white border border-[oklch(0.92_0.01_80)] text-[oklch(0.18_0.018_55)] focus:outline-none focus:border-[oklch(0.52_0.08_148)] font-body";
const labelClass = "block text-xs text-[oklch(0.38_0.02_55)] font-body mb-1.5 uppercase tracking-wider font-medium";

/** Montar solo cuando haya factura elegida: cada apertura empieza en blanco. */
export default function RegisterPaymentModal({ invoice, onClose, onRegistered }: { invoice: PayableInvoice; onClose: () => void; onRegistered: () => void | Promise<unknown> }) {
  const [paidOn, setPaidOn] = useState(() => todayInSpain());
  const [method, setMethod] = useState<PaymentMethod | "">("");
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const sent = useRef(false); // un doble clic llega antes de que el botón se desactive

  const register = trpc.crm.invoices.registerPayment.useMutation({
    onSuccess: async () => {
      toast.success(`Cobro de la factura ${invoice.invoiceNumber} registrado`);
      await onRegistered();
      onClose();
    },
    onError: (e) => {
      sent.current = false;
      setError(e.message || "No se ha podido guardar el cobro.");
      if (e.data?.code === "CONFLICT") void onRegistered(); // ya estaba cobrada: que se vea
    },
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!method || sent.current) return;
    sent.current = true;
    setError("");
    register.mutate({ id: invoice.id, paidOn, method, reference: reference.trim() || undefined });
  };

  const total = Number(invoice.total).toLocaleString("es-ES", { style: "currency", currency: "EUR" });

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !register.isPending) onClose(); }}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto" style={{ borderRadius: 0 }}>
        <DialogTitle className="font-heading text-lg text-[oklch(0.35_0.05_148)]">Registrar cobro</DialogTitle>
        <DialogDescription className="text-xs font-body text-[oklch(0.52_0.02_60)]">
          Anota un pago que ya has recibido. No cobra nada ni envía correos.
        </DialogDescription>

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 bg-[oklch(0.97_0.006_85)] border border-[oklch(0.92_0.01_80)] px-4 py-3 text-sm font-body">
          <dt className="text-[oklch(0.52_0.02_60)]">Factura</dt><dd className="text-right font-mono">{invoice.invoiceNumber}</dd>
          <dt className="text-[oklch(0.52_0.02_60)]">Cliente</dt><dd className="text-right break-words">{invoice.clientName}</dd>
          <dt className="text-[oklch(0.52_0.02_60)]">Total a cobrar</dt><dd className="text-right font-semibold">{total}</dd>
        </dl>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className={labelClass} htmlFor="pay-date">Fecha real de cobro *</label>
            <input id="pay-date" type="date" required value={paidOn} max={todayInSpain()} min="2000-01-01" onChange={(e) => setPaidOn(e.target.value)} className={inputClass} />
            {invoice.notedPaidAt && (
              <p className="mt-1 text-xs font-body text-amber-700">Esta factura tenía anotada la fecha de pago {formatPaymentDate(invoice.notedPaidAt)}. Se guardará la que indiques aquí.</p>
            )}
          </div>
          <div>
            <label className={labelClass} htmlFor="pay-method">Forma de pago *</label>
            <select id="pay-method" required value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod | "")} className={inputClass}>
              <option value="">Seleccionar…</option>
              {Object.entries(PAYMENT_METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="pay-reference">Referencia u observaciones</label>
            <textarea id="pay-reference" rows={2} maxLength={500} value={reference} onChange={(e) => setReference(e.target.value)} className={`${inputClass} resize-none`} />
          </div>

          {error && <p role="alert" className="text-sm font-body text-red-600">{error}</p>}

          <div className="flex gap-3 justify-end">
            <button type="button" onClick={onClose} disabled={register.isPending} className="px-4 py-2 border border-[oklch(0.92_0.01_80)] text-sm font-body text-[oklch(0.38_0.02_55)] hover:bg-[oklch(0.97_0.006_85)] disabled:opacity-50">
              Cancelar
            </button>
            <button type="submit" disabled={register.isPending} className="inline-flex items-center gap-2 px-4 py-2 bg-[oklch(0.52_0.08_148)] text-white text-sm font-body hover:bg-[oklch(0.38_0.07_148)] disabled:opacity-60">
              {register.isPending && <Loader2 size={13} className="animate-spin" />}
              Confirmar cobro
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
