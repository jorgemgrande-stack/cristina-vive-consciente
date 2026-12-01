/** «Editar factura» desde el listado, sin salir de él. */
import { useRef } from "react";
import { toast } from "sonner";
import { trpc, type RouterOutputs } from "@/lib/trpc";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import InvoiceEditForm from "@/components/InvoiceEditForm";

interface Props {
  id: number;
  invoiceNumber: string;
  onClose: () => void;
  onSaved: () => void | Promise<unknown>;
  onRequestPayment: (data: RouterOutputs["crm"]["invoices"]["get"]) => void;
}

/** Montar solo cuando haya factura elegida: cada apertura parte de los datos guardados. */
export default function EditInvoiceModal({ id, invoiceNumber, onClose, onSaved, onRequestPayment }: Props) {
  const utils = trpc.useUtils();
  // Sin recarga al volver a la pestaña: pisaría lo que se está escribiendo
  const { data, isFetchedAfterMount, error } = trpc.crm.invoices.get.useQuery({ id }, { refetchOnMount: "always", refetchOnWindowFocus: false, refetchOnReconnect: false });
  const dirty = useRef(false);

  const close = () => {
    if (!dirty.current || window.confirm("Hay cambios sin guardar. ¿Descartarlos?")) onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto" style={{ borderRadius: 0 }} onInteractOutside={(e) => e.preventDefault()}>
        <DialogTitle className="font-heading text-lg text-[oklch(0.35_0.05_148)]">Editar factura {invoiceNumber}</DialogTitle>
        <DialogDescription className="text-xs font-body text-[oklch(0.52_0.02_60)]">
          Guardar no envía ningún correo.
        </DialogDescription>
        {error ? (
          <p role="alert" className="text-sm font-body text-red-600">{error.message}</p>
        ) : !data || !isFetchedAfterMount ? (
          <div className="py-10 flex justify-center">
            <div className="w-6 h-6 border-2 border-[oklch(0.52_0.08_148)] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <InvoiceEditForm
            invoiceData={data}
            className="space-y-5"
            onDirtyChange={(d) => { dirty.current = d; }}
            onRequestPayment={() => {
              if (dirty.current) toast.info("Guarda o descarta los cambios de la factura antes de registrar el cobro.");
              else onRequestPayment(data);
            }}
            onSaved={async () => {
              await Promise.all([onSaved(), utils.crm.invoices.get.invalidate({ id })]);
              onClose();
            }}
            onCancel={close}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
