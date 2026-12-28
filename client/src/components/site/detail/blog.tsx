/**
 * Secciones de la ficha de blog para el editor. Provider carga el artículo (misma fuente que la página de siempre:
 * blog.getBySlug); Section pinta una sección por su clave (ver shared/ficha/blog.ts).
 * `bare` (solo lo usa la página original) pinta la sección sin su contenedor propio, para componerla dentro del <article>.
 */
import { createContext, useContext, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { ArrowLeft, MessageCircle, User, Send, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "../../../../../server/routers";
import { trpc } from "@/lib/trpc";
import { blogContentToHtml } from "@shared/blogContent";

type Post = NonNullable<inferRouterOutputs<AppRouter>["blog"]["getBySlug"]>;
const PostCtx = createContext<Post | null>(null);

export function BlogProvider({ children, slug }: { children: ReactNode; slug: string }) {
  const { data: post, isLoading, error } = trpc.blog.getBySlug.useQuery({ slug }, { enabled: !!slug });

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <p className="text-[oklch(0.55_0.04_75)] font-body text-sm">Cargando artículo...</p>
      </div>
    );
  }
  if (error || !post) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <p className="text-[oklch(0.55_0.04_75)] font-body text-sm">Artículo no encontrado.</p>
        <Link href="/blog" className="text-[oklch(0.52_0.08_148)] font-body text-sm underline no-underline hover:underline">
          Volver al blog
        </Link>
      </div>
    );
  }
  return <PostCtx.Provider value={post}>{children}</PostCtx.Provider>;
}

function Wrap({ bare, children }: { bare?: boolean; children: ReactNode }) {
  if (bare) return <>{children}</>;
  return <div className="max-w-3xl mx-auto px-4 sm:px-6 py-3">{children}</div>;
}

export function BlogSection({ name, bare }: { name: string; bare?: boolean }) {
  const post = useContext(PostCtx);
  if (!post) return null;
  const p = post as any;

  switch (name) {
    case "meta": {
      // Prioridad: writtenAt (fecha real de escritura) > publishedAt > createdAt
      const displayDate = p.writtenAt || post.publishedAt || post.createdAt;
      const dateStr = new Date(displayDate).toLocaleDateString("es-ES", { day: "2-digit", month: "long", year: "numeric" });
      const authorName = p.author as string | null | undefined;
      return (
        <Wrap bare={bare}>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-4 text-xs text-[oklch(0.55_0.04_75)] font-body">
            {post.categoryName && (
              <>
                <span className="text-[oklch(0.52_0.08_148)] uppercase tracking-widest">{post.categoryName}</span>
                <span aria-hidden>·</span>
              </>
            )}
            <span>{dateStr}</span>
            {authorName && (
              <>
                <span aria-hidden>·</span>
                <span>Por {authorName}</span>
              </>
            )}
            {post.readTimeMinutes ? (
              <>
                <span aria-hidden>·</span>
                <span>{post.readTimeMinutes} min de lectura</span>
              </>
            ) : null}
          </div>
        </Wrap>
      );
    }

    case "titulo":
      return (
        <Wrap bare={bare}>
          <h1 className="font-heading text-3xl sm:text-4xl text-[oklch(0.22_0.03_75)] leading-tight mb-8">{post.title}</h1>
        </Wrap>
      );

    // Única imagen del artículo: la portada (la misma del listado). La alternativa solo cubre la falta de portada.
    case "imagen-destacada": {
      const image = post.coverImage || (p.featuredImage as string | null);
      if (!image) return null;
      return (
        <Wrap bare={bare}>
          <img src={image} alt={post.title} className="block mx-auto w-auto h-auto max-w-full max-h-[75vh] mb-10" />
        </Wrap>
      );
    }

    case "contenido":
      return (
        <Wrap bare={bare}>
          {post.content ? (
            <div className="cvc-article" dangerouslySetInnerHTML={{ __html: blogContentToHtml(post.content) }} />
          ) : (
            <p className="text-[oklch(0.55_0.04_75)] font-body italic">Contenido próximamente...</p>
          )}
        </Wrap>
      );

    case "comentarios":
      return (
        <Wrap bare={bare}>
          <CommentsSection postId={post.id} />
        </Wrap>
      );

    case "volver":
      return (
        <Wrap bare={bare}>
          <div className="mt-16 pt-8 border-t border-[oklch(0.90_0.01_75)]">
            <Link
              href="/blog"
              className="inline-flex items-center gap-2 text-[oklch(0.52_0.08_148)] text-sm font-body no-underline hover:gap-3 transition-all"
            >
              <ArrowLeft size={14} />
              Volver a todos los artículos
            </Link>
          </div>
        </Wrap>
      );

    default:
      return null;
  }
}

// ── CommentsSection ────────────────────────────────────────────────────────────
function CommentsSection({ postId }: { postId: number }) {
  const [name, setName] = useState("");
  const [content, setContent] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const { data: comments = [] } = trpc.blogComments.listApproved.useQuery({ postId });

  const submitMutation = trpc.blogComments.submit.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      setName("");
      setContent("");
    },
    onError: (err) => {
      toast.error(err.message || "Error al enviar el comentario");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !content.trim()) {
      toast.error("Por favor, rellena tu nombre y comentario");
      return;
    }
    submitMutation.mutate({ postId, authorName: name.trim(), content: content.trim() });
  };

  return (
    <section className="mt-16 pt-10 border-t border-[oklch(0.90_0.01_75)]">
      <div className="flex items-center gap-3 mb-8">
        <MessageCircle size={20} className="text-[oklch(0.52_0.08_148)]" />
        <h3 className="font-heading text-xl text-[oklch(0.25_0.04_75)]">
          {comments.length > 0 ? `${comments.length} comentario${comments.length !== 1 ? "s" : ""}` : "Comentarios"}
        </h3>
      </div>

      {comments.length > 0 && (
        <div className="space-y-6 mb-12">
          {comments.map((c) => (
            <div key={c.id} className="flex gap-4">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-[oklch(0.93_0.03_148)] flex items-center justify-center">
                <User size={16} className="text-[oklch(0.52_0.08_148)]" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <span className="font-heading text-sm font-semibold text-[oklch(0.25_0.04_75)]">{c.authorName}</span>
                  <span className="text-xs text-[oklch(0.65_0.02_75)]">
                    {new Date(c.createdAt).toLocaleDateString("es-ES", { day: "2-digit", month: "long", year: "numeric" })}
                  </span>
                </div>
                <p className="font-body text-sm text-[oklch(0.40_0.03_75)] leading-relaxed">{c.content}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-[oklch(0.97_0.01_75)] rounded-2xl p-6 border border-[oklch(0.91_0.01_75)]">
        {submitted ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <CheckCircle size={32} className="text-[oklch(0.52_0.08_148)]" />
            <p className="font-heading text-base text-[oklch(0.25_0.04_75)]">¡Gracias por tu comentario!</p>
            <p className="font-body text-sm text-[oklch(0.55_0.04_75)]">Está pendiente de moderación y aparecerá pronto.</p>
            <button onClick={() => setSubmitted(false)} className="mt-2 text-xs text-[oklch(0.52_0.08_148)] underline font-body">
              Escribir otro comentario
            </button>
          </div>
        ) : (
          <>
            <h4 className="font-heading text-base text-[oklch(0.25_0.04_75)] mb-5">Deja tu comentario</h4>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block font-body text-xs text-[oklch(0.50_0.03_75)] mb-1.5 uppercase tracking-wide">Tu nombre</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej: María García"
                  maxLength={100}
                  className="w-full px-4 py-2.5 rounded-xl border border-[oklch(0.88_0.01_75)] bg-white font-body text-sm text-[oklch(0.25_0.04_75)] placeholder:text-[oklch(0.75_0.02_75)] focus:outline-none focus:ring-2 focus:ring-[oklch(0.52_0.08_148)] focus:border-transparent transition"
                />
              </div>
              <div>
                <label className="block font-body text-xs text-[oklch(0.50_0.03_75)] mb-1.5 uppercase tracking-wide">Comentario</label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Comparte tu reflexión sobre este artículo..."
                  rows={4}
                  maxLength={2000}
                  className="w-full px-4 py-2.5 rounded-xl border border-[oklch(0.88_0.01_75)] bg-white font-body text-sm text-[oklch(0.25_0.04_75)] placeholder:text-[oklch(0.75_0.02_75)] focus:outline-none focus:ring-2 focus:ring-[oklch(0.52_0.08_148)] focus:border-transparent transition resize-none"
                />
                <p className="text-right text-xs text-[oklch(0.70_0.02_75)] mt-1">{content.length}/2000</p>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitMutation.isPending}
                  className="inline-flex items-center gap-2 px-6 py-2.5 bg-[oklch(0.52_0.08_148)] text-white font-body text-sm rounded-xl hover:bg-[oklch(0.44_0.07_148)] disabled:opacity-60 transition-colors"
                >
                  {submitMutation.isPending ? <span>Enviando...</span> : <><Send size={14} /> Enviar comentario</>}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
