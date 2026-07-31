// BeanX API — Elysia app. Mounts the route groups; auth is applied per-group via the `auth`
// plugin (public: /health, /origins, /methods, /shared/:shareId). Thin routes, fat services.
import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { authRoutes } from "./routes/auth";
import { scanRoutes } from "./routes/scan";
import { brewRoutes } from "./routes/brew";
import { brewLogRoutes } from "./routes/brewlog";
import { passportRoutes } from "./routes/passport";
import { statsRoutes } from "./routes/stats";
import { exploreRoutes } from "./routes/explore";
import { socialPublicRoutes, socialRoutes } from "./routes/social";
import { commerceRoutes } from "./routes/commerce";

const corsOrigin = process.env.CORS_ORIGIN ?? "*";

export const app = new Elysia()
  .use(
    cors({
      origin: corsOrigin === "*" ? true : corsOrigin.split(",").map((o) => o.trim()),
    }),
  )
  // Public
  .get("/", () => ({ name: "BeanX API", status: "ok" }))
  .get("/health", () => ({ status: "healthy" }))
  .use(exploreRoutes)
  .use(socialPublicRoutes)
  // Authenticated
  .use(authRoutes)
  .use(scanRoutes)
  .use(brewRoutes)
  .use(brewLogRoutes)
  .use(passportRoutes)
  .use(statsRoutes)
  .use(socialRoutes)
  .use(commerceRoutes)
  .listen(process.env.PORT ?? 3001);

console.log(`🫘 BeanX backend running at http://${app.server?.hostname}:${app.server?.port}`);
