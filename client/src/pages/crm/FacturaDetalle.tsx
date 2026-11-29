/**
 * CRM FacturaDetalle — Ver y editar una factura existente
 * Incluye botón de descarga PDF
 */

import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { ArrowLeft, Download, Save, Loader2, FileText, Send, Banknote } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import CRMLayout from "@/components/CRMLayout";
import RegisterPaymentModal from "@/components/RegisterPaymentModal";
import { formatPaymentDate, paymentMethodLabel } from "@shared/invoicePayment";
import InvoiceItemsEditor, { type InvoiceItemDraft, sumItems, toItemsPayload } from "@/components/InvoiceItemsEditor";

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  draft:     { label: "Borrador",   color: "bg-gray-100 text-gray-600" },
  sent:      { label: "Enviada",    color: "bg-blue-100 text-blue-700" },
  paid:      { label: "Pagada",     color: "bg-green-100 text-green-700" },
  cancelled: { label: "Cancelada",  color: "bg-red-100 text-red-700" },
};

export default function FacturaDetalle() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id ?? "0", 10);
  const [, navigate] = useLocation();

  const { data: invoiceData, isLoading, refetch } = trpc.crm.invoices.get.useQuery({ id }, { enabled: !!id });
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
  /** Cambios sin guardar: registrar el cobro recarga la factura y los perdería */
  const [dirty, setDirty] = useState(false);
  const [paying, setPaying] = useState(false);

  const [items, setItems] = useState<InvoiceItemDraft[]>([]);

  // Populate form when data loads
  useEffect(() => {
    if (!invoiceData) return;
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
    onSuccess: () => {
      toast.success("Factura actualizada");
      refetch();
    },
    onError: (e) => toast.error(e.message),
  });

  const [isSending, setIsSending] = useState(false);
  const sendByEmail = trpc.crm.invoices.sendByEmail.useMutation({
    onSuccess: (data) => {
      setIsSending(false);
      toast.success(`Factura enviada a ${data.sentTo}`);
      refetch();
    },
    onError: (e) => {
      setIsSending(false);
      toast.error(e.message ?? "Error al enviar la factura");
    },
  });

  function handleSendEmail() {
    setIsSending(true);
    sendByEmail.mutate({ id });
  }

  const openPayment = () => {
    if (dirty) toast.info("Guarda o descarta los cambios de la factura antes de registrar el cobro.");
    else setPaying(true);
  };

  const handleStatus = (next: "draft" | "sent" | "paid" | "cancelled") => {
    const current = invoiceData?.invoice.status;
    // «Pagada» no se guarda con el formulario: se abre el modal y el estado solo cambia al confirmar
    if (next === "paid") {
      if (current === "sent" && form.status === "sent") openPayment();
      else if (current === "cancelled") toast.info("Una factura cancelada no admite cobros.");
      else toast.info("Primero emite la factura: cambia el estado a «Enviada», guarda y después registra el cobro.");
      return;
    }
    setForm((f) => ({ ...f, status: next }));
    setDirty(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const current = invoiceData!.invoice.status;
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
      notes: form.notes || undefined,
      issuedAt: form.issuedDate ? new Date(form.issuedDate).getTime() : undefined,
      dueAt: form.dueDate ? new Date(form.dueDate).getTime() : undefined,
      items: toItemsPayload(items),
    });
  };

  const inputClass = "w-full px-3 py-2.5 text-sm bg-white border border-[oklch(0.92_0.01_80)] text-[oklch(0.18_0.018_55)] focus:outline-none focus:border-[oklch(0.52_0.08_148)] transition-colors font-body";
  const labelClass = "block text-xs text-[oklch(0.38_0.02_55)] font-body mb-1.5 uppercase tracking-wider";

  if (isLoading) {
    return (
      <CRMLayout title="Factura">
        <div className="flex items-center justify-center py-20">
          <div className="w-6 h-6 border-2 border-[oklch(0.52_0.08_148)] border-t-transparent rounded-full animate-spin" />
        </div>
      </CRMLayout>
    );
  }

  if (!invoiceData) {
    return (
      <CRMLayout title="Factura">
        <div className="text-center py-20">
          <FileText size={32} className="mx-auto text-[oklch(0.88_0.015_75)] mb-3" />
          <p className="text-sm text-[oklch(0.52_0.02_60)] font-body">Factura no encontrada</p>
          <Link href="/crm/facturas" className="inline-flex items-center gap-1.5 mt-4 text-[oklch(0.52_0.08_148)] text-xs font-body hover:underline no-underline">
            <ArrowLeft size={13} /> Volver a facturas
          </Link>
        </div>
      </CRMLayout>
    );
  }

  const { invoice: inv } = invoiceData;
  const sc = STATUS_CONFIG[inv.status] ?? STATUS_CONFIG.draft;

  return (
    <CRMLayout title={`Factura ${inv.invoiceNumber}`}>
      <div className="max-w-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <Link
            href="/crm/facturas"
            className="inline-flex items-center gap-1.5 text-xs text-[oklch(0.52_0.02_60)] font-body hover:text-[oklch(0.52_0.08_148)] transition-colors no-underline"
          >
            <ArrowLeft size={13} /> Volver a facturas
          </Link>

          {/* Acciones */}
          <div className="flex flex-wrap items-center justify-end gap-2">
            {inv.status === "sent" && (
              <button
                type="button"
                onClick={openPayment}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[oklch(0.38_0.07_148)] text-white text-xs tracking-widest uppercase font-body hover:bg-[oklch(0.32_0.06_148)] transition-colors"
                style={{ borderRadius: 0, letterSpacing: "0.08em" }}
              >
                <Banknote size={13} />
                Registrar cobro
              </button>
            )}
            {/* Enviar por email */}
            {invoiceData.client?.email && (
              <button
                onClick={handleSendEmail}
                disabled={isSending}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[oklch(0.52_0.08_148)] text-white text-xs tracking-widest uppercase font-body hover:bg-[oklch(0.38_0.07_148)] transition-colors disabled:opacity-60"
                style={{ borderRadius: 0, letterSpacing: "0.08em" }}
                title={`Enviar a ${invoiceData.client.email}`}
              >
                {isSending ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                Enviar por email
              </button>
            )}
            {/* Descargar PDF */}
            <a
              href={`/api/invoices/${inv.id}/pdf`}
              download={`factura-${inv.invoiceNumber}.pdf`}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-[oklch(0.52_0.08_148)] text-[oklch(0.52_0.08_148)] text-xs tracking-widest uppercase font-body hover:bg-[oklch(0.52_0.08_148)]/5 transition-colors"
              style={{ borderRadius: 0, letterSpacing: "0.08em" }}
            >
              <Download size={13} />
              Descargar PDF
            </a>
          </div>
        </div>

        {/* Info badge */}
        <div className="flex items-center gap-3 mb-5">
          <span className="font-mono text-base text-[oklch(0.18_0.018_55)]" style={{ fontWeight: 600 }}>
            {inv.invoiceNumber}
          </span>
          <span className={`text-[0.6rem] px-2 py-0.5 font-body uppercase tracking-wider ${sc.color}`}>
            {sc.label}
          </span>
        </div>

        {inv.status === "paid" && (
          <dl className="mb-5 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 bg-green-50 border border-green-200 px-4 py-3 text-sm font-body" data-testid="payment-details">
            <dt className="text-green-800">Fecha de cobro</dt><dd>{formatPaymentDate(inv.paidAt) ?? "No registrada"}</dd>
            <dt className="text-green-800">Forma de pago</dt><dd>{paymentMethodLabel(inv.paymentMethod) ?? "No registrada"}</dd>
            {inv.paymentReference && (<><dt className="text-green-800">Referencia</dt><dd className="whitespace-pre-line break-words">{inv.paymentReference}</dd></>)}
          </dl>
        )}
        {inv.status === "draft" && (
          <p className="mb-5 text-xs font-body text-[oklch(0.45_0.02_55)] bg-[oklch(0.97_0.006_85)] border border-[oklch(0.92_0.01_80)] px-4 py-3">
            ¿Ya te la han pagado? Emítela primero: cambia el estado a «Enviada» y guarda (no envía ningún correo). Después aparecerá «Registrar cobro».
          </p>
        )}

        <form onSubmit={handleSubmit} onChange={(e) => { if ((e.target as HTMLInputElement).name !== "status") setDirty(true); }} className="bg-white border border-[oklch(0.92_0.01_80)] p-6 space-y-5">
          {/* Estado */}
          <div>
            <label className={labelClass} style={{ fontWeight: 500 }}>Estado</label>
            <select
              name="status"
              aria-label="Estado"
              value={form.status}
              onChange={(e) => handleStatus(e.target.value as typeof form.status)}
              disabled={inv.status === "paid"}
              className={`${inputClass} disabled:bg-[oklch(0.97_0.006_85)] disabled:cursor-not-allowed`}
              style={{ borderRadius: 0 }}
            >
              {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </select>
            {inv.status === "paid" && (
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
            <Link
              href="/crm/facturas"
              className="inline-flex items-center px-6 py-2.5 border border-[oklch(0.92_0.01_80)] text-[oklch(0.38_0.02_55)] text-xs tracking-widest uppercase font-body hover:border-[oklch(0.52_0.08_148)] transition-colors no-underline"
              style={{ borderRadius: 0, letterSpacing: "0.08em" }}
            >
              Cancelar
            </Link>
          </div>
        </form>
      </div>

      {paying && (
        <RegisterPaymentModal
          invoice={{
            id: inv.id,
            invoiceNumber: inv.invoiceNumber,
            clientName: invoiceData.client ? `${invoiceData.client.firstName} ${invoiceData.client.lastName}` : "—",
            total: inv.total,
            notedPaidAt: inv.paidAt,
          }}
          onClose={() => setPaying(false)}
          onRegistered={refetch}
        />
      )}
    </CRMLayout>
  );
}
