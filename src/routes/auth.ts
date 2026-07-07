// Auth-facing endpoints. Sign-in itself is client-side (Clerk); the backend verifies the
// token (via the `auth` plugin, which also upserts the local User) and returns it.
import { Elysia } from "elysia";
import { auth } from "../middleware/auth";
import { prisma } from "../db";

export const authRoutes = new Elysia({ prefix: "/me" })
  .use(auth)
  // GET /me — the current user, created on first authenticated request by the auth plugin.
  .get("/", async ({ userId }) => {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, createdAt: true },
    });
    return { type: "user", ...user };
  });
