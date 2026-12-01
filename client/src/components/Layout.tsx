/**
 * Layout — Cristina Vive Consciente
 * Wrapper global con Header + Footer para todas las páginas
 */

import { ReactNode } from "react";
import Header from "./Header";
import Footer from "./Footer";
import WhatsAppButton, { type WhatsAppContext } from "./WhatsAppButton";
import CookieBanner from "./CookieBanner";
import { useEmbed } from "./site/embed";

interface LayoutProps {
  children: ReactNode;
  stickyHeader?: boolean;
  /** Servicio de la página: el globo de WhatsApp lo nombra en el mensaje y en la medición. */
  whatsappContext?: WhatsAppContext;
}

export default function Layout({ children, stickyHeader, whatsappContext }: LayoutProps) {
  // Incrustada en una página del editor: la página ya pone cabecera, pie y globo de WhatsApp
  if (useEmbed().embedded) return <>{children}</>;
  return (
    <div className="min-h-screen flex flex-col bg-[oklch(0.985_0.006_85)]">
      <Header sticky={stickyHeader} />
      <main className="flex-1">
        {children}
      </main>
      <Footer />
      <WhatsAppButton context={whatsappContext} />
      <CookieBanner />
    </div>
  );
}
