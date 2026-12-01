/**
 * App — Cristina Vive Consciente
 * Design: "Luz Botánica" — Art Nouveau depurado + Minimalismo escandinavo
 * Router principal con todas las páginas
 */

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Redirect, Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import ScrollToTop from "./components/ScrollToTop";
import { ThemeProvider } from "./contexts/ThemeContext";
import CmsRoute from "./components/site/CmsRoute";

// Public Pages
import Home from "./pages/Home";
import ServiciosPublicos from "./pages/ServiciosPublicos";
import Consultas from "./pages/Consultas";
import Masajes from "./pages/Masajes";
import SistemasAgua from "./pages/SistemasAgua";
import AceitesEsenciales from "./pages/AceitesEsenciales";
import GuiasDigitales from "./pages/GuiasDigitales";
import EbookDetalle from "./pages/EbookDetalle";
import Promocion from "./pages/Promocion";
import Recomendados from "./pages/Recomendados";
import Contacto from "./pages/Contacto";
import PoliticaCookies from "./pages/PoliticaCookies";
import Privacidad from "./pages/Privacidad";
import Blog from "./pages/Blog";
import BlogPost from "./pages/BlogPost";
import BlogArticulos from "./pages/crm/BlogArticulos";
import BlogArticuloForm from "./pages/crm/BlogArticuloForm";
import BlogCategorias from "./pages/crm/BlogCategorias";
import BlogComentarios from "./pages/crm/BlogComentarios";
import EbookGracias from "./pages/EbookGracias";
import EbookDescarga from "./pages/EbookDescarga";
import Pedido from "./pages/Pedido";
import CRMPedidos from "./pages/crm/Pedidos";
import CRMCatalogoServicios from "./pages/crm/CatalogoServicios";

// Water System Pages
import SistemaAguaDetalle from "./pages/SistemaAguaDetalle";

// Oils Pages
import AceiteDetalle from "./pages/AceiteDetalle";
import MasajeDetalle from "./pages/MasajeDetalle";
import ConsultaDetalle from "./pages/ConsultaDetalle";

// Oils CRM Pages
import AceiteCategorias from "./pages/crm/AceiteCategorias";
import AceiteProductos from "./pages/crm/AceiteProductos";
import AceiteConsultas from "./pages/crm/AceiteConsultas";

// Contexts

import AdminLogin from "./pages/AdminLogin";

// CRM Pages
import CRMDashboard from "./pages/crm/Dashboard";
import CRMClientes from "./pages/crm/Clientes";
import ClienteDetalle from "./pages/crm/ClienteDetalle";
import ClienteForm from "./pages/crm/ClienteForm";
import CRMCitas from "./pages/crm/Citas";
import CitaForm from "./pages/crm/CitaForm";
import Calendario from "./pages/crm/Calendario";
import SeleccionarSlot from "./pages/SeleccionarSlot";
import AccionCita from "./pages/AccionCita";
import CRMFacturas from "./pages/crm/Facturas";
import FacturaForm from "./pages/crm/FacturaForm";
import FacturaDetalle from "./pages/crm/FacturaDetalle";
import Afiliados from "./pages/crm/Afiliados";
import AfiliadoForm from "./pages/crm/AfiliadoForm";
import Categorias from "./pages/crm/Categorias";
import Automatizaciones from "./pages/crm/Automatizaciones";
import Servicios from "./pages/crm/Servicios";
import ServicioForm from "./pages/crm/ServicioForm";
import CRMEbooks from "./pages/crm/Ebooks";
import EbookForm from "./pages/crm/EbookForm";
import CRMPromociones from "./pages/crm/Promociones";
import PromoForm from "./pages/crm/PromoForm";
import AguaCategorias from "./pages/crm/AguaCategorias";
import AguaProductos from "./pages/crm/AguaProductos";
import AguaSolicitudes from "./pages/crm/AguaSolicitudes";
import Galeria from "./pages/crm/Galeria";
import HeroImagenes from "./pages/crm/HeroImagenes";
import WebPaginas from "./pages/crm/web/WebPaginas";
import WebEditor from "./pages/crm/web/WebEditor";
import WebAjustes from "./pages/crm/web/WebAjustes";
import WebTextos from "./pages/crm/web/WebTextos";
import WebRedirecciones from "./pages/crm/web/WebRedirecciones";

function Router() {
  return (
    <>
    <ScrollToTop />
    <Switch>
      {/* ── Public ── */}
      <Route path="/">{() => <CmsRoute legacy={Home} />}</Route>
      <Route path="/servicios">{() => <CmsRoute legacy={ServiciosPublicos} />}</Route>
      <Route path="/consultas">{() => <CmsRoute legacy={Consultas} />}</Route>
      <Route path="/consultas/:slug">{() => <CmsRoute legacy={ConsultaDetalle} />}</Route>
      <Route path="/masajes">{() => <CmsRoute legacy={Masajes} />}</Route>
      <Route path="/masajes/:slug">{() => <CmsRoute legacy={MasajeDetalle} />}</Route>
      <Route path="/sistemas-agua">{() => <CmsRoute legacy={SistemasAgua} />}</Route>
      <Route path="/sistemas-agua/:slug">{() => <CmsRoute legacy={SistemaAguaDetalle} />}</Route>
      <Route path="/aceites-esenciales">{() => <CmsRoute legacy={AceitesEsenciales} />}</Route>
      <Route path="/aceites-esenciales/:slug">{() => <CmsRoute legacy={AceiteDetalle} />}</Route>
      {/* «Mi consulta» ya no existe: los enlaces antiguos llevan a las modalidades de pedido */}
      <Route path="/mi-consulta">{() => <Redirect to="/aceites-esenciales#pedidos" replace />}</Route>
      <Route path="/guias-digitales">{() => <CmsRoute legacy={GuiasDigitales} />}</Route>
      <Route path="/guias-digitales/:slug" component={EbookDetalle} />
      <Route path="/promocion/:slug" component={Promocion} />
      <Route path="/recomendados">{() => <CmsRoute legacy={Recomendados} />}</Route>
      <Route path="/contacto">{() => <CmsRoute legacy={Contacto} />}</Route>
      <Route path="/blog">{() => <CmsRoute legacy={Blog} />}</Route>
      <Route path="/blog/:slug">{() => <CmsRoute legacy={BlogPost} />}</Route>

      {/* ── Ebooks ── */}
      <Route path="/ebooks/gracias" component={EbookGracias} />
      <Route path="/ebooks/descarga" component={EbookDescarga} />
      <Route path="/pedido/:reference" component={Pedido} />

      {/* ── Admin Login ── */}
      <Route path="/admin/login" component={AdminLogin} />

      {/* ── CRM (admin protected) ── */}
      <Route path="/crm" component={CRMDashboard} />
      <Route path="/crm/dashboard" component={CRMDashboard} />

      {/* Clients */}
      <Route path="/crm/clientes" component={CRMClientes} />
      <Route path="/crm/clientes/nuevo" component={ClienteForm} />
      <Route path="/crm/clientes/:id/editar" component={ClienteForm} />
      <Route path="/crm/clientes/:id" component={ClienteDetalle} />

      {/* Appointments */}
      <Route path="/crm/citas" component={CRMCitas} />
      <Route path="/crm/citas/nueva" component={CitaForm} />
      <Route path="/crm/calendario" component={Calendario} />

      <Route path="/politica-de-cookies">{() => <CmsRoute legacy={PoliticaCookies} />}</Route>
      <Route path="/privacidad">{() => <CmsRoute legacy={Privacidad} />}</Route>

      {/* Public — Selección de slot de reprogramación */}
      <Route path="/cita/seleccionar/:token" component={SeleccionarSlot} />
      <Route path="/a/:token" component={AccionCita} />

      {/* Invoices */}
      <Route path="/crm/facturas" component={CRMFacturas} />
      <Route path="/crm/facturas/nueva" component={FacturaForm} />
      <Route path="/crm/facturas/:id" component={FacturaDetalle} />

      {/* Affiliate Products */}
      <Route path="/crm/afiliados" component={Afiliados} />
      <Route path="/crm/afiliados/nuevo" component={AfiliadoForm} />
      <Route path="/crm/afiliados/:id/editar" component={AfiliadoForm} />

      {/* Affiliate Categories */}
      <Route path="/crm/categorias" component={Categorias} />

      {/* Services */}
      <Route path="/crm/servicios" component={Servicios} />
      <Route path="/crm/servicios/nuevo" component={ServicioForm} />
      <Route path="/crm/servicios/:id/editar" component={ServicioForm} />

      {/* Pedidos (Bizum) CRM */}
      <Route path="/crm/pedidos" component={CRMPedidos} />
      <Route path="/crm/catalogo-servicios" component={CRMCatalogoServicios} />

      {/* Ebooks CRM */}
      <Route path="/crm/ebooks" component={CRMEbooks} />
      <Route path="/crm/ebooks/promociones" component={CRMPromociones} />
      <Route path="/crm/ebooks/promociones/nueva" component={PromoForm} />
      <Route path="/crm/ebooks/promociones/:id/editar" component={PromoForm} />
      <Route path="/crm/ebooks/nuevo" component={EbookForm} />
      <Route path="/crm/ebooks/:id/editar" component={EbookForm} />

      {/* Water Systems CRM */}
      <Route path="/crm/agua/categorias" component={AguaCategorias} />
      <Route path="/crm/agua/productos" component={AguaProductos} />
      <Route path="/crm/agua/solicitudes" component={AguaSolicitudes} />

      {/* Oils CRM */}
      <Route path="/crm/aceites/categorias" component={AceiteCategorias} />
      <Route path="/crm/aceites/productos" component={AceiteProductos} />
      <Route path="/crm/aceites/consultas" component={AceiteConsultas} />

      {/* Blog CRM */}
      <Route path="/crm/blog/articulos" component={BlogArticulos} />
      <Route path="/crm/blog/articulos/nuevo" component={BlogArticuloForm} />
      <Route path="/crm/blog/articulos/:id/editar" component={BlogArticuloForm} />
      <Route path="/crm/blog/categorias" component={BlogCategorias} />
      <Route path="/crm/blog/comentarios" component={BlogComentarios} />

      {/* Gallery */}
      <Route path="/crm/galeria" component={Galeria} />
      <Route path="/crm/hero" component={HeroImagenes} />

      {/* Automations */}
      <Route path="/crm/automatizaciones" component={Automatizaciones} />

      {/* Editar web */}
      <Route path="/crm/web" component={WebPaginas} />
      <Route path="/crm/web/editar" component={WebEditor} />
      <Route path="/crm/web/ajustes" component={WebAjustes} />
      <Route path="/crm/web/textos" component={WebTextos} />
      <Route path="/crm/web/redirecciones" component={WebRedirecciones} />

      {/* Fallback */}
      <Route path="/404" component={NotFound} />
      {/* Páginas nuevas creadas en Editar web (/mi-pagina) */}
      <Route path="/:slug">{() => <CmsRoute legacy={NotFound} />}</Route>
      <Route component={NotFound} />
    </Switch>
    </>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                fontFamily: "'DM Sans', sans-serif",
                fontWeight: 300,
                borderRadius: 0,
                border: "1px solid oklch(0.88 0.015 75)",
              },
            }}
          />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
