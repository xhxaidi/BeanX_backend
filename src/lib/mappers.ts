// Prisma models → the frontend `Entry` shape (frontend/src/data.ts). One passport entry
// flattens its bean + primary brew, and lists any extra brew methods on that bean.
import type { Bean, Brew, Passport } from "../generated/prisma/client";
import type { BrewConfig, Entry, GrindSizeUnit, RoastLevel } from "../types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "Apr 22" (or "Today" for the current day), matching how data.ts labels entries.
function formatDate(d: Date): string {
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return "Today";
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

function toBrewConfig(b: Brew): BrewConfig {
  return {
    method: b.brewMethod ?? "V60",
    technique: b.technique ?? undefined,
    inBeanWeight: b.inBeanWeight ?? undefined,
    outBeanWeight: b.outBeanWeight ?? undefined,
    waterVolume: b.waterVolume ?? undefined,
    waterTemp: b.waterTemp ?? undefined,
    grindSize: b.grindSize ?? undefined,
    grindSizeUnit: (b.grindSizeUnit as GrindSizeUnit | null) ?? undefined,
    bloomTime: b.bloomTime ?? undefined,
    brewTime: b.brewTime ?? undefined,
    brewingTool: b.brewingTool ?? undefined,
    difficultyLevel: b.difficultyLevel ?? undefined,
  };
}

export type HydratedPassport = Passport & {
  bean: Bean;
  primaryBrew: Brew | null;
};

// `beanBrews` = all of the user's brews on this entry's bean. The primary brew is flattened
// into the Entry's top-level fields; the rest become the `brews` carousel.
export function toEntry(p: HydratedPassport, beanBrews: Brew[]): Entry {
  const primary = p.primaryBrew ?? beanBrews[0] ?? null;
  const extras = beanBrews.filter((b) => b.id !== primary?.id).map(toBrewConfig);

  return {
    id: p.id,
    bean: p.bean.name,
    date: formatDate(p.createdAt),
    method: primary?.brewMethod ?? "—",
    type: p.entryType === "CAFE" ? "cafe" : "origin",
    origin: p.bean.origin ?? undefined,
    cafe: p.cafeName ?? undefined,
    notes: p.personalTastingNotes ?? "",
    flavors: {
      acidity: primary?.acidity ?? 0,
      body: primary?.body ?? 0,
      sweetness: primary?.sweetness ?? 0,
    },
    tags: p.bean.tastingNotes,
    rating: p.rating ?? 0,

    variety: p.bean.variety,
    coffeeCategory: p.bean.coffeeCategory,
    roastProfile: p.bean.roastProfile as RoastLevel,
    processMethod: p.bean.processMethod ?? undefined,
    estateFarm: p.bean.estateFarm ?? undefined,
    altitude: p.bean.altitude ?? undefined,

    source: primary?.source ?? undefined,
    technique: primary?.technique ?? undefined,
    brewMethod: primary?.brewMethod ?? undefined,
    brewingTool: primary?.brewingTool ?? undefined,
    waterTemp: primary?.waterTemp ?? undefined,
    grindSize: primary?.grindSize ?? undefined,
    grindSizeUnit: (primary?.grindSizeUnit as GrindSizeUnit | null) ?? undefined,
    inBeanWeight: primary?.inBeanWeight ?? undefined,
    outBeanWeight: primary?.outBeanWeight ?? undefined,
    waterVolume: primary?.waterVolume ?? undefined,
    bloomTime: primary?.bloomTime ?? undefined,
    brewTime: primary?.brewTime ?? undefined,
    brewingGuide: primary?.brewingGuide ?? undefined,
    difficultyLevel: primary?.difficultyLevel ?? undefined,

    brews: extras.length ? extras : undefined,
    shareId: p.shareId,
    isPublic: p.isPublic,
  };
}
