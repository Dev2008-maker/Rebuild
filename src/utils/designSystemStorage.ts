import type {
  ProjectAssetItem,
  ReusableComponentItem,
  ThemePreset,
} from '../types/designSystem';

const CUSTOM_PRESETS_KEY = 'vf_custom_design_presets_v1';
const REUSABLE_COMPONENTS_KEY = 'vf_reusable_components_v1';
const ASSET_LIBRARY_KEY = 'vf_asset_library_v1';

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function encodeSvgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Curated offline-reliable built-in assets (SVG visuals, UI icons, sample video poster/clip references). */
export const DEFAULT_PROJECT_ASSETS: ProjectAssetItem[] = [
  {
    id: 'asset-curated-studio-grid',
    name: 'Abstract Architectural Grid',
    kind: 'image',
    category: 'Abstract',
    url: encodeSvgDataUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640"><rect width="960" height="640" fill="#181B2C"/><g stroke="#323759" stroke-width="1.5"><path d="M0 160H960M0 320H960M0 480H960M240 0V640M480 0V640M720 0V640"/></g><rect x="240" y="160" width="240" height="320" rx="18" fill="#7047FF" fill-opacity="0.24" stroke="#9475FF" stroke-width="2"/><circle cx="600" cy="320" r="110" fill="#20B8CF" fill-opacity="0.18" stroke="#36C8D8" stroke-width="2"/><text x="275" y="210" fill="#F5F5FC" font-family="Inter,sans-serif" font-size="22" font-weight="700">Visual System 01</text></svg>`
    ),
    mimeType: 'image/svg+xml',
    width: 960,
    height: 640,
    alt: 'Abstract geometric grid graphic in violet and cyan',
    licenseNote: 'Built-in Rebuild Vector Graphic (MIT/CC0)',
    source: 'curated',
    createdAt: '2026-10-01T00:00:00.000Z',
  },
  {
    id: 'asset-curated-workspace-mockup',
    name: 'Product Analytics Card Scene',
    kind: 'image',
    category: 'Product UI',
    url: encodeSvgDataUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640"><rect width="960" height="640" fill="#EEF1F6"/><rect x="96" y="72" width="768" height="496" rx="22" fill="#FFFFFF" stroke="#DFE1EB" stroke-width="2"/><rect x="136" y="116" width="220" height="22" rx="11" fill="#E8E4FF"/><rect x="136" y="156" width="420" height="32" rx="8" fill="#202236"/><rect x="136" y="220" width="212" height="150" rx="14" fill="#F7F7FC" stroke="#DFE1EB"/><rect x="374" y="220" width="212" height="150" rx="14" fill="#F7F7FC" stroke="#DFE1EB"/><rect x="612" y="220" width="212" height="150" rx="14" fill="#F7F7FC" stroke="#DFE1EB"/><rect x="136" y="400" width="688" height="128" rx="14" fill="#F4FBF9" stroke="#C5EAEF"/></svg>`
    ),
    mimeType: 'image/svg+xml',
    width: 960,
    height: 640,
    alt: 'Product analytics dashboard card wireframe illustration',
    licenseNote: 'Built-in Rebuild Vector Graphic (MIT/CC0)',
    source: 'curated',
    createdAt: '2026-10-01T00:00:00.000Z',
  },
  {
    id: 'asset-curated-editorial-portrait',
    name: 'Editorial Studio Frame',
    kind: 'image',
    category: 'Editorial',
    url: encodeSvgDataUri(
      `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="#F5F2EA"/><rect x="72" y="64" width="656" height="472" rx="8" fill="#FFFFFF" stroke="#E2DCD0" stroke-width="2"/><circle cx="280" cy="280" r="110" fill="#9A4423" fill-opacity="0.14"/><rect x="430" y="180" width="230" height="18" rx="4" fill="#1C1917"/><rect x="430" y="218" width="180" height="14" rx="4" fill="#78716C"/><rect x="430" y="258" width="210" height="140" rx="6" fill="#FAF8F4" stroke="#E5DFD5"/></svg>`
    ),
    mimeType: 'image/svg+xml',
    width: 800,
    height: 600,
    alt: 'Warm editorial publication studio composition',
    licenseNote: 'Built-in Rebuild Vector Graphic (MIT/CC0)',
    source: 'curated',
    createdAt: '2026-10-01T00:00:00.000Z',
  },
  {
    id: 'asset-icon-spark',
    name: 'Lightning Feature Icon',
    kind: 'icon',
    category: 'Icons',
    url: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    mimeType: 'image/svg+xml',
    alt: 'Lightning bolt icon',
    licenseNote: 'Built-in UI Stroke Icon (MIT)',
    source: 'curated',
    createdAt: '2026-10-01T00:00:00.000Z',
  },
  {
    id: 'asset-icon-shield',
    name: 'Security Shield Icon',
    kind: 'icon',
    category: 'Icons',
    url: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    mimeType: 'image/svg+xml',
    alt: 'Security shield icon',
    licenseNote: 'Built-in UI Stroke Icon (MIT)',
    source: 'curated',
    createdAt: '2026-10-01T00:00:00.000Z',
  },
  {
    id: 'asset-icon-layers',
    name: 'System Layers Icon',
    kind: 'icon',
    category: 'Icons',
    url: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
    mimeType: 'image/svg+xml',
    alt: 'Layered blocks icon',
    licenseNote: 'Built-in UI Stroke Icon (MIT)',
    source: 'curated',
    createdAt: '2026-10-01T00:00:00.000Z',
  },
  {
    id: 'asset-video-placeholder',
    name: 'Interactive Product Demo Embed',
    kind: 'video',
    category: 'Videos',
    url: 'https://www.youtube.com/embed/aqz-KE-bpKQ',
    alt: 'Sample open movie video embed (Blender Foundation CC-BY)',
    licenseNote: 'Blender Foundation Open Movie Demo (CC-BY 3.0)',
    source: 'curated',
    createdAt: '2026-10-01T00:00:00.000Z',
  },
];

// --- Custom Theme Presets ---
export function loadCustomPresets(): ThemePreset[] {
  return safeParse<ThemePreset[]>(localStorage.getItem(CUSTOM_PRESETS_KEY), []);
}

export function saveCustomPreset(preset: ThemePreset): ThemePreset[] {
  const existing = loadCustomPresets().filter((p) => p.id !== preset.id);
  const next = [{ ...preset, isCustom: true }, ...existing];
  localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(next));
  return next;
}

export function deleteCustomPreset(presetId: string): ThemePreset[] {
  const next = loadCustomPresets().filter((p) => p.id !== presetId);
  localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(next));
  return next;
}

// --- Reusable Components Library ---
export function loadReusableComponents(): ReusableComponentItem[] {
  return safeParse<ReusableComponentItem[]>(localStorage.getItem(REUSABLE_COMPONENTS_KEY), []);
}

export function saveReusableComponent(item: ReusableComponentItem): ReusableComponentItem[] {
  const existing = loadReusableComponents().filter((c) => c.id !== item.id);
  const next = [item, ...existing];
  localStorage.setItem(REUSABLE_COMPONENTS_KEY, JSON.stringify(next));
  return next;
}

export function deleteReusableComponent(id: string): ReusableComponentItem[] {
  const next = loadReusableComponents().filter((c) => c.id !== id);
  localStorage.setItem(REUSABLE_COMPONENTS_KEY, JSON.stringify(next));
  return next;
}

// --- Project Asset Library ---
export function loadAssetLibrary(): ProjectAssetItem[] {
  const stored = safeParse<ProjectAssetItem[] | null>(localStorage.getItem(ASSET_LIBRARY_KEY), null);
  if (stored && stored.length > 0) return stored;
  localStorage.setItem(ASSET_LIBRARY_KEY, JSON.stringify(DEFAULT_PROJECT_ASSETS));
  return DEFAULT_PROJECT_ASSETS;
}

export function persistAssetLibrary(items: ProjectAssetItem[]): ProjectAssetItem[] {
  localStorage.setItem(ASSET_LIBRARY_KEY, JSON.stringify(items));
  return items;
}

export function addAssetToLibrary(item: ProjectAssetItem): ProjectAssetItem[] {
  const current = loadAssetLibrary().filter((a) => a.id !== item.id);
  return persistAssetLibrary([item, ...current]);
}

export function updateAssetInLibrary(
  id: string,
  patch: Partial<ProjectAssetItem>
): ProjectAssetItem[] {
  const next = loadAssetLibrary().map((a) => (a.id === id ? { ...a, ...patch } : a));
  return persistAssetLibrary(next);
}

export function deleteAssetFromLibrary(id: string): ProjectAssetItem[] {
  const next = loadAssetLibrary().filter((a) => a.id !== id);
  return persistAssetLibrary(next);
}

/**
 * Optimizes uploaded raster images on-device via canvas downscaling (max 1440px)
 * and quality compression to preserve fast editor & localStorage performance.
 */
export async function optimizeUploadedImage(
  file: File,
  maxWidth: number = 1440,
  quality: number = 0.85
): Promise<{ dataUrl: string; width?: number; height?: number; sizeBytes: number; mimeType: string }> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  // SVGs stay untouched as vector data URLs
  if (file.type === 'image/svg+xml') {
    return { dataUrl: rawDataUrl, sizeBytes: file.size, mimeType: file.type };
  }

  return await new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const origW = img.naturalWidth || img.width;
        const origH = img.naturalHeight || img.height;
        const scale = origW > maxWidth ? maxWidth / origW : 1;
        const targetW = Math.max(1, Math.round(origW * scale));
        const targetH = Math.max(1, Math.round(origH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ dataUrl: rawDataUrl, width: origW, height: origH, sizeBytes: file.size, mimeType: file.type });
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const targetMime = file.type === 'image/png' ? 'image/png' : 'image/webp';
        const optimizedUrl = canvas.toDataURL(targetMime, quality);
        const finalUrl = optimizedUrl.length < rawDataUrl.length ? optimizedUrl : rawDataUrl;
        const approxBytes = Math.round((finalUrl.length * 3) / 4);
        resolve({
          dataUrl: finalUrl,
          width: targetW,
          height: targetH,
          sizeBytes: approxBytes,
          mimeType: finalUrl === optimizedUrl ? targetMime : file.type,
        });
      } catch {
        resolve({ dataUrl: rawDataUrl, sizeBytes: file.size, mimeType: file.type });
      }
    };
    img.onerror = () => resolve({ dataUrl: rawDataUrl, sizeBytes: file.size, mimeType: file.type });
    img.src = rawDataUrl;
  });
}
