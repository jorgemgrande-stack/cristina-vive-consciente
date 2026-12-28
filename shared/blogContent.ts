/**
 * Convierte el texto de un artículo (Markdown básico) en bloques HTML: párrafos, títulos y listas.
 * Cada salto de línea separa párrafos, igual que lo escribe la autora. No modifica el texto guardado.
 */
function inline(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
}

export function blogContentToHtml(content: string): string {
  const html: string[] = [];
  let items: string[] = [];
  const closeList = () => {
    if (items.length) html.push(`<ul>${items.join("")}</ul>`);
    items = [];
  };

  for (const raw of content.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue; // una línea en blanco entre elementos no parte la lista
    const item = /^[-*] (.+)$/.exec(line);
    if (item) {
      items.push(`<li>${inline(item[1])}</li>`);
      continue;
    }
    closeList();
    const heading = /^(##|###) (.+)$/.exec(line);
    if (heading) {
      const tag = heading[1] === "##" ? "h2" : "h3";
      html.push(`<${tag}>${inline(heading[2])}</${tag}>`);
    } else {
      // Las líneas que ya son HTML de bloque se dejan tal cual
      html.push(/^<\/?(p|h\d|ul|ol|li|div|blockquote|figure|img|table)\b/i.test(line) ? line : `<p>${inline(line)}</p>`);
    }
  }
  closeList();
  return html.join("\n");
}
