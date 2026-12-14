import type { MoodBoardImage, MoodBoardTemplate } from "./types";

export function templateSwatchSvg(title: string, colors: [string, string, string], subtitle: string): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${colors[0]}"/><stop offset="100%" stop-color="${colors[1]}"/></linearGradient></defs>
    <rect width="800" height="520" fill="url(#g)"/>
    <rect x="44" y="44" width="712" height="432" rx="18" fill="rgba(255,255,255,0.88)"/>
    <circle cx="110" cy="110" r="24" fill="${colors[2]}"/>
    <circle cx="164" cy="110" r="24" fill="${colors[1]}"/>
    <circle cx="218" cy="110" r="24" fill="${colors[0]}"/>
    <text x="86" y="250" font-family="system-ui, sans-serif" font-size="34" font-weight="600" fill="#0F172A">${esc(title)}</text>
    <text x="86" y="295" font-family="system-ui, sans-serif" font-size="18" fill="#475569">${esc(subtitle)}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function templateImages(prefix: string, count: number, colors: [string, string, string]): MoodBoardImage[] {
  const labels = ["Primary Surface", "Accent Finish", "Joinery & Millwork", "Lighting Fixture", "Textile Sample", "Hardware Detail"];
  return Array.from({ length: count }, (_, idx) => ({
    id: `tpl-${prefix}-${idx + 1}`,
    name: `${labels[idx % labels.length]}`,
    title: `${labels[idx % labels.length]}`,
    previewUrl: templateSwatchSvg(`${labels[idx % labels.length]}`, colors, `${prefix} Study`),
    isCover: idx === 0,
    position: idx,
  }));
}

/**
 * Curated architectural presentation templates (layout & aesthetic presets, non-business fixtures).
 */
export const MOOD_BOARD_TEMPLATES: MoodBoardTemplate[] = [
  {
    id: "template-modern-minimalist",
    name: "Modern Minimalist Living",
    category: "Residential",
    description: "Clean architectural lines, muted greige tones, natural white oak joinery, and clutter-free open plan flow.",
    tags: ["Minimalist", "Neutral Tones", "White Oak", "Open Plan"],
    coverImage: templateSwatchSvg("Modern Minimalist Template", ["#F3F1EC", "#D8D2C7", "#6B655D"], "Residential Template"),
    images: templateImages("Modern Minimalist Concept", 6, ["#F3F1EC", "#D8D2C7", "#6B655D"]),
  },
  {
    id: "template-scandinavian-warmth",
    name: "Scandinavian Cozy Suite",
    category: "Residential",
    description: "Tactile bouclé fabrics, blonde woods, soft layered warm lighting, and organic ceramic decorative accents.",
    tags: ["Nordic", "Bouclé", "Warm Woods", "Layered Light"],
    coverImage: templateSwatchSvg("Scandinavian Cozy Template", ["#F7F4EF", "#E2D5C5", "#8B7355"], "Residential Template"),
    images: templateImages("Scandinavian Cozy Concept", 5, ["#F7F4EF", "#E2D5C5", "#8B7355"]),
  },
  {
    id: "template-contemporary-luxury",
    name: "Contemporary Luxury Villa",
    category: "Luxury",
    description: "Bookmatched Calacatta marble, brushed brass details, rich fluted walnut feature walls, and custom ambient cove LEDs.",
    tags: ["Luxury", "Calacatta Marble", "Brushed Brass", "Feature Wall"],
    coverImage: templateSwatchSvg("Contemporary Luxury Template", ["#ECE8E1", "#BFA47A", "#3B2F2F"], "Luxury Living Template"),
    images: templateImages("Contemporary Luxury Concept", 6, ["#ECE8E1", "#BFA47A", "#3B2F2F"]),
  },
  {
    id: "template-executive-office",
    name: "Premium Corporate Workspace",
    category: "Commercial",
    description: "Acoustic fabric wall panels, ergonomic bespoke executive desks, matte black framing, and biophilic indoor plant integration.",
    tags: ["Commercial", "Acoustic Panels", "Ergonomic", "Biophilic"],
    coverImage: templateSwatchSvg("Corporate Workspace Template", ["#EDF2F7", "#94A3B8", "#1E293B"], "Commercial Office Template"),
    images: templateImages("Corporate Workspace Concept", 6, ["#EDF2F7", "#94A3B8", "#1E293B"]),
  },
  {
    id: "template-warm-neutral-bedroom",
    name: "Warm Neutral Master Bedroom",
    category: "Residential",
    description: "Soft washed linen bedding, cashmere throws, warm dim-to-warm bedside fixtures, and integrated reeded glass wardrobe doors.",
    tags: ["Bedroom", "Linen Swatches", "Reeded Glass", "Dim to Warm"],
    coverImage: templateSwatchSvg("Warm Neutral Bedroom Template", ["#FAF6F0", "#DFD3C3", "#A68A6D"], "Master Bedroom Template"),
    images: templateImages("Warm Neutral Bedroom Concept", 5, ["#FAF6F0", "#DFD3C3", "#A68A6D"]),
  },
  {
    id: "template-artisan-hospitality",
    name: "Artisan Bistro & Lounge",
    category: "Hospitality",
    description: "Custom cast terrazzo bar tops, cognac leather banquettes, moody antique brass pendants, and acoustic timber slatted ceilings.",
    tags: ["Hospitality", "Terrazzo", "Cognac Leather", "Atmospheric"],
    coverImage: templateSwatchSvg("Artisan Bistro Template", ["#F2ECE4", "#C98A5B", "#4A3222"], "Hospitality & Dining Template"),
    images: templateImages("Artisan Bistro Concept", 6, ["#F2ECE4", "#C98A5B", "#4A3222"]),
  },
];
