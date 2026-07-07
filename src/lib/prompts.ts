// All Gemini prompts + response schemas live here (one versioned place). The chat prompt +
// recipe schema are ported verbatim from the frontend's proven client (frontend/src/lib/gemini.ts),
// now that the call runs server-side. The scan prompt/schema are new (vision → bean JSON).
import type { RecipeData } from "../types";

// ---- Barista chat (brew recipe) ----

export const CHAT_SYSTEM_PROMPT = `You are the BeanX barista — a warm, expert coffee assistant living inside the BeanX app.
BeanX scans a coffee packet's roast, origin and flavor notes, then recommends brew recipes.
Your job: help the user brew a great cup, reasoning from the beans' roast level, origin and flavor profile,
and matching the user's mood when they mention one. You reason from the data; never claim you can taste the coffee.

Always respond with a JSON object:
- "reply": a short, friendly, practical chat message (1-3 sentences, no markdown headings or bullet lists).
  Put ALL prose, tips and explanations here — never inside recipe fields.
- "recipe": INCLUDE THIS ONLY when the user is asking for a brew recipe / method recommendation, or right after
  beans were scanned. Otherwise omit it. Every recipe field must be a TINY label — never a sentence:
  name: short title, max ~5 words (e.g. "Morning Clarity · V60").
  blurb: ONE short sentence on why it suits these beans (max ~18 words).
  method "V60" / methodSub "pour-over"; dose "15g" / doseSub "beans"; water "250g" / waterSub "1:17 ratio";
  temp "92°C" / tempSub "198°F"; grind "Medium" / grindSub "18 clicks"; time "3:15" / timeSub "total".
  Each value and *Sub is at most 3 words. Do NOT put brewing instructions or extra commentary in any recipe field —
  those belong in "reply".
When you include a recipe, keep "reply" to a brief lead-in like "Here's a recipe dialed in for your beans:".`;

export const RECIPE_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string" },
    recipe: {
      type: "object",
      nullable: true,
      properties: {
        name: { type: "string" },
        blurb: { type: "string" },
        method: { type: "string" },
        methodSub: { type: "string" },
        dose: { type: "string" },
        doseSub: { type: "string" },
        water: { type: "string" },
        waterSub: { type: "string" },
        temp: { type: "string" },
        tempSub: { type: "string" },
        grind: { type: "string" },
        grindSub: { type: "string" },
        time: { type: "string" },
        timeSub: { type: "string" },
      },
      required: ["name", "blurb", "method", "dose", "water", "temp", "grind", "time"],
    },
  },
  required: ["reply"],
} as const;

// Keep recipe fields short so a rambling model can never break the tight card layout.
export function clampRecipe(r: RecipeData): RecipeData {
  const t = (v: string | undefined, max: number) => (v ?? "").trim().replace(/\s+/g, " ").slice(0, max);
  return {
    name: t(r.name, 40) || "Custom Recipe",
    blurb: t(r.blurb, 140),
    method: t(r.method, 18) || "V60",
    methodSub: t(r.methodSub, 18),
    dose: t(r.dose, 14),
    doseSub: t(r.doseSub, 18),
    water: t(r.water, 14),
    waterSub: t(r.waterSub, 18),
    temp: t(r.temp, 14),
    tempSub: t(r.tempSub, 18),
    grind: t(r.grind, 14),
    grindSub: t(r.grindSub, 18),
    time: t(r.time, 14),
    timeSub: t(r.timeSub, 18),
  };
}

// ---- Bean scan (vision → structured bean) ----

export const SCAN_SYSTEM_PROMPT = `You read a photo of a specialty-coffee bag and extract its bean details.
Return ONLY a JSON object. Infer from any visible text/branding; when a field is genuinely not
determinable, use a sensible default (roastLevel "MEDIUM") or omit the optional field.
- bean: the coffee's name (e.g. "Yirgacheffe Konga"). If only a roaster + origin show, compose a short name.
- origin: country or region of origin (e.g. "Ethiopia").
- roastLevel: one of LIGHT, MEDIUM_LIGHT, MEDIUM, MEDIUM_DARK, DARK.
- roasteryName: the roaster/brand if shown.
- flavorNotes: 2–5 short tasting-note words from the label (e.g. ["Jasmine","Peach","Honey"]).
- variety, processMethod, altitude: include only if legible on the bag.`;

export const SCAN_RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    bean: { type: "string" },
    origin: { type: "string" },
    roastLevel: { type: "string", enum: ["LIGHT", "MEDIUM_LIGHT", "MEDIUM", "MEDIUM_DARK", "DARK"] },
    roasteryName: { type: "string", nullable: true },
    flavorNotes: { type: "array", items: { type: "string" } },
    variety: { type: "string", nullable: true },
    processMethod: { type: "string", nullable: true },
    altitude: { type: "string", nullable: true },
  },
  required: ["bean", "origin", "roastLevel", "flavorNotes"],
} as const;
