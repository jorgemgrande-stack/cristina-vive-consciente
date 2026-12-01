import { createBlock, DEFAULT_BLOCK_STYLE, type PageContent } from "./siteEditor";

export const SERVICE_CAROUSELS = {
  carrusel_consultas: {
    title: "Consultas",
    intro: "Consultas y asesorías personalizadas para acompañarte en tus hábitos y en el cuidado de tu bienestar.",
    url: "/consultas",
    buttonLabel: "Ver todas las consultas",
  },
  carrusel_masajes: {
    title: "Masajes",
    intro: "Descubre las sesiones de masaje de Cristina y elige la que más encaje contigo.",
    url: "/masajes",
    buttonLabel: "Ver todos los masajes",
  },
  carrusel_agua: {
    title: "Máquinas de agua",
    intro: "Explora los sistemas de agua para el hogar y las opciones de asesoramiento de Cristina.",
    url: "/sistemas-agua",
    buttonLabel: "Ver todos los sistemas de agua",
  },
  carrusel_aceites: {
    title: "Aceites esenciales",
    intro: "Conoce la selección de aceites, mezclas y accesorios de aromaterapia de Cristina.",
    url: "/aceites-esenciales",
    buttonLabel: "Ver el catálogo de aceites",
  },
} as const;

export function serviciosContent(): PageContent {
  const intro = createBlock("heading", {
    title: "Servicios de Cristina",
    subtitle: "Consultas, masajes, sistemas de agua y aceites esenciales en un mismo lugar.",
    level: "h1",
    align: "center",
  });
  intro.id = "servicios-intro";
  intro.style = { ...DEFAULT_BLOCK_STYLE, background: "soft" };

  const sources = Object.keys(SERVICE_CAROUSELS) as Array<keyof typeof SERVICE_CAROUSELS>;
  const carousels = sources.map((source) => {
    const { title, intro, buttonLabel, url } = SERVICE_CAROUSELS[source];
    const block = createBlock("connected", { source, title, intro, buttonLabel, secondaryUrl: url });
    block.id = source;
    return block;
  });

  return {
    v: 1,
    seo: {
      title: "Servicios | Cristina Vive Consciente",
      description: "Explora las consultas, los masajes, los sistemas de agua y los aceites esenciales de Cristina Vive Consciente.",
      ogImage: "",
      noindex: false,
    },
    blocks: [intro, ...carousels],
  };
}
