import { describe, expect, it } from "vitest";
import { blogContentToHtml } from "../shared/blogContent";

describe("blogContentToHtml", () => {
  it("separa en párrafos tanto los saltos simples como los dobles", () => {
    expect(blogContentToHtml("Uno\nDos\n\nTres")).toBe("<p>Uno</p>\n<p>Dos</p>\n<p>Tres</p>");
  });

  it("agrupa los elementos de lista, aunque haya líneas en blanco entre ellos", () => {
    expect(blogContentToHtml("- a\n\n- b\nFin")).toBe("<ul><li>a</li><li>b</li></ul>\n<p>Fin</p>");
  });

  it("mantiene títulos, negrita, cursiva y enlaces", () => {
    expect(blogContentToHtml("## Título\n**n** *c* [x](https://e.es)")).toBe(
      '<h2>Título</h2>\n<p><strong>n</strong> <em>c</em> <a href="https://e.es" target="_blank" rel="noopener">x</a></p>',
    );
  });
});
