/** «Ver factura»: el mismo PDF que se descarga y se envía, en pantalla. */
import { Download, ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const linkClass = "inline-flex items-center gap-2 px-4 py-2.5 border border-[oklch(0.52_0.08_148)] text-[oklch(0.38_0.07_148)] text-xs tracking-widest uppercase font-body hover:bg-[oklch(0.52_0.08_148)]/5 transition-colors no-underline";

export default function InvoicePreviewModal({ id, invoiceNumber, onClose }: { id: number; invoiceNumber: string; onClose: () => void }) {
  const url = `/api/invoices/${id}/pdf`;
  // Muchos móviles Android no saben mostrar un PDF dentro de la página
  const canShow = navigator.pdfViewerEnabled !== false;

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="flex flex-col gap-3 p-4 sm:max-w-4xl max-h-[92vh]" style={{ borderRadius: 0 }}>
        <DialogTitle className="font-heading text-lg text-[oklch(0.35_0.05_148)] pr-8">Factura {invoiceNumber}</DialogTitle>
        <DialogDescription className="sr-only">Vista previa del PDF de la factura</DialogDescription>
        {canShow ? (
          <iframe src={`${url}?ver=1#view=FitH`} title={`PDF de la factura ${invoiceNumber}`} className="w-full h-[72vh] border border-[oklch(0.92_0.01_80)] bg-white" />
        ) : (
          <p className="text-sm font-body text-[oklch(0.38_0.02_55)] py-4">Este dispositivo no puede mostrar el PDF aquí. Ábrelo o descárgalo con los botones.</p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <a href={`${url}?ver=1`} target="_blank" rel="noopener noreferrer" className={linkClass} style={{ letterSpacing: "0.08em" }}>
            <ExternalLink size={13} /> Abrir en pestaña
          </a>
          <a href={url} download={`factura-${invoiceNumber}.pdf`} className={linkClass} style={{ letterSpacing: "0.08em" }}>
            <Download size={13} /> Descargar
          </a>
        </div>
      </DialogContent>
    </Dialog>
  );
}
