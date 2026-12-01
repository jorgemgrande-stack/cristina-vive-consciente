/**
 * CRM Facturas — Listado de facturas
 */

import { useState } from "react";
import { Link } from "wouter";
import { Plus, FileText, ChevronDown, ArrowRight, Download, Send, Trash2, AlertTriangle, Banknote, Pencil, Eye } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import CRMLayout from "@/components/CRMLayout";
import RegisterPaymentModal, { type PayableInvoice } from "@/components/RegisterPaymentModal";
import EditInvoiceModal from "@/components/EditInvoiceModal";
import InvoicePreviewModal from "@/components/InvoicePreviewModal";
import { formatPaymentDate, paymentMethodLabel } from "@shared/invoicePayment";

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  draft: { label: "Borrador", color: "bg-gray-100 text-gray-600" },
  sent: { label: "Enviada", color: "bg-blue-100 text-blue-700" },
  paid: { label: "Pagada", color: "bg-green-100 text-green-700" },
  cancelled: { label: "Cancelada", color: "bg-red-100 text-red-700" },
};

export default function CRMFacturas() {
  const [status, setStatus] = useState("all");

  const { data: invoices, isLoading, refetch } = trpc.crm.invoices.list.useQuery({
    status: status !== "all" ? status : undefined,
  });

  const updateStatus = trpc.crm.invoices.update.useMutation({
    onSuccess: () => refetch(),
    onError: (err) => { toast.error(err.message); refetch(); },
  });

  const [paying, setPaying] = useState<PayableInvoice | null>(null);
  const [editing, setEditing] = useState<{ id: number; invoiceNumber: string } | null>(null);
  const [viewing, setViewing] = useState<{ id: number; invoiceNumber: string } | null>(null);
  type Row = NonNullable<typeof invoices>[number];
  const openPayment = ({ invoice: inv, client }: Row) =>
    setPaying({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      clientName: client ? `${client.firstName} ${client.lastName}` : "—",
      total: inv.total,
      notedPaidAt: inv.paidAt,
    });

  /** «Pagada» no se aplica desde el desplegable: se abre el modal y el estado solo cambia al confirmar */
  function handleStatusChange(row: Row, next: string) {
    const { invoice: inv } = row;
    if (next === "paid") {
      if (inv.status === "sent") openPayment(row);
      else if (inv.status === "draft") toast.info("Primero emite la factura (estado «Enviada») y después registra el cobro.");
      else toast.info("Una factura cancelada no admite cobros.");
      return;
    }
    updateStatus.mutate({ id: inv.id, status: next as "draft" | "sent" | "cancelled" });
  }

  const [sendingId, setSendingId] = useState<number | null>(null);
  const sendByEmail = trpc.crm.invoices.sendByEmail.useMutation({
    onSuccess: (data, variables) => {
      setSendingId(null);
      toast.success(`Factura enviada a ${data.sentTo}`);
      refetch();
    },
    onError: (err) => {
      setSendingId(null);
      toast.error(err.message ?? "Error al enviar la factura");
    },
  });

  function handleSendEmail(invoiceId: number) {
    setSendingId(invoiceId);
    sendByEmail.mutate({ id: invoiceId });
  }

  const [confirmDelete, setConfirmDelete] = useState<{ id: number; invoiceNumber: string; status: string } | null>(null);
  const deleteInvoice = trpc.crm.invoices.delete.useMutation({
    onSuccess: () => {
      toast.success("Factura eliminada");
      setConfirmDelete(null);
      refetch();
    },
    onError: (err) => toast.error(err.message ?? "Error al eliminar la factura"),
  });

  return (
    <CRMLayout title="Facturas">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="appearance-none pl-3 pr-8 py-2.5 text-sm bg-white border border-[oklch(0.92_0.01_80)] text-[oklch(0.38_0.02_55)] focus:outline-none focus:border-[oklch(0.52_0.08_148)] transition-colors font-body cursor-pointer"
            style={{ borderRadius: 0 }}
          >
            <option value="all">Todas</option>
            <option value="draft">Borradores</option>
            <option value="sent">Enviadas</option>
            <option value="paid">Pagadas</option>
            <option value="cancelled">Canceladas</option>
          </select>
          <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[oklch(0.52_0.02_60)] pointer-events-none" />
        </div>
        <div className="ml-auto">
          <Link
            href="/crm/facturas/nueva"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[oklch(0.52_0.08_148)] text-white text-xs tracking-widest uppercase font-body hover:bg-[oklch(0.38_0.07_148)] transition-colors no-underline"
            style={{ borderRadius: 0, letterSpacing: "0.08em" }}
          >
            <Plus size={14} />
            Nueva factura
          </Link>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-[oklch(0.92_0.01_80)]">
        <div className="hidden md:grid grid-cols-[1fr_2fr_1.5fr_1fr_1fr_auto] gap-4 px-5 py-3 border-b border-[oklch(0.92_0.01_80)] bg-[oklch(0.97_0.006_85)]">
          {["Nº Factura", "Cliente", "Concepto", "Total", "Estado", ""].map((h) => (
            <p key={h} className="text-[0.65rem] text-[oklch(0.52_0.02_60)] font-body uppercase tracking-widest" style={{ fontWeight: 500 }}>
              {h}
            </p>
          ))}
        </div>

        {isLoading ? (
          <div className="p-10 text-center">
            <div className="w-6 h-6 border-2 border-[oklch(0.52_0.08_148)] border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        ) : !invoices || invoices.length === 0 ? (
          <div className="p-12 text-center">
            <FileText size={32} className="mx-auto text-[oklch(0.88_0.015_75)] mb-3" />
            <p className="text-sm text-[oklch(0.52_0.02_60)] font-body" style={{ fontWeight: 300 }}>
              No hay facturas registradas
            </p>
            <Link
              href="/crm/facturas/nueva"
              className="inline-flex items-center gap-1.5 mt-4 text-[oklch(0.52_0.08_148)] text-xs font-body hover:underline no-underline"
            >
              <Plus size={13} /> Crear primera factura
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[oklch(0.96_0.006_80)]">
            {invoices.map((row) => {
              const { invoice: inv, client } = row;
              const sc = STATUS_CONFIG[inv.status] ?? STATUS_CONFIG.draft;
              return (
                <div
                  key={inv.id}
                  className="grid grid-cols-1 md:grid-cols-[1fr_2fr_1.5fr_1fr_1fr_auto] gap-2 md:gap-4 px-5 py-4 hover:bg-[oklch(0.98_0.004_80)] transition-colors items-center"
                >
                  {/* Invoice number */}
                  <Link
                    href={`/crm/facturas/${inv.id}`}
                    className="text-sm text-[oklch(0.18_0.018_55)] font-body font-mono hover:text-[oklch(0.52_0.08_148)] transition-colors no-underline"
                    style={{ fontWeight: 500 }}
                  >
                    {inv.invoiceNumber}
                  </Link>

                  {/* Client */}
                  <div>
                    {client ? (
                      <Link
                        href={`/crm/clientes/${client.id}`}
                        className="text-sm text-[oklch(0.18_0.018_55)] font-body hover:text-[oklch(0.52_0.08_148)] transition-colors no-underline"
                        style={{ fontWeight: 500 }}
                      >
                        {client.firstName} {client.lastName}
                      </Link>
                    ) : (
                      <p className="text-sm text-[oklch(0.52_0.02_60)] font-body">—</p>
                    )}
                    <p className="text-xs text-[oklch(0.52_0.02_60)] font-body" style={{ fontWeight: 300 }}>
                      {new Date(inv.issuedAt).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>

                  {/* Concept */}
                  <p className="text-xs text-[oklch(0.38_0.02_55)] font-body truncate" style={{ fontWeight: 300 }}>
                    {inv.concept}
                  </p>

                  {/* Total */}
                  <p className="text-sm text-[oklch(0.18_0.018_55)] font-body" style={{ fontWeight: 500 }}>
                    {inv.total}€
                  </p>

                  {/* Status */}
                  <div className="flex flex-col items-start justify-center gap-1">
                    <div className="relative hidden md:block">
                      <select
                        value={inv.status}
                        onChange={(e) => handleStatusChange(row, e.target.value)}
                        aria-label={`Estado de la factura ${inv.invoiceNumber}`}
                        disabled={inv.status === "paid"}
                        title={inv.status === "paid" ? "Una factura pagada no cambia de estado" : undefined}
                        className={`appearance-none text-[0.6rem] px-2 py-0.5 font-body uppercase tracking-wider cursor-pointer disabled:cursor-default disabled:opacity-100 border-0 focus:outline-none ${sc.color}`}
                        style={{ borderRadius: 0 }}
                      >
                        {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                          <option key={k} value={k}>{v.label}</option>
                        ))}
                      </select>
                    </div>
                    {inv.status === "paid" && (
                      <p className="text-[0.65rem] leading-snug text-[oklch(0.52_0.02_60)] font-body" data-testid="payment-summary">
                        <span className="md:hidden">Pagada · </span>
                        {formatPaymentDate(inv.paidAt) ?? "Sin fecha"} · {paymentMethodLabel(inv.paymentMethod) ?? "Sin forma de pago"}
                      </p>
                    )}
                    {inv.status === "sent" && (
                      <button
                        type="button"
                        onClick={() => openPayment(row)}
                        className="inline-flex items-center gap-1 min-h-8 text-[0.65rem] uppercase tracking-wider font-body text-[oklch(0.38_0.07_148)] hover:underline"
                      >
                        <Banknote size={12} /> Registrar cobro
                      </button>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5">
                    {/* Ver */}
                    <button
                      type="button"
                      onClick={() => setViewing({ id: inv.id, invoiceNumber: inv.invoiceNumber })}
                      className="w-7 h-7 flex items-center justify-center bg-[oklch(0.97_0.006_85)] text-[oklch(0.38_0.02_55)] hover:bg-[oklch(0.52_0.08_148)]/10 hover:text-[oklch(0.52_0.08_148)] transition-colors"
                      title="Ver factura"
                      aria-label={`Ver la factura ${inv.invoiceNumber}`}
                    >
                      <Eye size={13} />
                    </button>
                    {/* Editar */}
                    <button
                      type="button"
                      onClick={() => setEditing({ id: inv.id, invoiceNumber: inv.invoiceNumber })}
                      className="w-7 h-7 flex items-center justify-center bg-[oklch(0.97_0.006_85)] text-[oklch(0.38_0.02_55)] hover:bg-[oklch(0.52_0.08_148)]/10 hover:text-[oklch(0.52_0.08_148)] transition-colors"
                      title="Editar factura"
                      aria-label={`Editar la factura ${inv.invoiceNumber}`}
                    >
                      <Pencil size={13} />
                    </button>
                    {/* Descargar PDF */}
                    <a
                      href={`/api/invoices/${inv.id}/pdf`}
                      download={`factura-${inv.invoiceNumber}.pdf`}
                      className="w-7 h-7 flex items-center justify-center bg-[oklch(0.97_0.006_85)] text-[oklch(0.38_0.02_55)] hover:bg-[oklch(0.52_0.08_148)]/10 hover:text-[oklch(0.52_0.08_148)] transition-colors"
                      title="Descargar PDF"
                    >
                      <Download size={13} />
                    </a>
                    {/* Enviar por email */}
                    {client?.email && (
                      <button
                        onClick={() => handleSendEmail(inv.id)}
                        disabled={sendingId === inv.id}
                        className="w-7 h-7 flex items-center justify-center bg-[oklch(0.97_0.006_85)] text-[oklch(0.38_0.02_55)] hover:bg-[oklch(0.52_0.08_148)]/10 hover:text-[oklch(0.52_0.08_148)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        title={`Enviar por email a ${client.email}`}
                      >
                        {sendingId === inv.id ? (
                          <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Send size={13} />
                        )}
                      </button>
                    )}
                    {client && (
                      <Link
                        href={`/crm/clientes/${client.id}`}
                        className="w-7 h-7 flex items-center justify-center bg-[oklch(0.52_0.08_148)]/10 text-[oklch(0.52_0.08_148)] hover:bg-[oklch(0.52_0.08_148)]/20 transition-colors no-underline"
                        title="Ver cliente"
                      >
                        <ArrowRight size={13} />
                      </Link>
                    )}
                    {/* Eliminar */}
                    <button
                      onClick={() => setConfirmDelete({ id: inv.id, invoiceNumber: inv.invoiceNumber, status: inv.status })}
                      className="w-7 h-7 flex items-center justify-center bg-[oklch(0.97_0.006_85)] text-[oklch(0.38_0.02_55)] hover:bg-red-50 hover:text-red-500 transition-colors"
                      title="Eliminar factura"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {invoices && invoices.length > 0 && (
          <div className="px-5 py-3 border-t border-[oklch(0.92_0.01_80)] bg-[oklch(0.97_0.006_85)]">
            <p className="text-[0.65rem] text-[oklch(0.52_0.02_60)] font-body">
              {invoices.length} factura{invoices.length !== 1 ? "s" : ""}
            </p>
          </div>
        )}
      </div>

      {viewing && <InvoicePreviewModal {...viewing} onClose={() => setViewing(null)} />}

      {editing && (
        <EditInvoiceModal
          id={editing.id}
          invoiceNumber={editing.invoiceNumber}
          onClose={() => setEditing(null)}
          onSaved={refetch}
          onRequestPayment={({ invoice: inv, client }) => {
            setEditing(null);
            setPaying({
              id: inv.id,
              invoiceNumber: inv.invoiceNumber,
              clientName: client ? `${client.firstName} ${client.lastName}` : "—",
              total: inv.total,
              notedPaidAt: inv.paidAt,
            });
          }}
        />
      )}

      {paying && <RegisterPaymentModal invoice={paying} onClose={() => setPaying(null)} onRegistered={refetch} />}

      {/* Delete confirm modal */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-[oklch(0.92_0.01_80)] p-6 max-w-sm w-full space-y-4 shadow-lg" style={{ borderRadius: 0 }}>
            <h2 className="font-heading text-[oklch(0.35_0.05_148)] text-lg">Eliminar factura</h2>

            {confirmDelete.status !== "draft" ? (
              <div className="flex items-start gap-3 p-3 bg-amber-50 border border-amber-200">
                <AlertTriangle size={16} className="text-amber-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm font-body text-amber-800 leading-snug">
                  Esta factura ya fue emitida ({STATUS_CONFIG[confirmDelete.status]?.label ?? confirmDelete.status}). Eliminarla dejará un hueco en la numeración correlativa ({confirmDelete.invoiceNumber}), lo cual puede incumplir la normativa fiscal española de facturación. Si es un error, considera marcarla como "Cancelada" en vez de borrarla.
                </p>
              </div>
            ) : (
              <p className="text-sm font-body text-[oklch(0.38_0.02_55)]">
                ¿Eliminar permanentemente la factura {confirmDelete.invoiceNumber}? Esta acción no se puede deshacer.
              </p>
            )}

            <div className="flex gap-3 justify-end pt-1">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 border border-[oklch(0.92_0.01_80)] text-sm font-body text-[oklch(0.38_0.02_55)] hover:bg-[oklch(0.97_0.006_85)] transition-colors"
                style={{ borderRadius: 0 }}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleteInvoice.isPending}
                onClick={() => deleteInvoice.mutate({ id: confirmDelete.id })}
                className="px-4 py-2 bg-red-500 text-white text-sm font-body hover:bg-red-600 disabled:opacity-50 transition-colors"
                style={{ borderRadius: 0 }}
              >
                {deleteInvoice.isPending ? "Eliminando..." : "Eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </CRMLayout>
  );
}
