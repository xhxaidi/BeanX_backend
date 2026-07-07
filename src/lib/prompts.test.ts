import { test, expect } from "bun:test";
import { clampRecipe } from "./prompts";

test("clampRecipe truncates long fields and fills required fallbacks", () => {
  const r = clampRecipe({
    name: "x".repeat(100),
    blurb: "y".repeat(300),
    method: "",
    dose: "15g",
    water: "250g",
    temp: "88°C",
    grind: "Medium",
    time: "3:15",
  });
  expect(r.name.length).toBeLessThanOrEqual(40);
  expect(r.blurb.length).toBeLessThanOrEqual(140);
  expect(r.method).toBe("V60"); // empty → fallback
  expect(r.dose).toBe("15g");
});

test("clampRecipe collapses whitespace", () => {
  const r = clampRecipe({
    name: "Morning   Clarity",
    blurb: "nice",
    method: "V60",
    dose: "15g",
    water: "250g",
    temp: "88°C",
    grind: "Medium",
    time: "3:15",
  });
  expect(r.name).toBe("Morning Clarity");
});
