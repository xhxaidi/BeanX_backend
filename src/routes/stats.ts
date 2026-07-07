// GET /stats and GET /map/pins — passport analytics for the Stats and Map tabs.
import { Elysia } from "elysia";
import { auth } from "../middleware/auth";
import { getStats, getMapPins } from "../services/stats.service";

export const statsRoutes = new Elysia()
  .use(auth)
  .get("/stats", async ({ userId }) => getStats(userId))
  .get("/map/pins", async ({ userId }) => getMapPins(userId));
