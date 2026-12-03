import type { ProjectDesignSystem } from '../types/designSystem';

/**
 * Compiles a ProjectDesignSystem into valid CSS custom properties,
 * base semantic component token consumers, and tablet/mobile media-query overrides.
 * Applied dynamically inside the editor canvas, PreviewModal, and exported CSS.
 */
export function compileDesignSystemCss(ds: ProjectDesignSystem): string {
  const { colors, typography, spacing, shape, responsiveOverrides } = ds;
  const tOv = responsiveOverrides?.tablet || {};
  const mOv = responsiveOverrides?.mobile || {};

  return `/* === VisualForge Project Design System Tokens (${ds.presetName}) === */
:root {
  --vf-primary: ${colors.primary};
  --vf-secondary: ${colors.secondary};
  --vf-accent: ${colors.accent};
  --vf-bg: ${colors.background};
  --vf-surface: ${colors.surface};
  --vf-text: ${colors.text};
  --vf-text-muted: ${colors.textMuted};
  --vf-border: ${colors.border};
  --vf-success: ${colors.success};
  --vf-warning: ${colors.warning};
  --vf-error: ${colors.error};

  --vf-font-heading: ${typography.headingFont};
  --vf-font-body: ${typography.bodyFont};
  --vf-text-base: ${typography.baseFontSize};
  --vf-text-h1: ${typography.h1Size};
  --vf-text-h2: ${typography.h2Size};
  --vf-font-heading-weight: ${typography.headingWeight};
  --vf-font-body-weight: ${typography.bodyWeight};
  --vf-leading: ${typography.lineHeight};
  --vf-tracking: ${typography.letterSpacing};

  --vf-space-sm: ${spacing.sm};
  --vf-space-md: ${spacing.md};
  --vf-space-lg: ${spacing.lg};
  --vf-section-y: ${spacing.sectionPaddingY};
  --vf-container-max: ${spacing.containerMaxWidth};

  --vf-radius: ${shape.borderRadius};
  --vf-radius-card: ${shape.cardRadius};
  --vf-radius-btn: ${shape.buttonRadius};
  --vf-border-w: ${shape.borderWidth};
  --vf-shadow-sm: ${shape.shadowSm};
  --vf-shadow-md: ${shape.shadowMd};
}

:where(body) {
  background-color: var(--vf-bg);
  color: var(--vf-text);
  font-family: var(--vf-font-body);
  font-size: var(--vf-text-base);
  font-weight: var(--vf-font-body-weight);
  line-height: var(--vf-leading);
}

:where(h1, h2, h3, h4), .vf-heading {
  font-family: var(--vf-font-heading);
  font-weight: var(--vf-font-heading-weight);
  letter-spacing: var(--vf-tracking);
  color: var(--vf-text);
}

:where(h1), .vf-hero-title {
  font-size: var(--vf-text-h1);
}

:where(h2), .vf-section-title {
  font-size: var(--vf-text-h2);
}

.vf-container {
  max-width: var(--vf-container-max);
  margin-left: auto;
  margin-right: auto;
  padding-left: var(--vf-space-md);
  padding-right: var(--vf-space-md);
}

.vf-btn-primary {
  background-color: var(--vf-primary);
  color: #FFFFFF;
  border-radius: var(--vf-radius-btn);
  box-shadow: var(--vf-shadow-sm);
}

.vf-btn-secondary {
  background-color: var(--vf-surface);
  color: var(--vf-text);
  border: var(--vf-border-w) solid var(--vf-border);
  border-radius: var(--vf-radius-btn);
}

.vf-card, .vf-feature-card, .vf-pricing-card, .vf-testimonial-card, .vf-faq-item {
  background-color: var(--vf-surface);
  border: var(--vf-border-w) solid var(--vf-border);
  border-radius: var(--vf-radius-card);
  box-shadow: var(--vf-shadow-sm);
}

.vf-section, .vf-hero {
  padding-top: var(--vf-section-y);
  padding-bottom: var(--vf-section-y);
}

@media (max-width: 992px) {
  :root {
    ${tOv.containerMaxWidth ? `--vf-container-max: ${tOv.containerMaxWidth};` : ''}
    ${tOv.sectionPaddingY ? `--vf-section-y: ${tOv.sectionPaddingY};` : ''}
    ${tOv.h1Size ? `--vf-text-h1: ${tOv.h1Size};` : ''}
    ${tOv.baseFontSize ? `--vf-text-base: ${tOv.baseFontSize};` : ''}
    ${tOv.spaceLg ? `--vf-space-lg: ${tOv.spaceLg};` : ''}
  }
}

@media (max-width: 480px) {
  :root {
    ${mOv.containerMaxWidth ? `--vf-container-max: ${mOv.containerMaxWidth};` : ''}
    ${mOv.sectionPaddingY ? `--vf-section-y: ${mOv.sectionPaddingY};` : ''}
    ${mOv.h1Size ? `--vf-text-h1: ${mOv.h1Size};` : ''}
    ${mOv.baseFontSize ? `--vf-text-base: ${mOv.baseFontSize};` : ''}
    ${mOv.spaceLg ? `--vf-space-lg: ${mOv.spaceLg};` : ''}
  }
}
`;
}
