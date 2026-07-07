// Shared backend response types. Every AI/data response carries a `type` field the
// frontend branches on. The Entry / RecipeData / BeanScan shapes mirror the frontend
// (frontend/src/data.ts and frontend/src/lib/gemini.ts) so the app's render layer is unchanged.

export type RoastLevel = "LIGHT" | "MEDIUM_LIGHT" | "MEDIUM" | "MEDIUM_DARK" | "DARK";
export type BrewSource = "AI" | "USER";
export type GrindSizeUnit = "CLICKS" | "MICRONS";

// A single brew method's parameters (mirrors data.ts BrewConfig).
export type BrewConfig = {
  method: string;
  technique?: string;
  inBeanWeight?: number;
  outBeanWeight?: number;
  waterVolume?: number;
  waterTemp?: number;
  grindSize?: number;
  grindSizeUnit?: GrindSizeUnit;
  bloomTime?: number;
  brewTime?: number;
  brewingTool?: string;
  difficultyLevel?: number;
};

// One passport entry = bean + primary brew (flattened) + extra brews. Mirrors data.ts Entry.
export type Entry = {
  id: string;
  bean: string;
  date: string;
  method: string;
  type: "origin" | "cafe";
  origin?: string;
  cafe?: string;
  notes: string;
  flavors: { acidity: number; body: number; sweetness: number };
  tags: string[];
  rating: number;

  variety?: string;
  coffeeCategory?: string;
  roastProfile?: RoastLevel;
  processMethod?: string;
  estateFarm?: string;
  altitude?: string;

  source?: BrewSource;
  technique?: string;
  brewMethod?: string;
  brewingTool?: string;
  waterTemp?: number;
  grindSize?: number;
  grindSizeUnit?: GrindSizeUnit;
  inBeanWeight?: number;
  outBeanWeight?: number;
  waterVolume?: number;
  bloomTime?: number;
  brewTime?: number;
  brewingGuide?: string;
  difficultyLevel?: number;

  brews?: BrewConfig[];
  shareId?: string;
  isPublic?: boolean;
};

// Structured brew recipe attached to a barista reply — drives the RecipeCard (gemini.ts RecipeData).
export type RecipeData = {
  name: string;
  blurb: string;
  method: string;
  methodSub?: string;
  dose: string;
  doseSub?: string;
  water: string;
  waterSub?: string;
  temp: string;
  tempSub?: string;
  grind: string;
  grindSub?: string;
  time: string;
  timeSub?: string;
};

export type BaristaReply = { reply: string; recipe?: RecipeData };

// Result of scanning a bean packet (camera.tsx → BeanScanCard).
export type BeanScan = {
  type: "bean_scan";
  bean: string;
  origin: string;
  roastLevel: RoastLevel;
  roasteryName?: string;
  flavorNotes: string[];
  variety?: string;
  processMethod?: string;
  altitude?: string;
};

// Chat message history sent from the app for context (mirrors store.tsx Message).
export type ChatMessage =
  | { type: "user"; text: string }
  | { type: "ai"; text: string }
  | { type: "scan" }
  | { type: "recipe" };
