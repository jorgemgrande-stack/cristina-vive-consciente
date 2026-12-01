import { useId } from "react";
import { ArrowRight, Leaf } from "lucide-react";
import { Link } from "wouter";
import { formatEuros } from "@shared/booking";
import { ebookImages, ebookPath, ebookPriceLabel } from "@shared/ebookPage";
import { SERVICE_CAROUSELS } from "@shared/serviciosPage";
import type { BlockDataMap } from "@shared/siteEditor";
import { trpc } from "@/lib/trpc";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";

type Source = keyof typeof SERVICE_CAROUSELS;
type Card = { href: string; title: string; image: string | null; description?: string | null; price?: string | null };

const photoSources = new Set<Source>(["carrusel_consultas", "carrusel_masajes"]);

function useServiceCards(source: Source) {
  const isService = photoSources.has(source);
  const type = source === "carrusel_masajes" ? "masaje" : "consulta";
  const baseUrl = SERVICE_CAROUSELS[source].url;
  const services = trpc.services.list.useQuery({ type }, { enabled: isService });
  const water = trpc.water.listProducts.useQuery(undefined, { enabled: source === "carrusel_agua" });
  const oils = trpc.oils.listProducts.useQuery({}, { enabled: source === "carrusel_aceites" });
  const ebooks = trpc.ebooksAdmin.list.useQuery(undefined, { enabled: source === "carrusel_ebooks" });

  if (isService) return {
    query: services,
    cards: (services.data ?? []).map((s): Card => ({
      href: `${baseUrl}/${s.slug}`, title: s.name, image: s.imageUrl,
      description: s.shortDescription, price: s.price ? formatEuros(s.price) : null,
    })),
  };
  if (source === "carrusel_agua") return {
    query: water,
    cards: (water.data ?? []).map((p): Card => ({
      href: `${baseUrl}/${p.slug}`, title: p.title, image: p.mainImage,
      description: p.shortDescription, price: p.priceVisible || p.priceOrientative,
    })),
  };
  if (source === "carrusel_ebooks") return {
    query: ebooks,
    cards: (ebooks.data ?? []).map((ebook): Card => ({
      href: ebookPath(ebook.slug), title: ebook.title, image: ebookImages(ebook)[0] ?? null,
      description: ebook.subtitle, price: ebookPriceLabel(ebook.price),
    })),
  };
  return {
    query: oils,
    cards: (oils.data ?? []).map((p): Card => ({
      href: `${baseUrl}/${p.slug}`, title: p.name, image: p.imagen,
    })),
  };
}

export default function ServiceCarousel({ data, source }: { data: BlockDataMap["connected"]; source: Source }) {
  const headingId = useId();
  const defaults = SERVICE_CAROUSELS[source];
  const { query, cards } = useServiceCards(source);
  const title = data.title || defaults.title;

  return (
    <section className="container py-8 md:py-12" aria-labelledby={headingId}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h2 id={headingId} className="font-display mb-2">{title}</h2>
          <p className="font-body leading-relaxed text-[oklch(0.45_0.02_55)]">{data.intro || defaults.intro}</p>
        </div>
        <Link href={data.secondaryUrl || defaults.url} className="btn-outline text-xs no-underline">
          {data.buttonLabel || defaults.buttonLabel}<ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
      {query.isLoading && <p role="status" className="py-4 font-body text-sm">Cargando catálogo…</p>}
      {query.isError && <p className="py-4 font-body text-sm">El catálogo no se ha podido cargar. Puedes abrir el listado completo.</p>}
      {query.isSuccess && cards.length === 0 && <p className="py-4 font-body text-sm">Todavía no hay opciones publicadas en esta categoría.</p>}
      {cards.length > 0 && (
        <Carousel opts={{ align: "start" }} aria-label={title} aria-roledescription="carrusel">
          <CarouselContent>
            {cards.map(({ href, title, image, price, description }) => (
              <CarouselItem key={href} className="sm:basis-1/2 lg:basis-1/3" aria-roledescription="tarjeta">
                <Link href={href} className="card-natural flex h-full flex-col overflow-hidden bg-white text-inherit no-underline group focus-visible:outline-2 focus-visible:-outline-offset-2">
                  <div data-service-card-media className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[oklch(0.965_0.009_85)]">
                    {image ? (
                      <img src={image} alt="" loading="lazy" className={`absolute inset-0 h-full w-full ${photoSources.has(source) ? "object-cover" : "object-contain p-4"}`} />
                    ) : (
                      <div className="absolute inset-0 grid place-items-center text-[oklch(0.52_0.08_148)]"><Leaf size={32} aria-hidden="true" /></div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-5">
                    <h3 className="font-display text-xl">{title}</h3>
                    {description && <p className="line-clamp-3 font-body text-sm text-[oklch(0.45_0.02_55)]">{description}</p>}
                    {price && <p className="font-body text-sm font-medium">{price}</p>}
                    <span className="mt-auto inline-flex items-center gap-2 pt-2 font-body text-sm text-[oklch(0.38_0.07_148)] group-hover:underline">
                      Ver ficha <ArrowRight size={14} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </CarouselItem>
            ))}
          </CarouselContent>
          {cards.length > 1 && (
            <div className="mt-4 flex justify-end gap-2" data-preview-allow>
              <CarouselPrevious className="static size-11 translate-y-0" aria-label={`${title}: anterior`} />
              <CarouselNext className="static size-11 translate-y-0" aria-label={`${title}: siguiente`} />
            </div>
          )}
        </Carousel>
      )}
    </section>
  );
}
