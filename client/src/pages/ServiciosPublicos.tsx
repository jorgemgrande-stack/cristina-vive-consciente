import { CmsPage } from "@/components/site/CmsRoute";
import { serviciosContent } from "@shared/serviciosPage";

const content = serviciosContent();

export default function ServiciosPublicos() {
  return <CmsPage path="/servicios" title="Servicios" content={content} preview={false} />;
}
