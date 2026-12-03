import type { Editor } from 'grapesjs';

export interface TemplateImportReport {
  importedComponentCount: number;
  extractedStyleBlocks: number;
  strippedScriptsCount: number;
  externalStylesheets: string[];
  warnings: string[];
}

export interface PreparedTemplate {
  innerHtml: string;
  combinedCss: string;
  bodyClasses: string[];
  bodyStyles: Record<string, string>;
  report: TemplateImportReport;
}

/**
 * Parses an inline CSS style string (e.g. "color: #fff; background: #09090D;")
 * into a key-value map suitable for GrapesJS component.addStyle().
 */
export function parseInlineStyleString(styleAttr: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!styleAttr) return result;

  // Split on semicolons outside parentheses (e.g. data URIs / gradients)
  const declarations: string[] = [];
  let current = '';
  let parenDepth = 0;
  for (let i = 0; i < styleAttr.length; i++) {
    const ch = styleAttr[i];
    if (ch === '(') parenDepth++;
    else if (ch === ')' && parenDepth > 0) parenDepth--;
    if (ch === ';' && parenDepth === 0) {
      declarations.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) declarations.push(current);

  for (const decl of declarations) {
    const colonIdx = decl.indexOf(':');
    if (colonIdx === -1) continue;
    const prop = decl.slice(0, colonIdx).trim();
    const val = decl.slice(colonIdx + 1).trim();
    if (prop && val) {
      result[prop] = val;
    }
  }
  return result;
}

/**
 * Sanitizes and normalizes template HTML + CSS into a structured representation
 * ready for GrapesJS component and stylesheet APIs, while reporting stripped
 * scripts or external resources explicitly.
 */
export function prepareTemplateForImport(
  rawHtml: string,
  rawCss: string = ''
): PreparedTemplate {
  const warnings: string[] = [];
  const extractedStyles: string[] = [];
  const externalStylesheets: string[] = [];
  let strippedScriptsCount = 0;
  let workingHtml = (rawHtml || '').trim();

  // 1. Strip unsafe <script> blocks and report explicitly
  workingHtml = workingHtml.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, () => {
    strippedScriptsCount++;
    return '';
  });
  // Also remove inline event-handler attributes (onClick, onload, etc.)
  workingHtml = workingHtml.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, () => {
    strippedScriptsCount++;
    return '';
  });
  if (strippedScriptsCount > 0) {
    warnings.push(
      `Removed ${strippedScriptsCount} inline script or event-handler attribute(s) for safe visual editing.`
    );
  }

  // 2. Extract <style> blocks so CSS rules are preserved via GrapesJS CssComposer
  workingHtml = workingHtml.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_m, cssContent: string) => {
    const trimmedCss = cssContent.trim();
    if (trimmedCss) {
      extractedStyles.push(trimmedCss);
    }
    return '';
  });

  // 3. Extract external <link rel="stylesheet" href="..."> references
  workingHtml = workingHtml.replace(/<link\b([^>]*)>/gi, (_m, attrs: string) => {
    const relMatch = attrs.match(/\brel\s*=\s*["']([^"']+)["']/i);
    const hrefMatch = attrs.match(/\bhref\s*=\s*["']([^"']+)["']/i);
    if (relMatch && relMatch[1].toLowerCase().includes('stylesheet') && hrefMatch?.[1]) {
      const href = hrefMatch[1].trim();
      if (/^https:\/\//i.test(href)) {
        externalStylesheets.push(href);
      } else {
        warnings.push(`Skipped non-HTTPS stylesheet reference "${href}".`);
      }
    }
    return '';
  });

  // 4. Unwrap <!DOCTYPE>, <html>, <head>...</head>, and capture <body> attributes
  workingHtml = workingHtml
    .replace(/<!DOCTYPE[^>]*>/gi, '')
    .replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, '')
    .replace(/<\/?html[^>]*>/gi, '')
    .trim();

  let bodyClasses: string[] = [];
  let bodyStyles: Record<string, string> = {};

  const bodyMatch = workingHtml.match(/^[\s\S]*?<body([^>]*)>([\s\S]*)<\/body>[\s\S]*$/i);
  if (bodyMatch) {
    const bodyAttrs = bodyMatch[1] || '';
    const classMatch = bodyAttrs.match(/\bclass\s*=\s*["']([^"']*)["']/i);
    const styleMatch = bodyAttrs.match(/\bstyle\s*=\s*["']([^"']*)["']/i);
    if (classMatch?.[1]) {
      bodyClasses = classMatch[1].split(/\s+/).filter(Boolean);
    }
    if (styleMatch?.[1]) {
      bodyStyles = parseInlineStyleString(styleMatch[1]);
    }
    workingHtml = (bodyMatch[2] || '').trim();
  }

  const combinedCss = [rawCss?.trim(), ...extractedStyles]
    .filter((part): part is string => Boolean(part && part.length > 0))
    .join('\n\n');

  return {
    innerHtml: workingHtml,
    combinedCss,
    bodyClasses,
    bodyStyles,
    report: {
      importedComponentCount: 0,
      extractedStyleBlocks: extractedStyles.length,
      strippedScriptsCount,
      externalStylesheets,
      warnings,
    },
  };
}

/**
 * Imports HTML and CSS into GrapesJS using its component and stylesheet APIs
 * in the proper sequence:
 *   1. Reset CssComposer & wrapper attributes.
 *   2. Parse inner HTML into editable components (which converts inline `style="..."`
 *      into `#id` CssComposer rules under `avoidInlineStyle: true`).
 *   3. Apply body classes/styles onto the wrapper component.
 *   4. Merge stylesheet CSS (`addStyle`) AFTER `setComponents` so class, body,
 *      and `@media` responsive rules are preserved alongside `#id` rules.
 */
export function importTemplateIntoGrapes(
  editor: Editor,
  rawHtml: string,
  rawCss: string = ''
): TemplateImportReport {
  const prepared = prepareTemplateForImport(rawHtml, rawCss);

  // 1. Reset wrapper and clear previous CssComposer rules BEFORE setting components
  const wrapper = editor.getWrapper();
  if (wrapper) {
    wrapper.setClass('');
    wrapper.setStyle({});
  }
  editor.setStyle('');

  // 2. Parse HTML into GrapesJS component models (generates #id rules in CssComposer)
  editor.setComponents(prepared.innerHtml);

  // 3. Apply any <body> classes or inline styles to the wrapper
  if (wrapper) {
    if (prepared.bodyClasses.length > 0) {
      wrapper.setClass(prepared.bodyClasses.join(' '));
    }
    if (Object.keys(prepared.bodyStyles).length > 0) {
      wrapper.addStyle(prepared.bodyStyles);
    }
  }

  // 4. Add stylesheet CSS (body rules, class selectors, @media rules) without wiping #id rules
  if (prepared.combinedCss) {
    editor.addStyle(prepared.combinedCss);
  }

  const importedComponentCount = editor.getComponents().length;
  const report: TemplateImportReport = {
    ...prepared.report,
    importedComponentCount,
  };

  if (report.warnings.length > 0) {
    console.warn('[VisualForge Template Import]', report.warnings.join(' | '));
  }

  return report;
}
