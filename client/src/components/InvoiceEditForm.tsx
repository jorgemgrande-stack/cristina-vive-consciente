/**
 * Formulario de edición de una factura: el mismo en la ficha y en el modal del listado.
 */
import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Save, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { trpc, type RouterOutputs } from "@/lib/trpc";
import InvoiceItemsEditor, { type InvoiceItemDraft, sumItems, toItemsPayload } from "@/components/InvoiceItemsEditor";

export const INVOICE_STATUS: Record<string, { label: string; color: string }> = {
  draft:     { label: "Borrador",   color: "bg-gray-100 text-gray-600" },
  sent:      { label: "Enviada",    color: "bg-blue-100 text-blue-700" },
  paid:      { label: "Pagada",     color: "bg-green-100 text-green-700" },
  cancelled: { label: "Cancelada",  color: "bg-red-100 text-red-700" },
};

interface Props {
  invoiceData: RouterOutputs["crm"]["invoices"]["get"];
  /** Hay cambios sin guardar */
  onDirtyChange: (dirty: boolean) => void;
  /** Se ha elegido «Pagada» en una factura emitida: el cobro se registra aparte */
  onRequestPayment: () => void;
  onSaved: () => void | Promise<unknown>;
  /** Sin él, «Cancelar» vuelve al listado */
  onCancel?: () => void;
  className?: string;
}

export default function InvoiceEditForm({ invoiceData, onDirtyChange, onRequestPayment, onSaved, onCancel, className }: Props) {
  const id = invoiceData.invoice.id;
  const { data: clients } = trpc.crm.clients.list.useQuery({});

  const [form, setForm] = useState({
    clientId: 0,
    concept: "",
    subtotal: "",
    tax: "0",
    total: "",
    notes: "",
    status: "draft" as "draft" | "sent" | "paid" | "cancelled",
    issuedDate: "",
    dueDate: "",
  });
  const [dirty, setDirty] = useState(false);
  useEffect(() => onDirtyChange(dirty), [dirty]);

  const [items, setItems] = useState<InvoiceItemDraft[]>([]);

  // Populate form when data loads
  useEffect(() => {
    const inv = invoiceData.invoice;
    setForm({
      clientId: inv.clientId,
      concept: inv.concept ?? "",
      subtotal: inv.subtotal?.toString() ?? "",
      tax: inv.tax?.toString() ?? "0",
      total: inv.total?.toString() ?? "",
      notes: inv.notes ?? "",
      status: inv.status as any,
      issuedDate: inv.issuedAt ? new Date(inv.issuedAt).toISOString().split("T")[0] : "",
      dueDate: inv.dueAt ? new Date(inv.dueAt).toISOString().split("T")[0] : "",
    });
    setDirty(false);
    setItems(
      (invoiceData.items ?? []).map((it) => ({
        description: it.description,
        quantity: it.quantity?.toString() ?? "1",
        unitPrice: it.unitPrice?.toString() ?? "0",
      }))
    );
  }, [invoiceData]);

  // Si hay líneas, la base imponible se calcula a partir de ellas
  useEffect(() => {
    if (items.length === 0) return;
    const sum = sumItems(items);
    setForm((f) => ({ ...f, subtotal: sum > 0 ? sum.toFixed(2) : "" }));
  }, [items]);

  // Auto-calculate total
  useEffect(() => {
    const sub = parseFloat(form.subtotal) || 0;
    const tax = parseFloat(form.tax) || 0;
    const total = sub + (sub * tax) / 100;
    setForm((f) => ({ ...f, total: total > 0 ? total.toFixed(2) : f.total }));
  }, [form.subtotal, form.tax]);

  const updateMutation = trpc.crm.invoices.update.useMutation({
    onSuccess: async () => {
      toast.success("Factura actualizada");
      setDirty(false);
      await onSaved();
    },
    onError: (e) => toast.error(e.message),
  });

  const handleStatus = (next: "draft" | "sent" | "paid" | "cancelled") => {
    const current = invoiceData.invoice.status;
    // «Pagada» no se guarda con el formulario: se abre el modal y el estado solo cambia al confirmar
    if (next === "paid") {
      if (current === "sent" && form.status === "sent") onRequestPayment();
      else if (current === "cancelled") toast.info("Una factura cancelada no admite cobros.");
      else toast.info("Primero emite la factura: cambia el estado a «Enviada», guarda y después registra el cobro.");
      return;
    }
    setForm((f) => ({ ...f, status: next }));
    setDirty(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const current = invoiceData.invoice.status;
    // El estado de una pagada no se envía nunca (el desplegable está bloqueado)
    const changed = current !== "paid" && form.status !== current;
    updateMutation.mutate({
      id,
      clientId: form.clientId || undefined,
      concept: form.concept,
      subtotal: form.subtotal || form.total,
      tax: form.tax || "0",
      total: form.total,
      status: changed ? form.status : undefined,
      notes: form.notes,
      issuedAt: form.issuedDate ? new Date(form.issuedDate).getTime() : undefined,
      dueAt: form.dueDate ? new Date(form.dueDate).getTime() : null,
      items: toItemsPayload(items),
    });
  };

  const inputClass = "w-full px-3 py-2.5 text-sm bg-white border border-[oklch(0.92_0.01_80)] text-[oklch(0.18_0.018_55)] focus:outline-none focus:border-[oklch(0.52_0.08_148)] transition-colors font-body";
  const labelClass = "block text-xs text-[oklch(0.38_0.02_55)] font-body mb-1.5 uppercase tracking-wider";

  const cancelClass = "inline-flex items-center px-6 py-2.5 border border-[oklch(0.92_0.01_80)] text-[oklch(0.38_0.02_55)] text-xs tracking-widest uppercase font-body hover:border-[oklch(0.52_0.08_148)] transition-colors no-underline";

  return (
    <form onSubmit={handleSubmit} onChange={(e) => { if ((e.target as HTMLInputElement).name !== "status") setDirty(true); }} className={className}>
      {/* Estado */}
      <div>
        <label className={labelClass} style={{ fontWeight: 500 }}>Estado</label>
        <select
          name="status"
          aria-label="Estado"
          value={form.status}
          onChange={(e) => handleStatus(e.target.value as typeof form.status)}
          disabled={invoiceData.invoice.status === "paid"}
          className={`${inputClass} disabled:bg-[oklch(0.97_0.006_85)] disabled:cursor-not-allowed`}
          style={{ borderRadius: 0 }}
        >
          {Object.entries(INVOICE_STATUS).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        {invoiceData.invoice.status === "paid" && (
          <p className="mt-1 text-xs font-body text-[oklch(0.52_0.02_60)]">Una factura pagada no cambia de estado; sus datos de cobro se conservan.</p>
        )}
      </div>

      {/* Cliente */}
      <div>
        <label className={labelClass} style={{ fontWeight: 500 }}>
          Cliente
        </label>
        <select
          value={form.clientId || ""}
          onChange={(e) => setForm((f) => ({ ...f, clientId: parseInt(e.target.value) }))}
          className={inputClass}
          style={{ borderRadius: 0 }}
        >
          <option value="">Sin cliente</option>
          {clients?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.firstName} {c.lastName}
            </option>
          ))}
        </select>
      </div>

      {/* Concepto */}
      <div>
        <label className={labelClass} style={{ fontWeight: 500 }}>
          Concepto <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={form.concept}
          onChange={(e) => setForm((f) => ({ ...f, concept: e.target.value }))}
          placeholder="ej: Consulta holística de acompañamiento"
          required
          className={inputClass}
          style={{ borderRadius: 0 }}
        />
      </div>

      {/* Líneas de factura */}
      <InvoiceItemsEditor items={items} onChange={(next) => { setItems(next); setDirty(true); }} />

      {invoiceData.invoice.status === "paid" && (
        <p className="text-xs font-body text-amber-700">Esta factura está pagada. Si cambias los importes, el cobro ya registrado no se actualiza.</p>
      )}

      {/* Importes */}
      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className={labelClass} style={{ fontWeight: 500 }}>Base imponible (€)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={form.subtotal}
            onChange={(e) => setForm((f) => ({ ...f, subtotal: e.target.value }))}
            placeholder="0.00"
            readOnly={items.length > 0}
            className={`${inputClass} ${items.length > 0 ? "bg-[oklch(0.97_0.006_85)] cursor-not-allowed" : ""}`}
            style={{ borderRadius: 0 }}
          />
        </div>
        <div>
          <label className={labelClass} style={{ fontWeight: 500 }}>IVA (%)</label>
          <input
            type="number"
            step="1"
            min="0"
            max="100"
            value={form.tax}
            onChange={(e) => setForm((f) => ({ ...f, tax: e.target.value }))}
            placeholder="0"
            className={inputClass}
            style={{ borderRadius: 0 }}
          />
        </div>
        <div>
          <label className={labelClass} style={{ fontWeight: 500 }}>Total (€)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={form.total}
            onChange={(e) => setForm((f) => ({ ...f, total: e.target.value }))}
            placeholder="0.00"
            required
            className={`${inputClass} bg-[oklch(0.97_0.006_85)]`}
            style={{ borderRadius: 0 }}
          />
        </div>
      </div>

      {/* Fechas */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className={labelClass} style={{ fontWeight: 500 }}>Fecha de emisión</label>
          <input
            type="date"
            value={form.issuedDate}
            onChange={(e) => setForm((f) => ({ ...f, issuedDate: e.target.value }))}
            className={inputClass}
            style={{ borderRadius: 0 }}
          />
        </div>
        <div>
          <label className={labelClass} style={{ fontWeight: 500 }}>Vencimiento</label>
          <input
            type="date"
            value={form.dueDate}
            onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
            className={inputClass}
            style={{ borderRadius: 0 }}
          />
        </div>
      </div>

      {/* Notas */}
      <div>
        <label className={labelClass} style={{ fontWeight: 500 }}>Notas</label>
        <textarea
          value={form.notes}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          rows={3}
          className={`${inputClass} resize-none`}
          style={{ borderRadius: 0 }}
        />
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={updateMutation.isPending}
          className="inline-flex items-center gap-2 px-6 py-2.5 bg-[oklch(0.52_0.08_148)] text-white text-xs tracking-widest uppercase font-body hover:bg-[oklch(0.38_0.07_148)] transition-colors disabled:opacity-60"
          style={{ borderRadius: 0, letterSpacing: "0.08em" }}
        >
          {updateMutation.isPending ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
          Guardar cambios
        </button>
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            disabled={updateMutation.isPending}
            className={cancelClass}
            style={{ borderRadius: 0, letterSpacing: "0.08em" }}
          >
            Cancelar
          </button>
        ) : (
          <Link href="/crm/facturas" className={cancelClass} style={{ borderRadius: 0, letterSpacing: "0.08em" }}>
            Cancelar
          </Link>
        )}
      </div>
    </form>
  );
}
