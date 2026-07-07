// Passport CRUD — the persistence core the app depends on. Backs store.tsx's reducer:
// list/get/create/patch/delete an entry, and add/edit the brew methods on it.
import { Elysia, t } from "elysia";
import { auth } from "../middleware/auth";
import { prisma } from "../db";
import { toEntry, type HydratedPassport } from "../lib/mappers";
import type { Brew } from "../generated/prisma/client";

// Shared validation for a brew method's tunable fields (all optional; app-validated ranges).
const brewFields = {
  source: t.Optional(t.Union([t.Literal("AI"), t.Literal("USER")])),
  brewMethod: t.Optional(t.String()),
  technique: t.Optional(t.String()),
  brewingTool: t.Optional(t.String()),
  waterTemp: t.Optional(t.Number()),
  grindSizeUnit: t.Optional(t.Union([t.Literal("CLICKS"), t.Literal("MICRONS")])),
  grindSize: t.Optional(t.Number()),
  inBeanWeight: t.Optional(t.Number()),
  outBeanWeight: t.Optional(t.Number()),
  waterVolume: t.Optional(t.Number()),
  bloomTime: t.Optional(t.Number()),
  brewTime: t.Optional(t.Number()),
  brewingGuide: t.Optional(t.String()),
  difficultyLevel: t.Optional(t.Integer({ minimum: 1, maximum: 5 })),
  acidity: t.Optional(t.Integer({ minimum: 0, maximum: 5 })),
  body: t.Optional(t.Integer({ minimum: 0, maximum: 5 })),
  sweetness: t.Optional(t.Integer({ minimum: 0, maximum: 5 })),
};

// Load all of the user's brews on a given bean (drives the entry's primary + extras split).
function beanBrews(userId: string, beanId: string): Promise<Brew[]> {
  return prisma.brew.findMany({
    where: { userId, beans: { some: { id: beanId } } },
    orderBy: { createdAt: "asc" },
  });
}

// Fetch a hydrated entry the caller owns, or null.
async function loadOwned(userId: string, id: string) {
  const p = (await prisma.passport.findFirst({
    where: { id, userId },
    include: { bean: true, primaryBrew: true },
  })) as HydratedPassport | null;
  if (!p) return null;
  return { p, brews: await beanBrews(userId, p.beanId) };
}

export const passportRoutes = new Elysia({ prefix: "/passport" })
  .use(auth)

  // GET /passport — every entry for the user, newest first.
  .get("/", async ({ userId }) => {
    const passports = (await prisma.passport.findMany({
      where: { userId },
      include: { bean: true, primaryBrew: true },
      orderBy: { createdAt: "desc" },
    })) as HydratedPassport[];
    const entries = await Promise.all(
      passports.map(async (p) => toEntry(p, await beanBrews(userId, p.beanId))),
    );
    return entries;
  })

  // GET /passport/:id — one entry.
  .get("/:id", async ({ userId, params, status }) => {
    const found = await loadOwned(userId, params.id);
    if (!found) return status(404, { error: "Not found" });
    return toEntry(found.p, found.brews);
  })

  // POST /passport — persist a scanned/dialed-in recipe as a new entry (store.tsx "save").
  .post(
    "/",
    async ({ userId, body }) => {
      const { bean, brew, rating, personalTastingNotes, entryType, cafeName } = body;
      const createdBean = await prisma.bean.create({
        data: {
          name: bean.name,
          tastingNotes: bean.tastingNotes ?? [],
          coffeeCategory: bean.coffeeCategory ?? "Specialty",
          variety: bean.variety ?? "Arabica",
          roastProfile: bean.roastProfile ?? "MEDIUM",
          processMethod: bean.processMethod,
          origin: bean.origin,
          estateFarm: bean.estateFarm,
          altitude: bean.altitude,
        },
      });
      const createdBrew = await prisma.brew.create({
        data: {
          userId,
          source: brew?.source ?? "AI",
          ...stripUndefined(brew ?? {}),
          beans: { connect: { id: createdBean.id } },
        },
      });
      const passport = (await prisma.passport.create({
        data: {
          userId,
          beanId: createdBean.id,
          primaryBrewId: createdBrew.id,
          rating,
          personalTastingNotes,
          entryType: entryType ?? "ORIGIN",
          cafeName,
        },
        include: { bean: true, primaryBrew: true },
      })) as HydratedPassport;
      return toEntry(passport, await beanBrews(userId, createdBean.id));
    },
    {
      body: t.Object({
        bean: t.Object({
          name: t.String(),
          tastingNotes: t.Optional(t.Array(t.String())),
          coffeeCategory: t.Optional(t.String()),
          variety: t.Optional(t.String()),
          roastProfile: t.Optional(
            t.Union([
              t.Literal("LIGHT"),
              t.Literal("MEDIUM_LIGHT"),
              t.Literal("MEDIUM"),
              t.Literal("MEDIUM_DARK"),
              t.Literal("DARK"),
            ]),
          ),
          processMethod: t.Optional(t.String()),
          origin: t.Optional(t.String()),
          estateFarm: t.Optional(t.String()),
          altitude: t.Optional(t.String()),
        }),
        brew: t.Optional(t.Object(brewFields)),
        rating: t.Optional(t.Integer({ minimum: 1, maximum: 5 })),
        personalTastingNotes: t.Optional(t.String()),
        entryType: t.Optional(t.Union([t.Literal("ORIGIN"), t.Literal("CAFE")])),
        cafeName: t.Optional(t.String()),
      }),
    },
  )

  // PATCH /passport/:id — edit notes, rating, share visibility (store.tsx "editEntry").
  .patch(
    "/:id",
    async ({ userId, params, body, status }) => {
      const owned = await prisma.passport.findFirst({ where: { id: params.id, userId } });
      if (!owned) return status(404, { error: "Not found" });
      const updated = (await prisma.passport.update({
        where: { id: params.id },
        data: stripUndefined(body),
        include: { bean: true, primaryBrew: true },
      })) as HydratedPassport;
      return toEntry(updated, await beanBrews(userId, updated.beanId));
    },
    {
      body: t.Object({
        rating: t.Optional(t.Integer({ minimum: 1, maximum: 5 })),
        personalTastingNotes: t.Optional(t.String()),
        isPublic: t.Optional(t.Boolean()),
        cafeName: t.Optional(t.String()),
      }),
    },
  )

  // DELETE /passport/:id.
  .delete("/:id", async ({ userId, params, status }) => {
    const owned = await prisma.passport.findFirst({ where: { id: params.id, userId } });
    if (!owned) return status(404, { error: "Not found" });
    await prisma.passport.delete({ where: { id: params.id } });
    return { ok: true };
  })

  // POST /passport/:id/brew — add another brew method to the entry (store.tsx "addBrew").
  .post(
    "/:id/brew",
    async ({ userId, params, body, status }) => {
      const found = await loadOwned(userId, params.id);
      if (!found) return status(404, { error: "Not found" });
      await prisma.brew.create({
        data: {
          userId,
          source: body.source ?? "USER",
          ...stripUndefined(body),
          beans: { connect: { id: found.p.beanId } },
        },
      });
      const reloaded = await loadOwned(userId, params.id);
      return toEntry(reloaded!.p, reloaded!.brews);
    },
    { body: t.Object(brewFields) },
  )

  // PATCH /passport/:id/brew/:index — edit a brew (index 0 = primary; store.tsx "editBrew").
  .patch(
    "/:id/brew/:index",
    async ({ userId, params, body, status }) => {
      const found = await loadOwned(userId, params.id);
      if (!found) return status(404, { error: "Not found" });
      const primaryId = found.p.primaryBrewId;
      const ordered = [
        ...found.brews.filter((b) => b.id === primaryId),
        ...found.brews.filter((b) => b.id !== primaryId),
      ];
      const idx = Number(params.index);
      const target = ordered[idx];
      if (!target) return status(404, { error: "Brew not found" });
      await prisma.brew.update({ where: { id: target.id }, data: stripUndefined(body) });
      const reloaded = await loadOwned(userId, params.id);
      return toEntry(reloaded!.p, reloaded!.brews);
    },
    { body: t.Object(brewFields) },
  );

// Drop keys whose value is undefined so Prisma doesn't null out unset columns.
function stripUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const out: Partial<T> = {};
  for (const [k, v] of Object.entries(obj)) if (v !== undefined) (out as Record<string, unknown>)[k] = v;
  return out;
}
