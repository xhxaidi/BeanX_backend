// Restock — reorder a loved bag or discover the next one without leaving the brewing flow.
// Products map to beans; orders are the user's reorder history. Kept subordinate to brewing
// (no upsell mechanics) — this is plumbing for a future restock UI.
import { Elysia, t } from "elysia";
import { auth } from "../middleware/auth";
import { prisma } from "../db";

export const commerceRoutes = new Elysia()
  .use(auth)

  // GET /products?beanId= — buyable products, optionally for a specific bean the user loved.
  .get(
    "/products",
    async ({ query }) => {
      return prisma.product.findMany({
        where: query.beanId ? { beanId: query.beanId } : undefined,
        include: { roaster: { select: { id: true, name: true, country: true } } },
        orderBy: { createdAt: "desc" },
      });
    },
    { query: t.Object({ beanId: t.Optional(t.String()) }) },
  )

  // GET /roasters — the roaster catalog.
  .get("/roasters", async () => prisma.roaster.findMany({ orderBy: { name: "asc" } }))

  // POST /orders { productId, quantity } — place a restock order.
  .post(
    "/orders",
    async ({ userId, body, status }) => {
      const product = await prisma.product.findUnique({ where: { id: body.productId } });
      if (!product) return status(404, { error: "Product not found" });
      const order = await prisma.order.create({
        data: { userId, productId: body.productId, quantity: body.quantity ?? 1 },
      });
      return { type: "order", ...order };
    },
    {
      body: t.Object({
        productId: t.String(),
        quantity: t.Optional(t.Integer({ minimum: 1, maximum: 99 })),
      }),
    },
  )

  // GET /orders — the user's reorder history.
  .get("/orders", async ({ userId }) => {
    return prisma.order.findMany({
      where: { userId },
      include: { product: { include: { roaster: { select: { name: true } } } } },
      orderBy: { createdAt: "desc" },
    });
  });
