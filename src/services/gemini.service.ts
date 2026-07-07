// Single Gemini client for the backend. Owns all model contact for chat/recipe and the
// vision-based bean scan. The API key is server-side only (GEMINI_API_KEY) — it no longer
// ships in the app bundle.
import { GoogleGenAI } from "@google/genai";
import {
  CHAT_SYSTEM_PROMPT,
  RECIPE_RESPONSE_SCHEMA,
  clampRecipe,
  SCAN_SYSTEM_PROMPT,
  SCAN_RESPONSE_SCHEMA,
} from "../lib/prompts";
import type { BaristaReply, BeanScan, ChatMessage, RecipeData, RoastLevel } from "../types";

const MODEL = "gemini-2.5-flash";

let client: GoogleGenAI | null = null;
function ai(): GoogleGenAI {
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set");
  if (!client) client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

// Pull the JSON object out of a model response, tolerating stray whitespace or code fences.
function extractJson(text: string): string {
  const t = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  if (!t) return "";
  const start = t.indexOf("{");
  const end = t.lastIndexOf("}");
  return start !== -1 && end > start ? t.slice(start, end + 1) : t;
}

type GeminiContent = { role: "user" | "model"; parts: { text: string }[] };

// Map the app's chat thread into Gemini's conversation format (mirrors frontend toContents).
function toContents(history: ChatMessage[], latest: string): GeminiContent[] {
  const contents: GeminiContent[] = [];
  for (const m of history) {
    if (m.type === "user") contents.push({ role: "user", parts: [{ text: m.text }] });
    else if (m.type === "ai") contents.push({ role: "model", parts: [{ text: m.text }] });
    else if (m.type === "scan")
      contents.push({
        role: "user",
        parts: [{ text: "[Scanned packet: a specialty coffee bag — use its roast, origin and flavor notes.]" }],
      });
    // "recipe" cards are UI-only — skip.
  }
  contents.push({ role: "user", parts: [{ text: latest }] });
  return contents;
}

// Barista chat → { reply, recipe? }. Recipe fields are clamped server-side.
export async function chat(question: string, history: ChatMessage[] = []): Promise<BaristaReply> {
  const res = await ai().models.generateContent({
    model: MODEL,
    contents: toContents(history, question),
    config: {
      systemInstruction: CHAT_SYSTEM_PROMPT,
      temperature: 0.7,
      maxOutputTokens: 800,
      // gemini-2.5-flash is a thinking model; thinking tokens share maxOutputTokens and
      // would truncate the JSON. Disable it for this structured call.
      thinkingConfig: { thinkingBudget: 0 },
      responseMimeType: "application/json",
      responseSchema: RECIPE_RESPONSE_SCHEMA as object,
    },
  });

  const raw = extractJson(res.text ?? "");
  if (!raw) throw new Error("Gemini returned an empty response.");
  const parsed = JSON.parse(raw) as BaristaReply;
  if (!parsed.reply?.trim()) throw new Error("Gemini response missing a reply.");
  return {
    reply: parsed.reply.trim(),
    recipe: parsed.recipe ? clampRecipe(parsed.recipe as RecipeData) : undefined,
  };
}

// Vision scan of a bean-bag photo → structured bean JSON (drives BeanScanCard).
export async function scanBean(imageBase64: string, mimeType: string): Promise<BeanScan> {
  const res = await ai().models.generateContent({
    model: MODEL,
    contents: [
      {
        role: "user",
        parts: [
          { inlineData: { mimeType, data: imageBase64 } },
          { text: "Extract this coffee bag's bean details as JSON." },
        ],
      },
    ],
    config: {
      systemInstruction: SCAN_SYSTEM_PROMPT,
      temperature: 0.2,
      maxOutputTokens: 800,
      thinkingConfig: { thinkingBudget: 0 },
      responseMimeType: "application/json",
      responseSchema: SCAN_RESPONSE_SCHEMA as object,
    },
  });

  const raw = extractJson(res.text ?? "");
  if (!raw) throw new Error("Gemini returned an empty scan.");
  const p = JSON.parse(raw) as Partial<BeanScan>;
  return {
    type: "bean_scan",
    bean: p.bean ?? "Unknown coffee",
    origin: p.origin ?? "Unknown",
    roastLevel: (p.roastLevel as RoastLevel) ?? "MEDIUM",
    roasteryName: p.roasteryName ?? undefined,
    flavorNotes: p.flavorNotes ?? [],
    variety: p.variety ?? undefined,
    processMethod: p.processMethod ?? undefined,
    altitude: p.altitude ?? undefined,
  };
}
