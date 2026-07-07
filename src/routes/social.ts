// Shared craft — the social layer. A public shared-recipe fetch (the /coffee/:id deep link
// a recipient opens, no account needed) plus a follow graph ("following taste you trust").
// No counts/leaderboards are surfaced by design (see PRODUCT.md anti-references).
import { Elysia, t } from "elysia";
import { auth } from "../middleware/auth";
import { prisma } from "../db";
import { toEntry, type HydratedPassport } from "../lib/mappers";

// Public: GET /shared/:shareId — a read-only entry, resolvable without auth when isPublic.
export const socialPublicRoutes = new Elysia().get(
  "/shared/:shareId",
  async ({ params, status }) => {
    const p = (await prisma.passport.findFirst({
      where: { shareId: params.shareId, isPublic: true },
      include: { bean: true, primaryBrew: true },
    })) as HydratedPassport | null;
    if (!p) return status(404, { error: "Not found or not public" });
    // Brews are the owner's brews on this bean.
    const brews = await prisma.brew.findMany({
      where: { userId: p.userId, beans: { some: { id: p.beanId } } },
      orderBy: { createdAt: "asc" },
    });
    return toEntry(p, brews);
  },
);

// Authed: the follow graph.
export const socialRoutes = new Elysia({ prefix: "/follows" })
  .use(auth)

  // GET /follows — the users I follow.
  .get("/", async ({ userId }) => {
    const rows = await prisma.follow.findMany({
      where: { followerId: userId },
      include: { following: { select: { id: true, email: true } } },
    });
    return rows.map((r) => r.following);
  })

  // POST /follows { followingId } — follow someone (idempotent).
  .post(
    "/",
    async ({ userId, body, status }) => {
      if (body.followingId === userId) return status(400, { error: "Cannot follow yourself" });
      const follow = await prisma.follow.upsert({
        where: { followerId_followingId: { followerId: userId, followingId: body.followingId } },
        update: {},
        create: { followerId: userId, followingId: body.followingId },
      });
      return { ok: true, id: follow.id };
    },
    { body: t.Object({ followingId: t.String() }) },
  )

  // DELETE /follows/:followingId — unfollow.
  .delete("/:followingId", async ({ userId, params }) => {
    await prisma.follow.deleteMany({
      where: { followerId: userId, followingId: params.followingId },
    });
    return { ok: true };
  });
