// GET /origins and /methods — public reference data for the Explore tab (no auth).
import { Elysia } from "elysia";
import { ORIGINS, METHODS } from "../lib/reference";

export const exploreRoutes = new Elysia()
  .get("/origins", () => ORIGINS)
  .get("/methods", () => METHODS);
