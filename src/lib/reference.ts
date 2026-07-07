// Reference data served to the Explore tab. Seeded from frontend/src/data.ts (ORIGINS,
// METHODS) so the app can drop its static arrays. Kept in code (not the DB) — it's editorial
// content, not per-user data.
export const ORIGINS = [
  { name: "Ethiopia", code: "ET", emoji: "🇪🇹", flavor: "Floral · citrus", region: "Yirgacheffe · Sidamo", altitude: "1,800–2,200m", tags: ["Jasmine", "Bergamot", "Peach"], about: "Birthplace of coffee. Yirgacheffe beans are washed, dried on raised beds, and famed for tea-like clarity and floral top-notes." },
  { name: "Colombia", code: "CO", emoji: "🇨🇴", flavor: "Chocolate · caramel", region: "Huila, Nariño", altitude: "1,500–2,000m", tags: ["Cocoa", "Red fruit", "Nutty"], about: "Balanced, sweet and full-bodied. Colombian beans from the Andes ripen slowly at altitude, developing deep caramel sweetness." },
  { name: "Brazil", code: "BR", emoji: "🇧🇷", flavor: "Nutty · low acid", region: "Minas Gerais · Cerrado", altitude: "800–1,400m", tags: ["Hazelnut", "Chocolate", "Smooth"], about: "The world's largest producer. Natural-process Brazilian beans deliver a heavy body with chocolate and nut notes — espresso gold." },
  { name: "Japan", code: "JP", emoji: "🇯🇵", flavor: "Craft cafés", region: "Tokyo · Kyoto", altitude: "Specialty scene", tags: ["Pour-over", "Cold brew"], about: "Japan isn't a grower but a temple of brewing craft. The Kyoto-style slow drip and third-wave kissaten shaped modern filter culture." },
  { name: "Guatemala", code: "GT", emoji: "🇬🇹", flavor: "Cocoa · spice", region: "Antigua · Huehuetenango", altitude: "1,500–2,000m", tags: ["Cocoa", "Spice", "Winey"], about: "Volcanic soil and shade-grown Bourbon varietals produce complex, cocoa-forward cups with lingering spice." },
  { name: "Kenya", code: "KE", emoji: "🇰🇪", flavor: "Bright · winey", region: "Nyeri · Kirinyaga", altitude: "1,600–2,100m", tags: ["Blackcurrant", "Tomato", "Winey"], about: "SL28 and SL34 varietals give Kenyan coffee its hallmark blackcurrant punch — sharp, juicy, unmistakable." },
];

export const METHODS = [
  { name: "Pour-over · V60", desc: "Clean, bright, nuanced flavors", icon: "v60" },
  { name: "French press", desc: "Full body, rich and bold", icon: "french" },
  { name: "Aeropress", desc: "Versatile, fast, concentrated", icon: "aero" },
  { name: "Moka pot", desc: "Espresso-like, stovetop classic", icon: "moka" },
  { name: "Chemex", desc: "Ultra clean, paper filtered", icon: "chemex" },
];
