/**
 * CRM FacturaDetalle — Ver y editar una factura existente
 * Incluye botón de descarga PDF
 */

import { useState, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { ArrowLeft, Download, Loader2, FileText, Send, Banknote } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import CRMLayout from "@/components/CRMLayout";
import RegisterPaymentModal from "@/components/RegisterPaymentModal";
import { formatPaymentDate, paymentMethodLabel } from "@shared/invoicePayment";
import InvoiceEditForm, { INVOICE_STATUS } from "@/components/InvoiceEditForm";

export default function FacturaDetalle() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id ?? "0", 10);
  const [, navigate] = useLocation();

  const { data: invoiceData, isLoading, refetch } = trpc.crm.invoices.get.useQuery({ id }, { enabled: !!id });

  /** Cambios sin guardar: registrar el cobro recarga la factura y los perdería */
  const dirty = useRef(false);
  const [paying, setPaying] = useState(false);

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
    if (dirty.current) toast.info("Guarda o descarta los cambios de la factura antes de registrar el cobro.");
    else setPaying(true);
  };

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
  const sc = INVOICE_STATUS[inv.status] ?? INVOICE_STATUS.draft;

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

        <InvoiceEditForm
          key={inv.id}
          invoiceData={invoiceData}
          onDirtyChange={(d) => { dirty.current = d; }}
          onRequestPayment={openPayment}
          onSaved={refetch}
          className="bg-white border border-[oklch(0.92_0.01_80)] p-6 space-y-5"
        />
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
