import type { ProjectAssetItem, DesignTokenPalette } from '../types/designSystem';

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates deterministic, offline-safe vector artwork tailored to a section's
 * title and active color palette so AI websites never depend on brittle external URLs.
 */
export function createReliableSectionVisual(
  label: string,
  colors: Partial<DesignTokenPalette> & { primary: string; accent: string; background: string; surface: string; border: string; text: string },
  variant: 'hero' | 'about' | 'portfolio' | 'feature' = 'hero'
): ProjectAssetItem {
  const safeLabel = escapeXml((label || 'Featured Showcase').slice(0, 42));
  const bg = colors.surface || '#F7F7FC';
  const primary = colors.primary || '#7047FF';
  const accent = colors.accent || '#20B8CF';
  const border = colors.border || '#DFE1EB';
  const text = colors.text || '#202236';

  const svg =
    variant === 'about'
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="620" viewBox="0 0 900 620"><rect width="900" height="620" fill="${bg}"/><rect x="54" y="54" width="792" height="512" rx="20" fill="${colors.background || '#FFFFFF'}" stroke="${border}" stroke-width="2"/><circle cx="240" cy="260" r="105" fill="${primary}" fill-opacity="0.16" stroke="${primary}" stroke-width="2"/><circle cx="310" cy="310" r="78" fill="${accent}" fill-opacity="0.16" stroke="${accent}" stroke-width="2"/><rect x="440" y="170" width="330" height="24" rx="8" fill="${text}" fill-opacity="0.88"/><rect x="440" y="216" width="260" height="16" rx="6" fill="${text}" fill-opacity="0.28"/><rect x="440" y="256" width="310" height="185" rx="14" fill="${bg}" stroke="${border}" stroke-width="1.5"/><text x="468" y="310" fill="${text}" font-family="Inter,sans-serif" font-size="20" font-weight="700">${safeLabel}</text></svg>`
      : variant === 'portfolio'
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="580" viewBox="0 0 900 580"><rect width="900" height="580" fill="${bg}"/><rect x="48" y="48" width="804" height="484" rx="18" fill="${colors.background || '#FFFFFF'}" stroke="${border}" stroke-width="2"/><rect x="92" y="96" width="360" height="340" rx="14" fill="${primary}" fill-opacity="0.12" stroke="${primary}" stroke-opacity="0.45" stroke-width="2"/><rect x="488" y="96" width="320" height="156" rx="14" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-opacity="0.45" stroke-width="2"/><rect x="488" y="280" width="320" height="156" rx="14" fill="${bg}" stroke="${border}" stroke-width="1.5"/><text x="118" y="485" fill="${text}" font-family="Inter,sans-serif" font-size="22" font-weight="700">${safeLabel}</text></svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="660" viewBox="0 0 1080 660"><rect width="1080" height="660" fill="${bg}"/><g stroke="${border}" stroke-opacity="0.6" stroke-width="1"><path d="M0 132H1080M0 264H1080M0 396H1080M0 528H1080M216 0V660M432 0V660M648 0V660M864 0V660"/></g><rect x="120" y="96" width="840" height="468" rx="22" fill="${colors.background || '#FFFFFF'}" stroke="${border}" stroke-width="2"/><circle cx="770" cy="330" r="138" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-width="2"/><rect x="176" y="156" width="180" height="28" rx="14" fill="${primary}" fill-opacity="0.18"/><rect x="176" y="212" width="380" height="32" rx="8" fill="${text}" fill-opacity="0.9"/><rect x="176" y="264" width="300" height="18" rx="6" fill="${text}" fill-opacity="0.3"/><rect x="176" y="340" width="160" height="44" rx="10" fill="${primary}"/><text x="176" y="510" fill="${text}" font-family="Inter,sans-serif" font-size="24" font-weight="700">${safeLabel}</text></svg>`;

  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return {
    id: `ai-asset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: label || 'Generated Visual',
    kind: 'image',
    category: 'Generated Visuals',
    url,
    mimeType: 'image/svg+xml',
    width: 1080,
    height: 660,
    alt: `${label || 'Generated section'} visual illustration`,
    licenseNote: 'Rebuild Generated Project Graphic (Project Owned)',
    source: 'ai-generated',
    createdAt: new Date().toISOString(),
  };
}
