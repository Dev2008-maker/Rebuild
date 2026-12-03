import type { ComponentStyles } from '../../types/componentModel';

/** Parse CSS measurement strings like '16px', '16', '1.5rem' to a numeric value */
export function parsePixelValue(val?: string | number): number | string | undefined {
  if (val === undefined || val === null || val === '') return undefined;
  if (typeof val === 'number') return val;
  const str = String(val).trim();
  if (str.endsWith('%')) return str; // percentage strings are valid in React Native
  if (str === 'auto') return 'auto';
  const num = parseFloat(str);
  return isNaN(num) ? undefined : num;
}

/** Parses CSS 1-4 value shorthand like "12px 16px" or "0 16px 12px 16px" */
function parseShorthandSpacing(shorthand?: string): {
  top?: number | string;
  right?: number | string;
  bottom?: number | string;
  left?: number | string;
  vertical?: number | string;
  horizontal?: number | string;
} {
  if (!shorthand) return {};
  const parts = shorthand.trim().split(/\s+/).map(parsePixelValue).filter((p) => p !== undefined);

  if (parts.length === 1) {
    return {
      top: parts[0],
      right: parts[0],
      bottom: parts[0],
      left: parts[0],
    };
  }
  if (parts.length === 2) {
    return {
      vertical: parts[0],
      horizontal: parts[1],
    };
  }
  if (parts.length === 3) {
    return {
      top: parts[0],
      horizontal: parts[1],
      bottom: parts[2],
    };
  }
  if (parts.length >= 4) {
    return {
      top: parts[0],
      right: parts[1],
      bottom: parts[2],
      left: parts[3],
    };
  }
  return {};
}

/**
 * Converts VisualForge ComponentStyles to a React Native compatible style object.
 */
export function convertStylesToReactNative(styles: ComponentStyles): Record<string, unknown> {
  const rn: Record<string, unknown> = {};

  if (styles.backgroundColor) {
    rn.backgroundColor = styles.backgroundColor;
  }
  if (styles.color) {
    rn.color = styles.color;
  }
  if (styles.fontSize) {
    const fs = parsePixelValue(styles.fontSize);
    if (typeof fs === 'number') rn.fontSize = fs;
  }
  if (styles.fontWeight) {
    rn.fontWeight = String(styles.fontWeight);
  }
  if (styles.textAlign) {
    rn.textAlign = styles.textAlign;
  }
  if (styles.borderRadius) {
    const br = parsePixelValue(styles.borderRadius);
    if (typeof br === 'number') rn.borderRadius = br;
  }
  if (styles.borderColor) {
    rn.borderColor = styles.borderColor;
  }
  if (styles.borderWidth) {
    const bw = parsePixelValue(styles.borderWidth);
    if (typeof bw === 'number') rn.borderWidth = bw;
  }
  if (styles.minHeight) {
    const mh = parsePixelValue(styles.minHeight);
    if (mh !== undefined) rn.minHeight = mh;
  }
  if (styles.height) {
    const h = parsePixelValue(styles.height);
    if (h !== undefined) rn.height = h;
  }
  if (styles.width) {
    const w = parsePixelValue(styles.width);
    if (w !== undefined) rn.width = w;
  }

  // Padding
  if (styles.padding) {
    const p = parseShorthandSpacing(styles.padding);
    if (p.vertical !== undefined) rn.paddingVertical = p.vertical;
    if (p.horizontal !== undefined) rn.paddingHorizontal = p.horizontal;
    if (p.top !== undefined && p.vertical === undefined) rn.paddingTop = p.top;
    if (p.bottom !== undefined && p.vertical === undefined) rn.paddingBottom = p.bottom;
    if (p.left !== undefined && p.horizontal === undefined) rn.paddingLeft = p.left;
    if (p.right !== undefined && p.horizontal === undefined) rn.paddingRight = p.right;
  }

  // Margin
  if (styles.margin) {
    const m = parseShorthandSpacing(styles.margin);
    if (m.vertical !== undefined) rn.marginVertical = m.vertical;
    if (m.horizontal !== undefined) rn.marginHorizontal = m.horizontal;
    if (m.top !== undefined && m.vertical === undefined) rn.marginTop = m.top;
    if (m.bottom !== undefined && m.vertical === undefined) rn.marginBottom = m.bottom;
    if (m.left !== undefined && m.horizontal === undefined) rn.marginLeft = m.left;
    if (m.right !== undefined && m.horizontal === undefined) rn.marginRight = m.right;
  }

  // Border bottom custom handling
  if (styles.borderBottom) {
    rn.borderBottomWidth = 1;
    rn.borderBottomColor = styles.borderColor || '#E4E4E7';
  }

  // Typography additions
  if (styles.lineHeight) {
    const lh = parsePixelValue(styles.lineHeight);
    if (typeof lh === 'number') rn.lineHeight = lh;
  }
  if (styles.letterSpacing) {
    const ls = parsePixelValue(styles.letterSpacing);
    if (typeof ls === 'number') rn.letterSpacing = ls;
  }
  if (styles.opacity) {
    const op = parseFloat(styles.opacity);
    if (!isNaN(op)) rn.opacity = Math.max(0, Math.min(1, op));
  }

  // Layout & Flexbox additions
  if (styles.flexDirection) {
    rn.flexDirection = styles.flexDirection;
  }
  if (styles.justifyContent) {
    rn.justifyContent = styles.justifyContent;
  }
  if (styles.alignItems) {
    rn.alignItems = styles.alignItems;
  }
  if (styles.gap) {
    const g = parsePixelValue(styles.gap);
    if (typeof g === 'number') rn.gap = g;
  }
  if (styles.display === 'none') {
    rn.display = 'none';
  }

  return rn;
}

/**
 * Formats a style object into a valid JavaScript / TypeScript code string for StyleSheet.create.
 */
export function formatStyleSheetObject(styleObj: Record<string, unknown>, indent = '    '): string {
  const entries = Object.entries(styleObj);
  if (entries.length === 0) return '{}';

  const lines = entries.map(([key, val]) => {
    let formattedVal: string;
    if (typeof val === 'string') {
      formattedVal = `'${val.replace(/'/g, "\\'")}'`;
    } else if (typeof val === 'number') {
      formattedVal = String(val);
    } else {
      formattedVal = JSON.stringify(val);
    }
    return `${indent}  ${key}: ${formattedVal},`;
  });

  return `{\n${lines.join('\n')}\n${indent}}`;
}
