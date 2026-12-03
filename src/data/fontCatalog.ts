export interface FontOption {
  id: string;
  label: string;
  cssFamily: string;
  category: 'Sans' | 'Serif' | 'Display' | 'Mono';
  fallback: string;
  weights: string[];
  googleQuery: string;
}

export const FONT_CATALOG: FontOption[] = [
  {
    id: 'inter',
    label: 'Inter',
    cssFamily: "'Inter', system-ui, -apple-system, sans-serif",
    category: 'Sans',
    fallback: 'system-ui, -apple-system, sans-serif',
    weights: ['400', '500', '600', '700', '800'],
    googleQuery: 'Inter:wght@400;500;600;700;800',
  },
  {
    id: 'plus-jakarta',
    label: 'Plus Jakarta Sans',
    cssFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
    category: 'Sans',
    fallback: "'Inter', system-ui, sans-serif",
    weights: ['400', '500', '600', '700', '800'],
    googleQuery: 'Plus+Jakarta+Sans:wght@400;500;600;700;800',
  },
  {
    id: 'space-grotesk',
    label: 'Space Grotesk',
    cssFamily: "'Space Grotesk', system-ui, sans-serif",
    category: 'Display',
    fallback: 'system-ui, sans-serif',
    weights: ['400', '500', '600', '700'],
    googleQuery: 'Space+Grotesk:wght@400;500;600;700',
  },
  {
    id: 'dm-sans',
    label: 'DM Sans',
    cssFamily: "'DM Sans', system-ui, sans-serif",
    category: 'Sans',
    fallback: 'system-ui, sans-serif',
    weights: ['400', '500', '600', '700'],
    googleQuery: 'DM+Sans:wght@400;500;600;700',
  },
  {
    id: 'outfit',
    label: 'Outfit',
    cssFamily: "'Outfit', system-ui, sans-serif",
    category: 'Display',
    fallback: 'system-ui, sans-serif',
    weights: ['400', '500', '600', '700', '800'],
    googleQuery: 'Outfit:wght@400;500;600;700;800',
  },
  {
    id: 'sora',
    label: 'Sora',
    cssFamily: "'Sora', system-ui, sans-serif",
    category: 'Display',
    fallback: 'system-ui, sans-serif',
    weights: ['400', '500', '600', '700'],
    googleQuery: 'Sora:wght@400;500;600;700',
  },
  {
    id: 'manrope',
    label: 'Manrope',
    cssFamily: "'Manrope', system-ui, sans-serif",
    category: 'Sans',
    fallback: 'system-ui, sans-serif',
    weights: ['400', '500', '600', '700', '800'],
    googleQuery: 'Manrope:wght@400;500;600;700;800',
  },
  {
    id: 'montserrat',
    label: 'Montserrat',
    cssFamily: "'Montserrat', system-ui, sans-serif",
    category: 'Display',
    fallback: 'system-ui, sans-serif',
    weights: ['400', '500', '600', '700', '800'],
    googleQuery: 'Montserrat:wght@400;500;600;700;800',
  },
  {
    id: 'roboto',
    label: 'Roboto',
    cssFamily: "'Roboto', system-ui, sans-serif",
    category: 'Sans',
    fallback: 'system-ui, sans-serif',
    weights: ['400', '500', '700'],
    googleQuery: 'Roboto:wght@400;500;700',
  },
  {
    id: 'playfair',
    label: 'Playfair Display',
    cssFamily: "'Playfair Display', Georgia, serif",
    category: 'Serif',
    fallback: 'Georgia, serif',
    weights: ['500', '600', '700', '800'],
    googleQuery: 'Playfair+Display:wght@500;600;700;800',
  },
  {
    id: 'lora',
    label: 'Lora',
    cssFamily: "'Lora', Georgia, serif",
    category: 'Serif',
    fallback: 'Georgia, serif',
    weights: ['400', '500', '600', '700'],
    googleQuery: 'Lora:wght@400;500;600;700',
  },
  {
    id: 'fraunces',
    label: 'Fraunces',
    cssFamily: "'Fraunces', Georgia, serif",
    category: 'Serif',
    fallback: 'Georgia, serif',
    weights: ['500', '600', '700'],
    googleQuery: 'Fraunces:wght@500;600;700',
  },
  {
    id: 'jetbrains-mono',
    label: 'JetBrains Mono',
    cssFamily: "'JetBrains Mono', monospace",
    category: 'Mono',
    fallback: 'monospace',
    weights: ['400', '500', '700'],
    googleQuery: 'JetBrains+Mono:wght@400;500;700',
  },
];

export function findFontByFamily(fontCss: string): FontOption | undefined {
  const normalized = (fontCss || '').toLowerCase();
  return FONT_CATALOG.find(
    (f) => normalized.includes(f.label.toLowerCase()) || normalized === f.cssFamily.toLowerCase()
  );
}

/** Builds a deduplicated Google Fonts stylesheet URL covering selected heading and body fonts. */
export function buildGoogleFontsHref(headingFont: string, bodyFont: string): string {
  const queries = new Set<string>();
  const h = findFontByFamily(headingFont);
  const b = findFontByFamily(bodyFont);
  if (h?.googleQuery) queries.add(h.googleQuery);
  if (b?.googleQuery) queries.add(b.googleQuery);
  if (queries.size === 0) {
    queries.add('Inter:wght@400;500;600;700;800');
  }
  const familyParams = Array.from(queries)
    .map((q) => `family=${q}`)
    .join('&');
  return `https://fonts.googleapis.com/css2?${familyParams}&display=swap`;
}
