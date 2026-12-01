/** Facturas del cliente dentro de su ficha. */
import { useState } from "react";
import { Link } from "wouter";
import { Banknote, Download, Eye, FileText, Pencil, Plus } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { INVOICE_STATUS } from "@/components/InvoiceEditForm";
import EditInvoiceModal from "@/components/EditInvoiceModal";
import InvoicePreviewModal from "@/components/InvoicePreviewModal";
import RegisterPaymentModal, { type PayableInvoice } from "@/components/RegisterPaymentModal";
import { formatPaymentDate, paymentMethodLabel } from "@shared/invoicePayment";

const actionClass = "w-9 h-9 flex items-center justify-center bg-[oklch(0.97_0.006_85)] text-[oklch(0.38_0.02_55)] hover:bg-[oklch(0.52_0.08_148)]/10 hover:text-[oklch(0.52_0.08_148)] transition-colors";

export default function FacturasTab({ clientId }: { clientId: number }) {
  const { data: rows, isLoading, error, refetch } = trpc.crm.invoices.list.useQuery({ clientId });
  const [viewing, setViewing] = useState<{ id: number; invoiceNumber: string } | null>(null);
  const [editing, setEditing] = useState<{ id: number; invoiceNumber: string } | null>(null);
  const [paying, setPaying] = useState<PayableInvoice | null>(null);

  type Row = NonNullable<typeof rows>[number];
  const payable = ({ invoice: inv, client }: Pick<Row, "invoice" | "client">): PayableInvoice => ({
    id: inv.id,
    invoiceNumber: inv.invoiceNumber,
    clientName: client ? `${client.firstName} ${client.lastName}` : "—",
    total: inv.total,
    notedPaidAt: inv.paidAt,
  });

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Link
          href={`/crm/facturas/nueva?clientId=${clientId}`}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-[oklch(0.52_0.08_148)] text-white text-xs font-body hover:bg-[oklch(0.38_0.07_148)] transition-colors no-underline"
        >
          <Plus size={12} /> Nueva factura
        </Link>
      </div>

      {isLoading ? (
        <div className="bg-white border border-[oklch(0.92_0.01_80)] p-10 flex justify-center">
          <div className="w-6 h-6 border-2 border-[oklch(0.52_0.08_148)] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : error ? (
        <p role="alert" className="bg-white border border-red-200 p-4 text-sm font-body text-red-600">No se han podido cargar las facturas: {error.message}</p>
      ) : !rows?.length ? (
        <div className="bg-white border border-[oklch(0.92_0.01_80)] p-10 text-center">
          <FileText size={28} className="mx-auto text-[oklch(0.88_0.015_75)] mb-2" />
          <p className="text-sm text-[oklch(0.52_0.02_60)] font-body" style={{ fontWeight: 300 }}>Sin facturas</p>
        </div>
      ) : (
        rows.map((row) => {
          const { invoice: inv } = row;
          const sc = INVOICE_STATUS[inv.status] ?? INVOICE_STATUS.draft;
          const ref = { id: inv.id, invoiceNumber: inv.invoiceNumber };
          return (
            <div key={inv.id} className="bg-white border border-[oklch(0.92_0.01_80)] p-4" data-testid="client-invoice">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/crm/facturas/${inv.id}`} className="text-sm font-mono text-[oklch(0.18_0.018_55)] hover:text-[oklch(0.52_0.08_148)] no-underline" style={{ fontWeight: 500 }}>
                    {inv.invoiceNumber}
                  </Link>
                  <p className="text-xs text-[oklch(0.52_0.02_60)] font-body">
                    {new Date(inv.issuedAt).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                  <p className="text-sm text-[oklch(0.28_0.025_55)] font-body mt-1 break-words" style={{ fontWeight: 300 }}>{inv.concept}</p>
                </div>
                <div className="flex flex-col items-end gap-1 flex-shrink-0">
                  <p className="text-sm text-[oklch(0.18_0.018_55)] font-body" style={{ fontWeight: 600 }}>{inv.total}€</p>
                  <span className={`text-[0.6rem] px-2 py-0.5 font-body uppercase tracking-wider ${sc.color}`}>{sc.label}</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
                <div>
                  {inv.status === "paid" && (
                    <p className="text-xs text-[oklch(0.52_0.02_60)] font-body">
                      Cobrada: {formatPaymentDate(inv.paidAt) ?? "sin fecha"} · {paymentMethodLabel(inv.paymentMethod) ?? "sin forma de pago"}
                    </p>
                  )}
                  {inv.status === "sent" && (
                    <button type="button" onClick={() => setPaying(payable(row))} className="inline-flex items-center gap-1.5 min-h-9 text-xs uppercase tracking-wider font-body text-[oklch(0.38_0.07_148)] hover:underline">
                      <Banknote size={13} /> Registrar cobro
                    </button>
                  )}
                </div>
                <div className="flex gap-1.5 ml-auto">
                  <button type="button" onClick={() => setViewing(ref)} className={actionClass} title="Ver factura" aria-label={`Ver la factura ${inv.invoiceNumber}`}>
                    <Eye size={14} />
                  </button>
                  <button type="button" onClick={() => setEditing(ref)} className={actionClass} title="Editar factura" aria-label={`Editar la factura ${inv.invoiceNumber}`}>
                    <Pencil size={14} />
                  </button>
                  <a href={`/api/invoices/${inv.id}/pdf`} download={`factura-${inv.invoiceNumber}.pdf`} className={actionClass} title="Descargar PDF" aria-label={`Descargar la factura ${inv.invoiceNumber}`}>
                    <Download size={14} />
                  </a>
                </div>
              </div>
            </div>
          );
        })
      )}

      {viewing && <InvoicePreviewModal {...viewing} onClose={() => setViewing(null)} />}
      {editing && (
        <EditInvoiceModal
          {...editing}
          onClose={() => setEditing(null)}
          onSaved={refetch}
          onRequestPayment={(data) => { setEditing(null); setPaying(payable(data)); }}
        />
      )}
      {paying && <RegisterPaymentModal invoice={paying} onClose={() => setPaying(null)} onRegistered={refetch} />}
    </div>
  );
}
