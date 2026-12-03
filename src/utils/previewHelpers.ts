import { VF_3D_CSS, VF_3D_RUNTIME_SCRIPT } from '../editor/three/three3dEngine';
import { prepareTemplateForImport } from '../editor/templateImporter';

/**
 * Checks whether an HTML string contains VisualForge 3D & Motion elements.
 */
export function hasThreeDContent(html?: string): boolean {
  if (!html) return false;
  return (
    html.includes('vf-3d-') ||
    html.includes('data-vf-3d') ||
    html.includes('data-vf-mesh') ||
    html.includes('vf-3d-tilt-card')
  );
}

/**
 * Builds a self-contained HTML document for sandboxed iframe previews using
 * the same sanitization and CSS-extraction pipeline as GrapesJS template import.
 */
export function buildWebsitePreviewDoc(
  html: string,
  css?: string,
  includeRuntimeScript = false
): string {
  const prepared = prepareTemplateForImport(html, css || '');
  const needs3D = hasThreeDContent(prepared.innerHtml);
  const threeCss = needs3D ? VF_3D_CSS : '';
  const threeScript =
    needs3D && includeRuntimeScript ? `<script>${VF_3D_RUNTIME_SCRIPT}</script>` : '';

  const externalLinks = prepared.report.externalStylesheets
    .map((href) => `<link rel="stylesheet" href="${href.replace(/"/g, '&quot;')}" />`)
    .join('\n  ');

  const bodyClassAttr =
    prepared.bodyClasses.length > 0
      ? ` class="${prepared.bodyClasses.join(' ').replace(/"/g, '&quot;')}"`
      : '';

  const bodyStyleEntries = Object.entries(prepared.bodyStyles)
    .map(([k, v]) => `${k}: ${v}`)
    .join('; ');
  const bodyStyleAttr = bodyStyleEntries
    ? ` style="${bodyStyleEntries.replace(/"/g, '&quot;')}"`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet" />
  ${externalLinks}
  <style>
    :where(*, *::before, *::after) { box-sizing: border-box; }
    :where(html, body) {
      margin: 0;
      padding: 0;
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      color: #171717;
      background: #FFFFFF;
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
      overflow-x: hidden;
    }
    :where(h1, h2, h3, h4, h5, h6) { font-family: inherit; color: inherit; }
    ${threeCss}
    ${prepared.combinedCss}
  </style>
</head>
<body${bodyClassAttr}${bodyStyleAttr}>
  ${prepared.innerHtml}
  ${threeScript}
</body>
</html>`;
}
