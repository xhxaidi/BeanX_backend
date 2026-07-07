// Clerk auth as an Elysia plugin.
//
// The sign-in UI + session live in the Expo app (@clerk/clerk-expo); the backend only
// verifies the bearer token and resolves a LOCAL user. On first authenticated request we
// upsert a User by its Clerk subject (`sub`, e.g. "user_123") and expose our UUID `userId`
// downstream. Routes that need auth call `.use(auth)` and read `{ userId }` from context.
import { Elysia } from "elysia";
import { verifyToken } from "@clerk/backend";
import { prisma } from "../db";

const CLERK_SECRET_KEY = process.env.CLERK_SECRET_KEY;

// Verify a Clerk session token → its payload (contains `sub` and usually `email`).
async function verifyClerkToken(token: string) {
  if (!CLERK_SECRET_KEY) throw new Error("CLERK_SECRET_KEY is not set");
  return verifyToken(token, { secretKey: CLERK_SECRET_KEY });
}

// Resolve (get-or-create) our local User from the verified Clerk payload.
async function resolveUser(clerkId: string, email: string | undefined) {
  // Clerk tokens don't always carry email; fall back to a stable placeholder so the
  // unique constraint holds until the client PATCHes a real email via /me if needed.
  const safeEmail = email ?? `${clerkId}@clerk.local`;
  return prisma.user.upsert({
    where: { clerkId },
    update: {},
    create: { clerkId, email: safeEmail },
  });
}

// Auth plugin: attaches { userId, clerkId } to context; 401s on missing/invalid token.
export const auth = new Elysia({ name: "auth" }).resolve(
  { as: "scoped" },
  async ({ request, status }) => {
    const header = request.headers.get("authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return status(401, { error: "Unauthorized" });

    try {
      const payload = await verifyClerkToken(token);
      const clerkId = payload.sub;
      if (!clerkId) return status(401, { error: "Invalid token" });
      const email = typeof payload.email === "string" ? payload.email : undefined;
      const user = await resolveUser(clerkId, email);
      return { userId: user.id, clerkId };
    } catch {
      return status(401, { error: "Invalid token" });
    }
  },
);
