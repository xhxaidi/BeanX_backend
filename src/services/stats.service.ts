// Passport aggregations for the Stats tab (frontend passport.tsx StatsView / MapPane),
// replacing the hardcoded 128 cups / 42% / top-origins numbers.
import { prisma } from "../db";

export type Stats = {
  year: number;
  cups: number;
  avgRating: number;
  favMethod: string | null;
  methodDistribution: { name: string; pct: number }[];
  topOrigins: { name: string; count: number }[];
  flavor: { acidity: number; body: number; sweetness: number };
};

export async function getStats(userId: string): Promise<Stats> {
  const year = new Date().getFullYear();
  const yearStart = new Date(year, 0, 1);

  const [cups, brews, passports, ratingAgg, flavorAgg] = await Promise.all([
    prisma.brew.count({ where: { userId, createdAt: { gte: yearStart } } }),
    prisma.brew.findMany({ where: { userId }, select: { brewMethod: true } }),
    prisma.passport.findMany({ where: { userId }, include: { bean: { select: { origin: true } } } }),
    prisma.passport.aggregate({ where: { userId }, _avg: { rating: true } }),
    prisma.brew.aggregate({ where: { userId }, _avg: { acidity: true, body: true, sweetness: true } }),
  ]);

  // Method distribution → percentages.
  const methodCounts = new Map<string, number>();
  for (const b of brews) {
    const m = b.brewMethod ?? "Other";
    methodCounts.set(m, (methodCounts.get(m) ?? 0) + 1);
  }
  const total = brews.length || 1;
  const methodDistribution = [...methodCounts.entries()]
    .map(([name, n]) => ({ name, pct: Math.round((n / total) * 100) }))
    .sort((a, b) => b.pct - a.pct);
  const favMethod = methodDistribution[0]?.name ?? null;

  // Top origins by number of passport entries.
  const originCounts = new Map<string, number>();
  for (const p of passports) {
    const o = p.bean.origin;
    if (o) originCounts.set(o, (originCounts.get(o) ?? 0) + 1);
  }
  const topOrigins = [...originCounts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const round1 = (n: number | null) => Math.round((n ?? 0) * 10) / 10;

  return {
    year,
    cups,
    avgRating: round1(ratingAgg._avg.rating),
    favMethod,
    methodDistribution,
    topOrigins,
    flavor: {
      acidity: round1(flavorAgg._avg.acidity),
      body: round1(flavorAgg._avg.body),
      sweetness: round1(flavorAgg._avg.sweetness),
    },
  };
}

// Map pins derived from the user's passport (origins + café visits), replacing static MAP_PINS.
export async function getMapPins(userId: string) {
  const passports = await prisma.passport.findMany({
    where: { userId },
    include: { bean: { select: { origin: true, tastingNotes: true } } },
  });
  return passports
    .map((p) => {
      const isCafe = p.entryType === "CAFE";
      const name = isCafe ? p.cafeName : p.bean.origin;
      if (!name) return null;
      return {
        type: isCafe ? "cafe" : "origin",
        name,
        location: p.bean.origin ?? "",
        tags: p.bean.tastingNotes.slice(0, 2),
      };
    })
    .filter(Boolean);
}
