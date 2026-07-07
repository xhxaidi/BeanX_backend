// POST /scan — a bean-bag photo → Gemini vision → structured bean JSON (camera.tsx).
// Accepts multipart form-data with an `image` file (what expo-camera / FormData sends).
import { Elysia, t } from "elysia";
import { auth } from "../middleware/auth";
import { scanBean } from "../services/gemini.service";

export const scanRoutes = new Elysia({ prefix: "/scan" }).use(auth).post(
  "/",
  async ({ body, status }) => {
    const file = body.image;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const base64 = Buffer.from(bytes).toString("base64");
      return await scanBean(base64, file.type || "image/jpeg");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "scan failed";
      return status(502, { error: msg });
    }
  },
  {
    body: t.Object({
      image: t.File({ type: ["image/jpeg", "image/png", "image/webp", "image/heic"] }),
    }),
  },
);
