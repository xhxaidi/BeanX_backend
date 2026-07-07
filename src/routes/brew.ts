// POST /brew/chat — the barista chat, proxying Gemini server-side (replaces the frontend's
// direct-to-Google call in lib/gemini.ts). Returns { reply, recipe? } in the exact RecipeData
// shape the RecipeCard already renders.
import { Elysia, t } from "elysia";
import { auth } from "../middleware/auth";
import { chat } from "../services/gemini.service";
import type { ChatMessage } from "../types";

export const brewRoutes = new Elysia({ prefix: "/brew" }).use(auth).post(
  "/chat",
  async ({ body, status }) => {
    try {
      return await chat(body.question, (body.history ?? []) as ChatMessage[]);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "chat failed";
      return status(502, { error: msg });
    }
  },
  {
    body: t.Object({
      question: t.String({ minLength: 1 }),
      history: t.Optional(
        t.Array(
          t.Object({
            type: t.Union([t.Literal("user"), t.Literal("ai"), t.Literal("scan"), t.Literal("recipe")]),
            text: t.Optional(t.String()),
          }),
        ),
      ),
    }),
  },
);
