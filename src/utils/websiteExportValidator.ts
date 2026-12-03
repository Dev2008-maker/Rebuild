import type {
  ProjectAssetItem,
  ProjectDesignSystem,
  ReusableComponentItem,
} from '../types/designSystem';

export type ExportFormatId =
  | 'static-html'
  | 'static-optimized'
  | 'react-vite'
  | 'source-complete';

export interface ExportValidationIssue {
  severity: 'error' | 'warning' | 'info';
  category: 'structure' | 'assets' | 'links' | 'styles' | 'routing' | 'scripts' | 'dependencies';
  pageName?: string;
  message: string;
  recommendation?: string;
}

export interface ExportValidationReport {
  isValid: boolean;
  errorsCount: number;
  warningsCount: number;
  issues: ExportValidationIssue[];
  stats: {
    pageCount: number;
    assetCount: number;
    linkCount: number;
    componentCount: number;
    hasResponsiveMediaQueries: boolean;
    usesCustomJs: boolean;
    is3D: boolean;
  };
}

export interface ValidateWebsiteInput {
  projectName: string;
  html: string;
  css: string;
  js?: string;
  pages?: Array<{ id: string; name: string; html: string }>;
  designSystem?: ProjectDesignSystem;
  reusableComponents?: ReusableComponentItem[];
  assets?: ProjectAssetItem[];
  format?: ExportFormatId;
}

export function pageNameToFilename(name: string, index: number): string {
  if (index === 0 || name.trim().toLowerCase() === 'home') {
    return 'index.html';
  }
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug || `page-${index + 1}`}.html`;
}

function collectMatches(input: string, regex: RegExp): RegExpExecArray[] {
  const results: RegExpExecArray[] = [];
  let match: RegExpExecArray | null;
  const clone = new RegExp(regex.source, regex.flags);
  while ((match = clone.exec(input)) !== null) {
    results.push(match);
  }
  return results;
}

/**
 * Validates project structure, assets, internal routing/anchor links,
 * CSS responsiveness, JS syntax, and export target dependencies.
 */
export function validateWebsiteExport(input: ValidateWebsiteInput): ExportValidationReport {
  const issues: ExportValidationIssue[] = [];
  const format = input.format || 'static-html';

  const normalizedPages =
    input.pages && input.pages.length > 0
      ? input.pages
      : [{ id: 'home', name: 'Home', html: input.html || '' }];

  const combinedAllHtml = normalizedPages.map((p) => p.html || '').join('\n');
  const combinedCss = input.css || '';
  const combinedJs = input.js || '';
  const is3D =
    combinedAllHtml.includes('vf-3d-') ||
    combinedAllHtml.includes('data-vf-3d') ||
    combinedAllHtml.includes('data-vf-mesh') ||
    combinedCss.includes('vf-3d-scene');

  // 1. Structure Checks
  if (!input.projectName || !input.projectName.trim()) {
    issues.push({
      severity: 'warning',
      category: 'structure',
      message: 'Project name is empty; export filenames will default to "visualforge-website".',
      recommendation: 'Enter a clear project name in the toolbar before exporting.',
    });
  }

  const pageFilenames = new Set<string>();
  const usedFilenames = new Set<string>();
  const resolvedPageEntries = normalizedPages.map((pg, idx) => {
    let fname = pageNameToFilename(pg.name, idx);
    if (idx > 0 && (usedFilenames.has(fname) || fname === 'index.html')) {
      const stem = fname.replace(/\.html$/, '');
      let n = 2;
      while (usedFilenames.has(`${stem}-${n}.html`)) n++;
      fname = `${stem}-${n}.html`;
    }
    usedFilenames.add(fname);
    pageFilenames.add(fname);
    return { ...pg, filename: fname };
  });

  resolvedPageEntries.forEach((pg) => {
    const content = (pg.html || '').replace(/<body[^>]*>|<\/body>/gi, '').trim();
    if (!content) {
      issues.push({
        severity: resolvedPageEntries.length === 1 ? 'error' : 'warning',
        category: 'structure',
        pageName: pg.name,
        message: `Page "${pg.name}" has empty body markup.`,
        recommendation: 'Add sections or content to avoid publishing a blank HTML document.',
      });
    }
  });

  // 2. Collect Anchor IDs & Check Assets / Links per page
  let assetCount = 0;
  let linkCount = 0;

  resolvedPageEntries.forEach((pg) => {
    const html = pg.html || '';
    const idsInPage = new Set(
      collectMatches(html, /\bid\s*=\s*["']([^"']+)["']/gi).map((m) => m[1].trim())
    );

    // Check <img> elements
    const imgTags = collectMatches(html, /<img\b([^>]*)>/gi);
    imgTags.forEach((tagMatch) => {
      assetCount += 1;
      const attrs = tagMatch[1] || '';
      const srcMatch = attrs.match(/\bsrc\s*=\s*["']([^"']*)["']/i);
      const altMatch = attrs.match(/\balt\s*=\s*["']([^"']*)["']/i);
      const src = (srcMatch?.[1] || '').trim();

      if (!src) {
        issues.push({
          severity: 'warning',
          category: 'assets',
          pageName: pg.name,
          message: `An image tag on "${pg.name}" is missing a valid src attribute.`,
          recommendation: 'Select the image and choose an asset from the Asset Library.',
        });
      } else if (src.includes('example.com') || src.includes('via.placeholder.com')) {
        issues.push({
          severity: 'warning',
          category: 'assets',
          pageName: pg.name,
          message: `Placeholder URL detected on "${pg.name}" (${src.slice(0, 48)}).`,
          recommendation: 'Replace placeholder image URLs with uploaded or curated Vector assets.',
        });
      } else if (src.startsWith('http://')) {
        issues.push({
          severity: 'warning',
          category: 'assets',
          pageName: pg.name,
          message: `Insecure HTTP image URL used on "${pg.name}" (${src.slice(0, 42)}).`,
          recommendation: 'Prefer HTTPS or local bundled assets to prevent mixed-content blocks when deployed.',
        });
      }

      if (!altMatch || !altMatch[1].trim()) {
        issues.push({
          severity: 'info',
          category: 'assets',
          pageName: pg.name,
          message: `Image on "${pg.name}" is missing descriptive alt text for accessibility.`,
        });
      }
    });

    // Check <a> links and internal routing
    const links = collectMatches(html, /<a\b[^>]*\bhref\s*=\s*["']([^"']*)["'][^>]*>/gi);
    links.forEach((m) => {
      linkCount += 1;
      const href = (m[1] || '').trim();
      if (!href || href === '#') {
        issues.push({
          severity: 'info',
          category: 'links',
          pageName: pg.name,
          message: `Placeholder "#" link found on "${pg.name}".`,
          recommendation: 'Link buttons/nav items to an existing page or section ID (e.g. #contact or about.html).',
        });
        return;
      }

      if (href.startsWith('#')) {
        const targetId = href.slice(1).trim();
        if (targetId && !idsInPage.has(targetId) && !combinedAllHtml.includes(`id="${targetId}"`)) {
          issues.push({
            severity: 'warning',
            category: 'links',
            pageName: pg.name,
            message: `Anchor link "${href}" on "${pg.name}" has no matching target element ID.`,
            recommendation: `Ensure a section has id="${targetId}" or update the link destination.`,
          });
        }
      } else if (
        href.endsWith('.html') &&
        !href.startsWith('http://') &&
        !href.startsWith('https://')
      ) {
        const normalizedHref = href.replace(/^\.?\//, '');
        if (!pageFilenames.has(normalizedHref)) {
          issues.push({
            severity: 'warning',
            category: 'routing',
            pageName: pg.name,
            message: `Internal route link "${href}" on "${pg.name}" points to a page not in this project.`,
            recommendation: `Create a page matching "${normalizedHref}" or point to an existing route.`,
          });
        }
      }
    });
  });

  // 3. CSS & Responsive Breakpoint Validation
  const hasResponsiveMediaQueries =
    combinedCss.includes('@media') || Boolean(input.designSystem?.responsiveOverrides);

  if (!hasResponsiveMediaQueries) {
    issues.push({
      severity: 'warning',
      category: 'styles',
      message: 'No responsive @media rules detected in custom CSS.',
      recommendation: 'Verify tablet/mobile breakpoint rules in Design System or Styles before deploying.',
    });
  }

  const openBraces = (combinedCss.match(/\{/g) || []).length;
  const closeBraces = (combinedCss.match(/\}/g) || []).length;
  if (openBraces !== closeBraces) {
    issues.push({
      severity: 'warning',
      category: 'styles',
      message: `Unbalanced CSS braces detected (${openBraces} opening vs ${closeBraces} closing).`,
      recommendation: 'Inspect custom CSS rules before production optimization.',
    });
  }

  // 4. JavaScript Syntax Check (parse-only, never executed)
  const usesCustomJs = Boolean(combinedJs.trim());
  if (usesCustomJs) {
    try {
      new Function(combinedJs);
    } catch (syntaxErr) {
      issues.push({
        severity: 'error',
        category: 'scripts',
        message: `JavaScript syntax error in project runtime script: ${syntaxErr instanceof Error ? syntaxErr.message : 'Invalid syntax'}.`,
        recommendation: 'Fix the JavaScript syntax error before exporting production code.',
      });
    }
  }

  // 5. Dependency & Format Notices
  if (format === 'react-vite') {
    issues.push({
      severity: 'info',
      category: 'dependencies',
      message: 'React + Vite export includes package.json with react, react-dom, vite, and @vitejs/plugin-react.',
    });
  }

  const errorsCount = issues.filter((i) => i.severity === 'error').length;
  const warningsCount = issues.filter((i) => i.severity === 'warning').length;

  return {
    isValid: errorsCount === 0,
    errorsCount,
    warningsCount,
    issues,
    stats: {
      pageCount: resolvedPageEntries.length,
      assetCount,
      linkCount,
      componentCount: input.reusableComponents?.length || 0,
      hasResponsiveMediaQueries,
      usesCustomJs,
      is3D,
    },
  };
}
