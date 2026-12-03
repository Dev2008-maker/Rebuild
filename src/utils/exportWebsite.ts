import JSZip from 'jszip';
import { VF_3D_CSS, VF_3D_RUNTIME_SCRIPT } from '../editor/three/three3dEngine.ts';
import type {
  ProjectAssetItem,
  ProjectDesignSystem,
  ReusableComponentItem,
} from '../types/designSystem.ts';
import type { WebsitePlan } from '../types/aiWebsite.ts';
import { buildGoogleFontsHref } from '../data/fontCatalog.ts';
import { compileDesignSystemCss } from './designSystemCss.ts';
import {
  pageNameToFilename,
  validateWebsiteExport,
  type ExportFormatId,
  type ExportValidationReport,
} from './websiteExportValidator.ts';

export interface WebsiteExportResult {
  success: boolean;
  error?: string;
}

/**
 * Checks if HTML or CSS contains VisualForge 3D & Motion elements.
 */
function has3DContent(html: string, css: string = ''): boolean {
  const combined = `${html} ${css}`;
  return (
    combined.includes('vf-3d-') ||
    combined.includes('data-vf-3d') ||
    combined.includes('data-vf-mesh') ||
    combined.includes('vf-cube') ||
    combined.includes('vf-sphere') ||
    combined.includes('vf-gem') ||
    combined.includes('vf-tilt') ||
    combined.includes('vf-motion-')
  );
}

/**
 * Normalizes and extracts clean inner body content from GrapesJS HTML output.
 */
export function extractCleanHtml(rawHtml: string): string {
  if (!rawHtml) return '';
  const trimmed = rawHtml.trim();
  const bodyMatch = trimmed.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  return bodyMatch ? bodyMatch[1].trim() : trimmed;
}

/**
 * Builds standalone preview HTML with inlined CSS (ideal for sandboxed iframe srcDoc or popups).
 */
export function buildStandalonePreviewHtml(
  title: string,
  rawHtml: string,
  css: string,
  js: string = '',
  designSystem?: ProjectDesignSystem
): string {
  const cleanBody = extractCleanHtml(rawHtml);
  const safeTitle = escapeHtml(title || 'Website Preview');
  const is3D = has3DContent(rawHtml, css);

  const fontHref = designSystem
    ? buildGoogleFontsHref(designSystem.typography.headingFont, designSystem.typography.bodyFont)
    : 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap';
  const tokenCss = designSystem ? `\n\n${compileDesignSystemCss(designSystem)}` : '';
  const styleSheet = `${css || ''}${tokenCss}${is3D && !css.includes('vf-3d-scene') ? `\n\n${VF_3D_CSS}` : ''}`;
  const runtimeScript = `${js || ''}${is3D && !(js || '').includes('initVisualForge3D') ? `\n\n${VF_3D_RUNTIME_SCRIPT}` : ''}`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="${fontHref}" rel="stylesheet" />
  <style>
    /* Reset base for standalone preview */
    *, *::before, *::after { box-sizing: border-box; }
    :where(html, body) {
      margin: 0;
      padding: 0;
      background-color: #FFFFFF;
      color: #18181B;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
    }
    ${styleSheet}
  </style>
</head>
<body>
${cleanBody}
${runtimeScript ? `\n  <script>\n${runtimeScript}\n  </script>` : ''}
</body>
</html>`;
}

/**
 * Builds the standalone index.html content linking to style.css and optionally script.js for ZIP export.
 */
export function buildIndexHtml(
  title: string,
  htmlBodyContent: string,
  includeScript: boolean = false,
  designSystem?: ProjectDesignSystem
): string {
  const cleanHtml = extractCleanHtml(htmlBodyContent);

  const scriptTag = includeScript
    ? '\n  <script src="script.js" defer></script>'
    : '';
  const fontHref = designSystem
    ? buildGoogleFontsHref(designSystem.typography.headingFont, designSystem.typography.bodyFont)
    : 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title || 'Rebuild Website')}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="${fontHref}" rel="stylesheet" />
  <link rel="stylesheet" href="style.css" />${scriptTag}
</head>
<body>
${cleanHtml}
</body>
</html>`;
}

export interface ExportPageItem {
  id: string;
  name: string;
  html: string;
}

export interface ExportFileEntry {
  path: string;
  content: string | Uint8Array;
  kind: 'html' | 'css' | 'js' | 'json' | 'asset' | 'doc';
  previewableText?: string;
}

export interface WebsiteExportBundle {
  format: ExportFormatId;
  zipFilename: string;
  files: ExportFileEntry[];
  validation: ExportValidationReport;
  createdPages: string[];
}

export interface GenerateWebsiteExportOptions {
  projectName: string;
  html: string;
  css: string;
  js?: string;
  pages?: ExportPageItem[];
  designSystem?: ProjectDesignSystem;
  reusableComponents?: ReusableComponentItem[];
  assets?: ProjectAssetItem[];
  aiPlan?: WebsitePlan;
  format?: ExportFormatId;
  projectDataJson?: Record<string, unknown> | null;
}

function slugifyProject(name: string): string {
  return (
    (name || 'rebuild-website')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'rebuild-website'
  );
}

function minifyCssSafe(cssText: string): string {
  return cssText
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{:;,}])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

function minifyJsSafe(jsText: string): string {
  return jsText
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('//'))
    .join('\n');
}

function minifyHtmlSafe(htmlText: string): string {
  return htmlText
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .trim();
}

function decodeDataUriAsset(
  dataUri: string,
  index: number
): { ext: string; bytes: Uint8Array; text?: string } | null {
  try {
    const svgMatch = dataUri.match(/^data:image\/svg\+xml(?:;(?:charset=)?utf-?8)?(;base64)?,([\s\S]+)$/i);
    if (svgMatch) {
      const isB64 = Boolean(svgMatch[1]);
      const decoded = isB64 ? atob(svgMatch[2]) : decodeURIComponent(svgMatch[2]);
      const enc = new TextEncoder().encode(decoded);
      return { ext: 'svg', bytes: enc, text: decoded };
    }
    const binMatch = dataUri.match(/^data:image\/(png|jpeg|jpg|webp|gif|x-icon|ico);base64,([\s\S]+)$/i);
    if (binMatch) {
      const rawExt = binMatch[1].toLowerCase() === 'jpeg' ? 'jpg' : binMatch[1].toLowerCase();
      const rawStr = atob(binMatch[2]);
      const arr = new Uint8Array(rawStr.length);
      for (let i = 0; i < rawStr.length; i++) {
        arr[i] = rawStr.charCodeAt(i);
      }
      return { ext: rawExt, bytes: arr };
    }
  } catch {
    // Fallback to keeping original URI on malformed encoding
  }
  void index;
  return null;
}

function extractInlineAssetsForPages(
  pages: Array<{ filename: string; name: string; html: string }>,
  assetPrefix: string = 'assets'
): {
  rewrittenPages: Array<{ filename: string; name: string; html: string }>;
  assetFiles: ExportFileEntry[];
} {
  const uriToPath = new Map<string, string>();
  const assetFiles: ExportFileEntry[] = [];
  let assetCounter = 1;

  const rewrittenPages = pages.map((pg) => {
    const nextHtml = pg.html.replace(
      /(src|href)\s*=\s*(["'])(data:image\/[^"']+)\2/gi,
      (_full, attr, quote, uri) => {
        let targetRel = uriToPath.get(uri);
        if (!targetRel) {
          const decoded = decodeDataUriAsset(uri, assetCounter);
          if (!decoded) return _full;
          const filename = `asset-${assetCounter++}.${decoded.ext}`;
          targetRel = `${assetPrefix}/${filename}`;
          uriToPath.set(uri, targetRel);
          assetFiles.push({
            path: targetRel,
            content: decoded.bytes,
            kind: 'asset',
            previewableText: decoded.text,
          });
        }
        return `${attr}=${quote}${targetRel}${quote}`;
      }
    );
    return { ...pg, html: nextHtml };
  });

  return { rewrittenPages, assetFiles };
}

function toReactComponentName(rawName: string, index: number): string {
  const cleaned = rawName.replace(/[^a-zA-Z0-9]/g, '');
  if (!cleaned || /^[0-9]/.test(cleaned)) {
    return `ComponentBlock${index + 1}`;
  }
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

/**
 * Generates a validated, structured export bundle supporting:
 * - static-html (HTML/CSS/JS + assets)
 * - static-optimized (minified assets + sitemap/robots)
 * - react-vite (runnable React 19 + Vite project)
 * - source-complete (static + React source + serialized VisualForge project manifest)
 */
export function generateWebsiteExportBundle(
  options: GenerateWebsiteExportOptions
): WebsiteExportBundle {
  const format: ExportFormatId = options.format || 'static-html';
  const safeSlug = slugifyProject(options.projectName);
  const validation = validateWebsiteExport({
    projectName: options.projectName,
    html: options.html,
    css: options.css,
    js: options.js,
    pages: options.pages,
    designSystem: options.designSystem,
    reusableComponents: options.reusableComponents,
    assets: options.assets,
    format,
  });

  const rawPages =
    options.pages && options.pages.length > 0
      ? options.pages
      : [{ id: 'home', name: 'Home', html: options.html || '' }];

  const usedFilenames = new Set<string>();
  const resolvedPages = rawPages.map((p, index) => {
    let filename = pageNameToFilename(p.name, index);
    if (index > 0 && (usedFilenames.has(filename) || filename === 'index.html')) {
      const stem = filename.replace(/\.html$/, '');
      let n = 2;
      while (usedFilenames.has(`${stem}-${n}.html`)) n++;
      filename = `${stem}-${n}.html`;
    }
    usedFilenames.add(filename);
    const bodyContent = p.html && p.html.trim().length > 0 ? p.html : options.html;
    return {
      filename,
      name: p.name || `Page ${index + 1}`,
      html: extractCleanHtml(bodyContent),
    };
  });

  const pagesHtmlJoined = resolvedPages.map((p) => p.html).join(' ');
  const is3D = has3DContent(`${options.html} ${pagesHtmlJoined}`, options.css);

  const designCss = options.designSystem ? compileDesignSystemCss(options.designSystem) : '';
  const baseReset = `/* Base reset and typography */
*, *::before, *::after { box-sizing: border-box; }
:where(html, body) {
  margin: 0;
  padding: 0;
  background-color: #FFFFFF;
  color: #18181B;
  font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}
`;

  let combinedCss = `${baseReset}\n${designCss}\n${options.css || ''}`;
  if (is3D && !combinedCss.includes('vf-3d-scene')) {
    combinedCss += `\n\n${VF_3D_CSS}`;
  }

  let combinedJs = options.js || '';
  if (is3D && !combinedJs.includes('initVisualForge3D')) {
    combinedJs = (combinedJs ? `${combinedJs}\n\n` : '') + VF_3D_RUNTIME_SCRIPT;
  }
  const hasJs = combinedJs.trim().length > 0;

  const files: ExportFileEntry[] = [];
  const prefixStatic = format === 'source-complete' ? 'static/' : '';
  const { rewrittenPages, assetFiles } = extractInlineAssetsForPages(
    resolvedPages,
    format === 'react-vite' ? 'assets' : `${prefixStatic}assets`.replace(/^\/+/, '')
  );

  // Rewrite page asset references inside HTML to clean relative path for static HTML
  const normalizeStaticImgSrc = (htmlText: string) =>
    format === 'source-complete'
      ? htmlText.replace(/(src|href)=(["'])static\/assets\//gi, '$1=$2assets/')
      : htmlText;

  // --- A) Static HTML / Optimized Production Files ---
  if (format === 'static-html' || format === 'static-optimized' || format === 'source-complete') {
    const isMinified = format === 'static-optimized';
    const cssOut = isMinified ? minifyCssSafe(combinedCss) : combinedCss;
    const jsOut = isMinified && hasJs ? minifyJsSafe(combinedJs) : combinedJs.trim();

    rewrittenPages.forEach((pg) => {
      const cleanPgHtml = normalizeStaticImgSrc(pg.html);
      const rawDoc = buildIndexHtml(
        pg.filename === 'index.html'
          ? options.projectName || 'Rebuild Website'
          : `${options.projectName || 'Rebuild'} — ${pg.name}`,
        cleanPgHtml,
        hasJs,
        options.designSystem
      );
      const finalDoc = isMinified ? minifyHtmlSafe(rawDoc) : rawDoc;
      files.push({
        path: `${prefixStatic}${pg.filename}`,
        content: finalDoc,
        kind: 'html',
        previewableText: finalDoc,
      });
    });

    files.push({
      path: `${prefixStatic}style.css`,
      content: cssOut,
      kind: 'css',
      previewableText: cssOut,
    });

    if (hasJs) {
      files.push({
        path: `${prefixStatic}script.js`,
        content: jsOut,
        kind: 'js',
        previewableText: jsOut,
      });
    }

    // Export Reusable Components as reference partials
    if (options.reusableComponents && options.reusableComponents.length > 0) {
      options.reusableComponents.forEach((rc, i) => {
        const compSlug = slugifyProject(rc.name || `component-${i + 1}`);
        files.push({
          path: `${prefixStatic}components/${compSlug}.html`,
          content: rc.html,
          kind: 'html',
          previewableText: rc.html,
        });
      });
    }

    assetFiles.forEach((af) => files.push(af));

    if (isMinified) {
      const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rewrittenPages
        .map((p) => `  <url><loc>./${p.filename}</loc></url>`)
        .join('\n')}\n</urlset>`;
      files.push({
        path: `${prefixStatic}sitemap.xml`,
        content: sitemapXml,
        kind: 'doc',
        previewableText: sitemapXml,
      });
      const robotsTxt = 'User-agent: *\nAllow: /\n';
      files.push({
        path: `${prefixStatic}robots.txt`,
        content: robotsTxt,
        kind: 'doc',
        previewableText: robotsTxt,
      });
    }
  }

  // --- B) React + Vite Website Project Files ---
  if (format === 'react-vite' || format === 'source-complete') {
    const reactPrefix = format === 'source-complete' ? 'react-app/' : '';
    const fontHref = options.designSystem
      ? buildGoogleFontsHref(
          options.designSystem.typography.headingFont,
          options.designSystem.typography.bodyFont
        )
      : 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap';

    const pkgJson = JSON.stringify(
      {
        name: safeSlug,
        private: true,
        version: '1.0.0',
        type: 'module',
        scripts: {
          dev: 'vite',
          build: 'vite build',
          preview: 'vite preview',
        },
        dependencies: {
          react: '^19.0.0',
          'react-dom': '^19.0.0',
        },
        devDependencies: {
          '@vitejs/plugin-react': '^4.3.4',
          vite: '^6.0.0',
        },
      },
      null,
      2
    );

    const viteConfigJs = `import { defineConfig } from 'vite';\nimport react from '@vitejs/plugin-react';\n\nexport default defineConfig({\n  plugins: [react()],\n});\n`;

    const indexHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(options.projectName || 'Rebuild React Website')}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="${fontHref}" rel="stylesheet" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
`;

    const mainJsx = `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/design-tokens.css';
import './styles/site.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
`;

    const pagesDataJs = `export const SITE_PAGES = ${JSON.stringify(
      rewrittenPages.map((p) => ({
        filename: p.filename,
        slug: p.filename === 'index.html' ? '' : p.filename.replace(/\.html$/, ''),
        name: p.name,
        html: p.html.replace(/(src|href)=(["'])assets\//gi, '$1=$2./assets/'),
      })),
      null,
      2
    )};
`;

    const reusableCompDecls = (options.reusableComponents || [])
      .map((rc, idx) => {
        const compName = toReactComponentName(rc.name, idx);
        return `export function ${compName}() {\n  return <div dangerouslySetInnerHTML={{ __html: ${JSON.stringify(rc.html)} }} />;\n}`;
      })
      .join('\n\n');

    const appJsx = `import { useEffect, useState } from 'react';
import { SITE_PAGES } from './data/pages';

function resolveSlugFromHash() {
  const hash = (window.location.hash || '').replace(/^#\\/?/, '').trim();
  const match = SITE_PAGES.find((p) => p.slug === hash || p.filename === hash);
  return match ? match.filename : SITE_PAGES[0]?.filename || 'index.html';
}

export default function App() {
  const [activeFile, setActiveFile] = useState(resolveSlugFromHash);

  useEffect(() => {
    const onHash = () => setActiveFile(resolveSlugFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const currentPage = SITE_PAGES.find((p) => p.filename === activeFile) || SITE_PAGES[0];

  const handleLinkClick = (e) => {
    const anchor = e.target.closest('a');
    if (!anchor) return;
    const href = (anchor.getAttribute('href') || '').trim();
    if (href.endsWith('.html') && !href.startsWith('http')) {
      const normalized = href.replace(/^\\.\\//, '');
      const matched = SITE_PAGES.find((p) => p.filename === normalized);
      if (matched) {
        e.preventDefault();
        window.location.hash = matched.slug ? '#/' + matched.slug : '#/';
        setActiveFile(matched.filename);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  return (
    <div onClick={handleLinkClick}>
      <div dangerouslySetInnerHTML={{ __html: currentPage?.html || '' }} />
    </div>
  );
}
`;

    files.push(
      { path: `${reactPrefix}package.json`, content: pkgJson, kind: 'json', previewableText: pkgJson },
      { path: `${reactPrefix}vite.config.js`, content: viteConfigJs, kind: 'js', previewableText: viteConfigJs },
      { path: `${reactPrefix}index.html`, content: indexHtml, kind: 'html', previewableText: indexHtml },
      { path: `${reactPrefix}src/main.jsx`, content: mainJsx, kind: 'js', previewableText: mainJsx },
      { path: `${reactPrefix}src/App.jsx`, content: appJsx, kind: 'js', previewableText: appJsx },
      { path: `${reactPrefix}src/data/pages.js`, content: pagesDataJs, kind: 'js', previewableText: pagesDataJs },
      {
        path: `${reactPrefix}src/styles/design-tokens.css`,
        content: designCss || '/* Default tokens */\n',
        kind: 'css',
        previewableText: designCss || '/* Default tokens */\n',
      },
      {
        path: `${reactPrefix}src/styles/site.css`,
        content: baseReset + '\n' + (options.css || '') + (is3D ? `\n${VF_3D_CSS}` : ''),
        kind: 'css',
        previewableText: baseReset + '\n' + (options.css || ''),
      }
    );

    if (reusableCompDecls) {
      files.push({
        path: `${reactPrefix}src/components/ReusableBlocks.jsx`,
        content: reusableCompDecls,
        kind: 'js',
        previewableText: reusableCompDecls,
      });
    }

    if (format === 'react-vite') {
      assetFiles.forEach((af) => {
        files.push({
          ...af,
          path: `public/${af.path.replace(/^static\//, '')}`,
        });
      });
    }
  }

  // --- C) Project Manifest in Complete Source ---
  if (format === 'source-complete') {
    const manifestJson = JSON.stringify(
      {
        name: options.projectName,
        exportedAt: new Date().toISOString(),
        pages: rewrittenPages.map((p) => ({ name: p.name, filename: p.filename })),
        designSystem: options.designSystem,
        reusableComponents: options.reusableComponents || [],
        assets: (options.assets || []).map((a) => ({
          id: a.id,
          name: a.name,
          kind: a.kind,
          category: a.category,
          alt: a.alt,
          licenseNote: a.licenseNote,
        })),
        aiPlan: options.aiPlan,
        projectData: options.projectDataJson || undefined,
      },
      null,
      2
    );
    files.push({
      path: 'visualforge.project.json',
      content: manifestJson,
      kind: 'json',
      previewableText: manifestJson,
    });
  }

  // --- D) README ---
  const readmeContent = `# ${options.projectName || 'Rebuild Website'}

Exported cleanly via **Rebuild Production Export Engine** (${format}).

## Included Pages (${rewrittenPages.length})
${rewrittenPages.map((p) => `- \`${p.filename}\` (${p.name})`).join('\n')}

## Validation Summary
- Errors: ${validation.errorsCount}
- Warnings: ${validation.warningsCount}
- Bundled Assets: ${assetFiles.length} extracted media/vector files

${
  format === 'react-vite' || format === 'source-complete'
    ? `## Running the React + Vite Project\n\`\`\`bash\n${format === 'source-complete' ? 'cd react-app\n' : ''}npm install\nnpm run dev\n# For production dist:\nnpm run build\n\`\`\`\n`
    : `## Viewing & Serving the Static Website\nOpen \`index.html\` directly or run:\n\`\`\`bash\nnpx serve .\n\`\`\`\n`
}`;

  files.push({
    path: 'README.md',
    content: readmeContent,
    kind: 'doc',
    previewableText: readmeContent,
  });

  return {
    format,
    zipFilename: `${safeSlug}-${format}.zip`,
    files,
    validation,
    createdPages: rewrittenPages.map((p) => p.filename),
  };
}

/**
 * Packages generated export files into a compressed ZIP and downloads it in browser.
 */
export async function downloadWebsiteExportBundle(bundle: WebsiteExportBundle): Promise<void> {
  const zip = new JSZip();
  bundle.files.forEach((f) => {
    zip.file(f.path, f.content);
  });

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = bundle.zipFilename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Legacy helper maintained for backwards compatibility — delegates to generateWebsiteExportBundle().
 */
export async function exportWebsiteZip(
  projectName: string,
  html: string,
  css: string,
  js: string = '',
  pages?: ExportPageItem[],
  designSystem?: ProjectDesignSystem
): Promise<void> {
  const bundle = generateWebsiteExportBundle({
    projectName,
    html,
    css,
    js,
    pages,
    designSystem,
    format: 'static-html',
  });
  await downloadWebsiteExportBundle(bundle);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
