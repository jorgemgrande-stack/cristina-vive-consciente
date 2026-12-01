import { beforeEach, describe, expect, it, vi } from "vitest";
import { affiliatesRouter } from "./routers/affiliates";

const db = vi.hoisted(() => ({
  createAffiliateProduct: vi.fn(async () => 1),
  getAffiliateProduct: vi.fn(async () => ({ id: 2, affiliateUrl: "https://example.com/producto" })),
  updateAffiliateProduct: vi.fn(async () => {}),
}));
vi.mock("./db", () => db);

const admin = affiliatesRouter.createCaller({ user: { id: 1, role: "admin" }, req: {}, res: {} } as any);
const product = { name: "Producto", category: "alimentacion" };

describe("enlace afiliado opcional", () => {
  beforeEach(() => vi.clearAllMocks());

  it("crea productos sin enlace, tanto si el campo se omite como si está en blanco", async () => {
    await admin.create(product);
    await admin.create({ ...product, affiliateUrl: "  " });
    expect(db.createAffiliateProduct).toHaveBeenNthCalledWith(1, expect.objectContaining({ affiliateUrl: "" }));
    expect(db.createAffiliateProduct).toHaveBeenNthCalledWith(2, expect.objectContaining({ affiliateUrl: "" }));
  });

  it("permite quitar el enlace y no lo modifica si una edición omite el campo", async () => {
    await admin.update({ id: 2, data: { ...product, affiliateUrl: "" } });
    await admin.update({ id: 2, data: product });
    expect(db.updateAffiliateProduct).toHaveBeenNthCalledWith(1, 2, expect.objectContaining({ affiliateUrl: "" }));
    expect(db.updateAffiliateProduct).toHaveBeenNthCalledWith(2, 2, expect.not.objectContaining({ affiliateUrl: expect.anything() }));
  });

  it("acepta una URL válida y sigue rechazando texto que no es una URL", async () => {
    await admin.create({ ...product, affiliateUrl: " https://example.com/producto " });
    expect(db.createAffiliateProduct).toHaveBeenCalledWith(expect.objectContaining({ affiliateUrl: "https://example.com/producto" }));
    await expect(admin.create({ ...product, affiliateUrl: "cualquier texto" })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(db.createAffiliateProduct).toHaveBeenCalledTimes(1);
  });
});
