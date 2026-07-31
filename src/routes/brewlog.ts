// POST /brew-log — record a performed brew session (the frontend stopwatch flow's
// "Log this brew"). Feeds the Stats tab: cups = sessions this year, weekly frequency.
import { Elysia, t } from "elysia";
import { auth } from "../middleware/auth";
import { prisma } from "../db";

export const brewLogRoutes = new Elysia({ prefix: "/brew-log" }).use(auth).post(
  "/",
  async ({ userId, body }) => {
    // Ownership check: only attach the log to a passport the caller owns.
    let passportId: string | null = null;
    if (body.passportId) {
      const owned = await prisma.passport.findFirst({
        where: { id: body.passportId, userId },
        select: { id: true },
      });
      passportId = owned?.id ?? null;
    }
    const log = await prisma.brewLog.create({
      data: {
        userId,
        passportId,
        brewMethod: body.brewMethod,
        durationSec: body.durationSec,
        targetSec: body.targetSec,
        steps: body.steps,
      },
    });
    return { id: log.id, createdAt: log.createdAt };
  },
  {
    body: t.Object({
      passportId: t.Optional(t.String()),
      brewMethod: t.Optional(t.String()),
      durationSec: t.Integer({ minimum: 0, maximum: 60 * 60 * 6 }),
      targetSec: t.Optional(t.Integer({ minimum: 0 })),
      steps: t.Optional(
        t.Array(
          t.Object({
            label: t.String(),
            at: t.Number(), // seconds from session start
          }),
        ),
      ),
    }),
  },
);
