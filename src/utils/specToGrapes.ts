import type { WebsiteSpec, SectionSpec } from '../types/aiWebsite.ts';
import type { ProjectAssetItem, ProjectDesignSystem } from '../types/designSystem.ts';
import { DEFAULT_DESIGN_SYSTEM } from '../data/themePresets.ts';
import { compileDesignSystemCss } from './designSystemCss.ts';
import { createReliableSectionVisual } from './aiAssetResolver.ts';
import { VF_3D_CSS } from '../editor/three/three3dEngine.ts';

function escapeHtml(text: string): string {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function sanitizeUrl(url?: string): string {
  if (!url) return '#';
  const trimmed = url.trim();
  if (
    trimmed.startsWith('#') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('data:image/') ||
    trimmed.endsWith('.html')
  ) {
    return trimmed;
  }
  return '#';
}

function renderThreeDVisual(objType: string, colors: WebsiteSpec['colors']): string {
  if (objType === 'torus') {
    return `
      <div class="vf-3d-scene" data-vf-3d="torus">
        <canvas class="vf-3d-canvas" data-vf-mesh="torus" data-vf-color="${colors.primary}" data-vf-accent="${colors.accent}" width="440" height="360"></canvas>
      </div>`;
  }
  if (objType === 'particles') {
    return `
      <div class="vf-3d-scene" data-vf-3d="particles">
        <canvas class="vf-3d-canvas" data-vf-mesh="particles" data-vf-color="${colors.primary}" data-vf-accent="${colors.accent}" width="440" height="360"></canvas>
      </div>`;
  }
  if (objType === 'sphere') {
    return `
      <div class="vf-3d-scene" data-vf-3d="sphere" data-vf-motion="mouse-follow">
        <div class="vf-3d-viewport vf-motion-float">
          <div class="vf-sphere-3d">
            <div class="vf-sphere-orb"></div>
            <div class="vf-orbit-ring"></div>
          </div>
        </div>
      </div>`;
  }
  if (objType === 'cube') {
    return `
      <div class="vf-3d-scene" data-vf-3d="cube" data-vf-motion="mouse-follow">
        <div class="vf-3d-viewport vf-motion-float">
          <div class="vf-cube-3d vf-motion-spin">
            <div class="vf-cube-face vf-cube-front">CREATE</div>
            <div class="vf-cube-face vf-cube-back">FUTURE</div>
            <div class="vf-cube-face vf-cube-right">DESIGN</div>
            <div class="vf-cube-face vf-cube-left">IMPACT</div>
            <div class="vf-cube-face vf-cube-top">3D</div>
            <div class="vf-cube-face vf-cube-bottom">FORGE</div>
          </div>
        </div>
      </div>`;
  }
  return `
    <div class="vf-3d-scene" data-vf-3d="gem" data-vf-motion="mouse-follow">
      <div class="vf-3d-viewport vf-motion-float">
        <div class="vf-gem-3d vf-motion-iridescent" style="transform: scale(1.3);">
          <div class="vf-gem-shape">
            <div class="vf-gem-facet-overlay"></div>
          </div>
        </div>
      </div>
    </div>`;
}

/** Converts a single SectionSpec into responsive, token-aware semantic HTML. */
export function renderSection(
  section: SectionSpec,
  spec: WebsiteSpec,
  index: number,
  collectedAssets: ProjectAssetItem[] = []
): string {
  const sectionId = section.id || `section-${index + 1}`;
  const visualColors = {
    primary: spec.colors.primary,
    accent: spec.colors.accent,
    background: spec.colors.background,
    surface: spec.colors.surface,
    border: spec.colors.border,
    text: spec.colors.text,
  };

  switch (section.type) {
    case 'Navbar': {
      const navLinks = section.navLinks ||
        spec.websitePlan?.navigation || [
          { label: 'About', url: '#about' },
          { label: 'Services', url: '#services' },
          { label: 'Contact', url: '#contact' },
        ];
      return `
      <header class="vf-navbar" id="${sectionId}" data-gjs-type="default">
        <nav class="vf-nav-container">
          <div class="vf-nav-logo">${escapeHtml(spec.title || 'Rebuild Site')}</div>
          <div class="vf-nav-links">
            ${navLinks
              .map(
                (link) =>
                  `<a href="${sanitizeUrl(link.url)}" class="vf-nav-link">${escapeHtml(link.label)}</a>`
              )
              .join('')}
            ${
              section.buttonLabel
                ? `<a href="${sanitizeUrl(section.buttonUrl || '#contact')}" class="vf-btn-primary vf-nav-cta">${escapeHtml(section.buttonLabel)}</a>`
                : ''
            }
          </div>
        </nav>
      </header>`;
    }

    case 'Hero': {
      const is3D = Boolean(spec.is3D || section.is3D);
      const objType = section.object3D || spec.primary3DObject || 'gem';
      let rightVisualHtml = '';

      if (is3D) {
        rightVisualHtml = renderThreeDVisual(objType, spec.colors);
      } else {
        const asset = createReliableSectionVisual(
          section.heading || spec.title,
          visualColors,
          'hero'
        );
        collectedAssets.push(asset);
        const heroSrc = sanitizeUrl(section.imageUrl) !== '#' ? sanitizeUrl(section.imageUrl) : asset.url;
        rightVisualHtml = `
          <div class="vf-hero-visual">
            <img src="${heroSrc}" alt="${escapeHtml(section.imageAlt || asset.alt)}" class="vf-responsive-img" />
          </div>`;
      }

      return `
      <section class="vf-hero" id="${sectionId}" data-gjs-type="default">
        <div class="vf-container vf-hero-grid">
          <div class="vf-hero-content">
            ${section.subheading ? `<div class="${section.subheading.length > 36 ? 'vf-eyebrow' : 'vf-badge'}">${escapeHtml(section.subheading)}</div>` : ''}
            <h1 class="vf-hero-title">${escapeHtml(section.heading || spec.title)}</h1>
            ${section.content ? `<p class="vf-hero-desc">${escapeHtml(section.content)}</p>` : ''}
            <div class="vf-btn-group">
              ${
                section.buttonLabel
                  ? `<a href="${sanitizeUrl(section.buttonUrl || '#contact')}" class="vf-btn-primary">${escapeHtml(section.buttonLabel)}</a>`
                  : ''
              }
              ${
                section.secondaryButtonLabel
                  ? `<a href="${sanitizeUrl(section.secondaryButtonUrl || '#features')}" class="vf-btn-secondary">${escapeHtml(section.secondaryButtonLabel)}</a>`
                  : ''
              }
            </div>
          </div>
          ${rightVisualHtml}
        </div>
      </section>`;
    }

    case 'About': {
      const asset = createReliableSectionVisual(section.heading || 'About Us', visualColors, 'about');
      collectedAssets.push(asset);
      const src = sanitizeUrl(section.imageUrl) !== '#' ? sanitizeUrl(section.imageUrl) : asset.url;
      return `
      <section class="vf-section" id="${sectionId}" data-gjs-type="default">
        <div class="vf-container vf-split-grid">
          <div class="vf-split-media">
            <img src="${src}" alt="${escapeHtml(section.imageAlt || asset.alt)}" class="vf-responsive-img" />
          </div>
          <div class="vf-split-body">
            ${section.subheading ? `<div class="${section.subheading.length > 36 ? 'vf-eyebrow' : 'vf-badge'}">${escapeHtml(section.subheading)}</div>` : ''}
            <h2 class="vf-section-title">${escapeHtml(section.heading || 'About Our Mission')}</h2>
            ${section.content ? `<p class="vf-prose">${escapeHtml(section.content)}</p>` : ''}
            ${
              section.buttonLabel
                ? `<div style="margin-top:20px;"><a href="${sanitizeUrl(section.buttonUrl || '#contact')}" class="vf-btn-secondary">${escapeHtml(section.buttonLabel)}</a></div>`
                : ''
            }
          </div>
        </div>
      </section>`;
    }

    case 'Portfolio': {
      const cards = section.cards || [];
      return `
      <section class="vf-section" id="${sectionId}" data-gjs-type="default">
        <div class="vf-container">
          ${
            section.heading
              ? `<div class="vf-section-header">
                  <h2 class="vf-section-title">${escapeHtml(section.heading)}</h2>
                  ${section.subheading ? `<p class="vf-section-subtitle">${escapeHtml(section.subheading)}</p>` : ''}
                </div>`
              : ''
          }
          <div class="vf-cards-grid">
            ${cards
              .map((card) => {
                const asset = createReliableSectionVisual(card.title, visualColors, 'portfolio');
                collectedAssets.push(asset);
                const imgSrc = sanitizeUrl(card.imageUrl) !== '#' ? sanitizeUrl(card.imageUrl) : asset.url;
                return `
              <div class="vf-card">
                <img src="${imgSrc}" alt="${escapeHtml(card.title)}" class="vf-card-thumb" />
                ${card.tag ? `<span class="vf-card-tag">${escapeHtml(card.tag)}</span>` : ''}
                <h3 class="vf-card-title">${escapeHtml(card.title)}</h3>
                <p class="vf-card-desc">${escapeHtml(card.description)}</p>
                ${
                  card.linkText
                    ? `<a href="${sanitizeUrl(card.linkUrl)}" class="vf-card-link">${escapeHtml(card.linkText)} &rarr;</a>`
                    : ''
                }
              </div>`;
              })
              .join('')}
          </div>
        </div>
      </section>`;
    }

    case 'Pricing': {
      const tiers = section.cards || [];
      return `
      <section class="vf-section" id="${sectionId}" data-gjs-type="default">
        <div class="vf-container">
          <div class="vf-section-header vf-text-center" style="margin-left:auto;margin-right:auto;">
            <h2 class="vf-section-title">${escapeHtml(section.heading || 'Transparent Pricing')}</h2>
            ${section.subheading ? `<p class="vf-section-subtitle" style="margin:0 auto;">${escapeHtml(section.subheading)}</p>` : ''}
          </div>
          <div class="vf-cards-grid">
            ${tiers
              .map((tier, tIdx) => {
                const isFeatured = tIdx === 1 || /pro|popular|growth/i.test(tier.tag || tier.title);
                const feats = tier.features || [];
                return `
              <div class="vf-pricing-card ${isFeatured ? 'vf-pricing-featured' : ''}">
                ${tier.tag ? `<span class="vf-card-tag">${escapeHtml(tier.tag)}</span>` : ''}
                <h3 class="vf-card-title">${escapeHtml(tier.title)}</h3>
                ${tier.price ? `<div class="vf-price-value">${escapeHtml(tier.price)}</div>` : ''}
                <p class="vf-card-desc">${escapeHtml(tier.description)}</p>
                ${
                  feats.length > 0
                    ? `<ul class="vf-feature-list">${feats.map((f) => `<li>&#10003; ${escapeHtml(f)}</li>`).join('')}</ul>`
                    : ''
                }
                <a href="${sanitizeUrl(tier.linkUrl || '#contact')}" class="${isFeatured ? 'vf-btn-primary' : 'vf-btn-secondary'}" style="text-align:center;margin-top:auto;">
                  ${escapeHtml(tier.linkText || 'Choose Plan')}
                </a>
              </div>`;
              })
              .join('')}
          </div>
        </div>
      </section>`;
    }

    case 'Testimonials': {
      const items = section.cards || [];
      return `
      <section class="vf-section" id="${sectionId}" data-gjs-type="default">
        <div class="vf-container">
          ${
            section.heading
              ? `<div class="vf-section-header">
                  <h2 class="vf-section-title">${escapeHtml(section.heading)}</h2>
                  ${section.subheading ? `<p class="vf-section-subtitle">${escapeHtml(section.subheading)}</p>` : ''}
                </div>`
              : ''
          }
          <div class="vf-cards-grid">
            ${items
              .map(
                (item) => `
              <div class="vf-testimonial-card">
                <p class="vf-quote-copy">&ldquo;${escapeHtml(item.description)}&rdquo;</p>
                <div class="vf-quote-author">
                  <strong>${escapeHtml(item.title)}</strong>
                  ${item.authorRole || item.tag ? `<span>${escapeHtml(item.authorRole || item.tag || '')}</span>` : ''}
                </div>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </section>`;
    }

    case 'FAQ': {
      const items = section.cards || [];
      return `
      <section class="vf-section" id="${sectionId}" data-gjs-type="default">
        <div class="vf-container" style="max-width:840px;">
          <div class="vf-section-header">
            <h2 class="vf-section-title">${escapeHtml(section.heading || 'Frequently Asked Questions')}</h2>
            ${section.subheading ? `<p class="vf-section-subtitle">${escapeHtml(section.subheading)}</p>` : ''}
          </div>
          <div class="vf-faq-list">
            ${items
              .map(
                (faq) => `
              <div class="vf-faq-item">
                <h3 class="vf-card-title">${escapeHtml(faq.title)}</h3>
                <p class="vf-prose">${escapeHtml(faq.description)}</p>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </section>`;
    }

    case 'Services':
    case 'Features':
    case 'Cards': {
      const cards = section.cards || [];
      const is3D = Boolean(spec.is3D || section.is3D);

      return `
      <section class="vf-section vf-cards-section" id="${sectionId}" data-gjs-type="default">
        <div class="vf-container">
          ${
            section.heading
              ? `<div class="vf-section-header">
                  <h2 class="vf-section-title">${escapeHtml(section.heading)}</h2>
                  ${section.subheading ? `<p class="vf-section-subtitle">${escapeHtml(section.subheading)}</p>` : ''}
                </div>`
              : ''
          }
          <div class="vf-cards-grid">
            ${cards
              .map((card) => {
                if (is3D) {
                  return `
              <div class="vf-3d-tilt-card ${spec.theme === 'dark' ? 'vf-dark-card' : ''}" data-vf-3d="card">
                <div class="vf-tilt-glare"></div>
                <div class="vf-tilt-inner">
                  ${card.tag ? `<span class="vf-card-tag" style="display:inline-block;margin-bottom:10px;">${escapeHtml(card.tag)}</span>` : ''}
                  <h3 class="vf-card-title">${escapeHtml(card.title)}</h3>
                  <p class="vf-card-desc">${escapeHtml(card.description)}</p>
                  ${card.linkText ? `<a href="${sanitizeUrl(card.linkUrl)}" class="vf-card-link" style="display:inline-block;margin-top:8px;">${escapeHtml(card.linkText)} &rarr;</a>` : ''}
                </div>
              </div>`;
                }
                return `
              <div class="vf-feature-card">
                ${card.tag ? `<span class="vf-card-tag">${escapeHtml(card.tag)}</span>` : ''}
                <h3 class="vf-card-title">${escapeHtml(card.title)}</h3>
                <p class="vf-card-desc">${escapeHtml(card.description)}</p>
                ${
                  card.linkText
                    ? `<a href="${sanitizeUrl(card.linkUrl)}" class="vf-card-link">${escapeHtml(card.linkText)} &rarr;</a>`
                    : ''
                }
              </div>`;
              })
              .join('')}
          </div>
        </div>
      </section>`;
    }

    case 'Text': {
      return `
      <section class="vf-section vf-text-section" id="${sectionId}" data-gjs-type="default">
        <div class="vf-container" style="max-width:820px;">
          ${section.heading ? `<h2 class="vf-section-title">${escapeHtml(section.heading)}</h2>` : ''}
          ${section.subheading ? `<p class="vf-section-subtitle">${escapeHtml(section.subheading)}</p>` : ''}
          ${section.content ? `<div class="vf-prose"><p>${escapeHtml(section.content)}</p></div>` : ''}
        </div>
      </section>`;
    }

    case 'Image': {
      const asset = createReliableSectionVisual(section.heading || 'Visual Highlight', visualColors, 'hero');
      collectedAssets.push(asset);
      const src = sanitizeUrl(section.imageUrl) !== '#' ? sanitizeUrl(section.imageUrl) : asset.url;
      return `
      <section class="vf-section vf-image-section" id="${sectionId}" data-gjs-type="default">
        <div class="vf-container">
          ${section.heading ? `<h2 class="vf-section-title vf-text-center">${escapeHtml(section.heading)}</h2>` : ''}
          <div class="vf-image-wrapper">
            <img src="${src}" alt="${escapeHtml(section.imageAlt || asset.alt)}" class="vf-responsive-img" />
          </div>
        </div>
      </section>`;
    }

    case 'CallToAction': {
      return `
      <section class="vf-cta-section" id="${sectionId}" data-gjs-type="default">
        <div class="vf-container vf-cta-container">
          <h2 class="vf-cta-title">${escapeHtml(section.heading || 'Ready to collaborate?')}</h2>
          ${section.content ? `<p class="vf-cta-desc">${escapeHtml(section.content)}</p>` : ''}
          ${
            section.buttonLabel
              ? `<a href="${sanitizeUrl(section.buttonUrl || '#contact')}" class="vf-btn-primary vf-btn-large">${escapeHtml(section.buttonLabel)}</a>`
              : ''
          }
        </div>
      </section>`;
    }

    case 'Contact': {
      return `
      <section class="vf-section vf-contact-section" id="${sectionId}" data-gjs-type="default">
        <div class="vf-container">
          <h2 class="vf-section-title">${escapeHtml(section.heading || 'Get In Touch')}</h2>
          ${section.content ? `<p class="vf-section-subtitle">${escapeHtml(section.content)}</p>` : ''}
          <div class="vf-contact-box">
            ${
              section.contactEmail
                ? `<p class="vf-contact-email">Email: <a href="mailto:${escapeHtml(section.contactEmail)}">${escapeHtml(section.contactEmail)}</a></p>`
                : ''
            }
            ${section.contactNote ? `<p class="vf-contact-note">${escapeHtml(section.contactNote)}</p>` : ''}
            ${
              section.buttonLabel
                ? `<a href="${sanitizeUrl(section.buttonUrl || 'mailto:' + (section.contactEmail || 'hello@example.com'))}" class="vf-btn-primary">${escapeHtml(section.buttonLabel)}</a>`
                : ''
            }
          </div>
        </div>
      </section>`;
    }

    case 'Footer': {
      const links = section.navLinks ||
        spec.websitePlan?.navigation || [
          { label: 'About', url: '#about' },
          { label: 'Work', url: '#portfolio' },
          { label: 'Contact', url: '#contact' },
        ];
      return `
      <footer class="vf-footer" id="${sectionId}" data-gjs-type="default">
        <div class="vf-container vf-footer-container">
          <div class="vf-footer-brand">
            <div class="vf-footer-logo">${escapeHtml(spec.title || 'Rebuild Website')}</div>
            <p class="vf-footer-tagline">${escapeHtml(section.content || 'Built with craft and precision.')}</p>
          </div>
          <div class="vf-footer-links">
            ${links
              .map(
                (lnk) =>
                  `<a href="${sanitizeUrl(lnk.url)}" class="vf-footer-link">${escapeHtml(lnk.label)}</a>`
              )
              .join('')}
          </div>
        </div>
        <div class="vf-container vf-footer-bottom">
          <p>&copy; ${new Date().getFullYear()} ${escapeHtml(spec.title || 'Rebuild')}. All rights reserved.</p>
        </div>
      </footer>`;
    }

    default:
      return '';
  }
}

export function extractDesignSystemFromSpec(spec: WebsiteSpec): ProjectDesignSystem {
  const base = JSON.parse(JSON.stringify(DEFAULT_DESIGN_SYSTEM)) as ProjectDesignSystem;
  base.presetId = spec.designStyle ? `ai-${spec.designStyle}` : 'ai-generated';
  base.presetName = `${spec.title || 'AI'} Theme`;
  base.colors = {
    ...base.colors,
    primary: spec.colors.primary || base.colors.primary,
    secondary: spec.colors.secondary || spec.colors.text || base.colors.secondary,
    accent: spec.colors.accent || base.colors.accent,
    background: spec.colors.background || base.colors.background,
    surface: spec.colors.surface || base.colors.surface,
    text: spec.colors.text || base.colors.text,
    textMuted: spec.colors.textMuted || base.colors.textMuted,
    border: spec.colors.border || base.colors.border,
  };
  base.typography = {
    ...base.typography,
    headingFont: spec.typography?.headingFont || spec.typography?.fontFamily || base.typography.headingFont,
    bodyFont: spec.typography?.fontFamily || base.typography.bodyFont,
    baseFontSize: spec.typography?.baseFontSize || base.typography.baseFontSize,
    headingWeight: spec.typography?.headingWeight || base.typography.headingWeight,
  };
  if (spec.shape) {
    base.shape = {
      ...base.shape,
      borderRadius: spec.shape.borderRadius || base.shape.borderRadius,
      cardRadius: spec.shape.cardRadius || base.shape.cardRadius,
      buttonRadius: spec.shape.buttonRadius || base.shape.buttonRadius,
    };
  }
  return base;
}

/** Builds clean token-aware CSS matching the spec AND active ProjectDesignSystem variables. */
function buildWebsiteCss(spec: WebsiteSpec, designSystem: ProjectDesignSystem): string {
  const { colors } = spec;
  const dsCss = compileDesignSystemCss(designSystem);

  return `${dsCss}
/* ── Reset & Layout Utilities ── */
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  background-color: var(--vf-bg, ${colors.background});
  color: var(--vf-text, ${colors.text});
  font-family: var(--vf-font-body, 'Inter', sans-serif);
  font-size: var(--vf-text-base, 16px);
  line-height: var(--vf-leading, 1.6);
  -webkit-font-smoothing: antialiased;
}
.vf-container {
  max-width: var(--vf-container-max, 1140px);
  margin: 0 auto;
  padding: 0 var(--vf-space-md, 24px);
}
.vf-badge {
  display: inline-block;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--vf-accent, ${colors.accent});
  background-color: var(--vf-surface, ${colors.surface});
  border: var(--vf-border-w, 1px) solid var(--vf-border, ${colors.border});
  padding: 5px 12px;
  border-radius: 9999px;
  margin-bottom: 18px;
}
.vf-eyebrow {
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--vf-accent, ${colors.accent});
  margin-bottom: 14px;
  line-height: 1.45;
}
.vf-btn-primary {
  display: inline-block;
  text-decoration: none;
  background-color: var(--vf-primary, ${colors.primary});
  color: #FFFFFF;
  padding: 12px 24px;
  border-radius: var(--vf-radius-btn, 10px);
  font-size: 14px;
  font-weight: 600;
  border: var(--vf-border-w, 1px) solid var(--vf-primary, ${colors.primary});
  box-shadow: var(--vf-shadow-sm);
  transition: opacity 0.15s ease;
}
.vf-btn-primary:hover { opacity: 0.92; }
.vf-btn-secondary {
  display: inline-block;
  text-decoration: none;
  background-color: var(--vf-surface, ${colors.surface});
  color: var(--vf-text, ${colors.text});
  padding: 12px 24px;
  border-radius: var(--vf-radius-btn, 10px);
  font-size: 14px;
  font-weight: 600;
  border: var(--vf-border-w, 1px) solid var(--vf-border, ${colors.border});
}
.vf-btn-large { padding: 14px 32px; font-size: 15px; }
.vf-btn-group { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }

/* ── Navbar ── */
.vf-navbar {
  border-bottom: var(--vf-border-w, 1px) solid var(--vf-border, ${colors.border});
  background-color: var(--vf-surface, ${colors.surface});
  position: sticky;
  top: 0;
  z-index: 40;
}
.vf-nav-container {
  max-width: var(--vf-container-max, 1140px);
  margin: 0 auto;
  padding: 16px var(--vf-space-md, 24px);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.vf-nav-logo {
  font-family: var(--vf-font-heading, inherit);
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--vf-text, ${colors.text});
}
.vf-nav-links { display: flex; align-items: center; gap: 22px; flex-wrap: wrap; }
.vf-nav-link {
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  color: var(--vf-text-muted, ${colors.textMuted});
}
.vf-nav-link:hover { color: var(--vf-text, ${colors.text}); }

/* ── Hero & Split Sections ── */
.vf-hero {
  padding: var(--vf-section-y, 84px) 0;
  background-color: var(--vf-bg, ${colors.background});
}
.vf-hero-grid, .vf-split-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: var(--vf-space-lg, 40px);
  align-items: center;
}
.vf-hero-title {
  font-family: var(--vf-font-heading, inherit);
  font-size: var(--vf-text-h1, 48px);
  font-weight: var(--vf-font-heading-weight, 700);
  line-height: 1.12;
  letter-spacing: var(--vf-tracking, -0.025em);
  color: var(--vf-text, ${colors.text});
  margin-bottom: 18px;
}
.vf-hero-desc {
  font-size: 17px;
  color: var(--vf-text-muted, ${colors.textMuted});
  line-height: 1.65;
  margin-bottom: 28px;
}
.vf-section {
  padding: var(--vf-section-y, 80px) 0;
  border-top: var(--vf-border-w, 1px) solid var(--vf-border, ${colors.border});
  background-color: var(--vf-bg, ${colors.background});
}
.vf-section-header { margin-bottom: 36px; max-width: 680px; }
.vf-section-title {
  font-family: var(--vf-font-heading, inherit);
  font-size: var(--vf-text-h2, 32px);
  font-weight: var(--vf-font-heading-weight, 700);
  letter-spacing: var(--vf-tracking, -0.02em);
  color: var(--vf-text, ${colors.text});
  margin-bottom: 10px;
}
.vf-section-subtitle, .vf-prose {
  font-size: 15px;
  color: var(--vf-text-muted, ${colors.textMuted});
  line-height: 1.65;
}
.vf-text-center { text-align: center; }

/* ── Grids & Cards ── */
.vf-cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: var(--vf-space-md, 24px);
}
.vf-card, .vf-feature-card, .vf-pricing-card, .vf-testimonial-card, .vf-faq-item {
  background-color: var(--vf-surface, ${colors.surface});
  border: var(--vf-border-w, 1px) solid var(--vf-border, ${colors.border});
  border-radius: var(--vf-radius-card, 14px);
  padding: 26px;
  display: flex;
  flex-direction: column;
  box-shadow: var(--vf-shadow-sm);
}
.vf-pricing-featured {
  border-color: var(--vf-primary, ${colors.primary});
  box-shadow: var(--vf-shadow-md);
}
.vf-price-value {
  font-family: var(--vf-font-heading, inherit);
  font-size: 34px;
  font-weight: 700;
  color: var(--vf-text, ${colors.text});
  margin: 6px 0 10px;
}
.vf-feature-list {
  list-style: none;
  margin: 0 0 20px;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 13.5px;
  color: var(--vf-text-muted, ${colors.textMuted});
}
.vf-card-thumb {
  width: 100%;
  height: 170px;
  object-fit: cover;
  border-radius: calc(var(--vf-radius-card, 14px) - 4px);
  margin-bottom: 14px;
}
.vf-card-tag {
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--vf-accent, ${colors.accent});
  margin-bottom: 10px;
}
.vf-card-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--vf-text, ${colors.text});
  margin-bottom: 8px;
}
.vf-card-desc {
  font-size: 14px;
  color: var(--vf-text-muted, ${colors.textMuted});
  line-height: 1.6;
  margin-bottom: 16px;
  flex: 1;
}
.vf-card-link {
  font-size: 13px;
  font-weight: 600;
  color: var(--vf-primary, ${colors.primary});
  text-decoration: none;
}
.vf-quote-copy {
  font-size: 15px;
  color: var(--vf-text, ${colors.text});
  line-height: 1.65;
  margin-bottom: 18px;
  flex: 1;
}
.vf-quote-author { display: flex; flex-direction: column; font-size: 13px; color: var(--vf-text, ${colors.text}); }
.vf-quote-author span { font-size: 12px; color: var(--vf-text-muted, ${colors.textMuted}); }
.vf-faq-list { display: flex; flex-direction: column; gap: 14px; }
.vf-responsive-img {
  width: 100%;
  max-height: 460px;
  object-fit: cover;
  border-radius: var(--vf-radius-card, 14px);
  border: var(--vf-border-w, 1px) solid var(--vf-border, ${colors.border});
}
.vf-cta-section {
  padding: var(--vf-section-y, 80px) 0;
  background-color: var(--vf-surface, ${colors.surface});
  border-top: var(--vf-border-w, 1px) solid var(--vf-border, ${colors.border});
  border-bottom: var(--vf-border-w, 1px) solid var(--vf-border, ${colors.border});
}
.vf-cta-container { text-align: center; max-width: 640px; }
.vf-cta-title { font-size: var(--vf-text-h2, 32px); font-weight: 700; color: var(--vf-text, ${colors.text}); margin-bottom: 12px; }
.vf-cta-desc { font-size: 16px; color: var(--vf-text-muted, ${colors.textMuted}); margin-bottom: 24px; }
.vf-contact-box {
  background-color: var(--vf-surface, ${colors.surface});
  border: var(--vf-border-w, 1px) solid var(--vf-border, ${colors.border});
  border-radius: var(--vf-radius-card, 14px);
  padding: 28px;
  margin-top: 20px;
  max-width: 520px;
}
.vf-contact-email { font-size: 15px; color: var(--vf-text, ${colors.text}); margin-bottom: 8px; }
.vf-contact-email a { color: var(--vf-primary, ${colors.primary}); text-decoration: none; font-weight: 600; }
.vf-contact-note { font-size: 13px; color: var(--vf-text-muted, ${colors.textMuted}); margin-bottom: 18px; }
.vf-footer {
  background-color: var(--vf-surface, ${colors.surface});
  border-top: var(--vf-border-w, 1px) solid var(--vf-border, ${colors.border});
  padding: 48px 0 24px;
}
.vf-footer-container {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 28px;
  flex-wrap: wrap;
  margin-bottom: 28px;
}
.vf-footer-logo { font-size: 16px; font-weight: 700; color: var(--vf-text, ${colors.text}); margin-bottom: 4px; }
.vf-footer-tagline { font-size: 13px; color: var(--vf-text-muted, ${colors.textMuted}); }
.vf-footer-links { display: flex; gap: 20px; flex-wrap: wrap; }
.vf-footer-link { text-decoration: none; font-size: 13px; color: var(--vf-text-muted, ${colors.textMuted}); }
.vf-footer-bottom {
  padding-top: 18px;
  border-top: var(--vf-border-w, 1px) solid var(--vf-border, ${colors.border});
  font-size: 12px;
  color: var(--vf-text-muted, ${colors.textMuted});
  text-align: center;
}
@media (max-width: 768px) {
  .vf-nav-container { flex-direction: column; align-items: flex-start; gap: 12px; }
  .vf-nav-links { width: 100%; gap: 14px; }
}
`;
}

export interface ConvertedWebsiteOutput {
  html: string;
  css: string;
  pages: Array<{ id: string; name: string; slug: string; html: string }>;
  generatedAssets: ProjectAssetItem[];
  designSystem: ProjectDesignSystem;
}

/** Converts a validated multi-page WebsiteSpec into GrapesJS HTML/CSS, pages, design system, and generated assets. */
export function convertSpecToWebsite(
  spec: WebsiteSpec,
  overrideDesignSystem?: ProjectDesignSystem
): ConvertedWebsiteOutput {
  const generatedAssets: ProjectAssetItem[] = [];
  const designSystem = overrideDesignSystem || extractDesignSystemFromSpec(spec);

  const rawPages =
    spec.pages && spec.pages.length > 0
      ? spec.pages
      : [{ id: 'page-home', name: 'Home', slug: 'index', isHome: true, sections: spec.sections || [] }];

  const convertedPages = rawPages.map((pg) => {
    const bodyInner = (pg.sections || [])
      .map((sec, idx) => renderSection(sec, spec, idx, generatedAssets))
      .join('\n');
    return {
      id: pg.id,
      name: pg.name,
      slug: pg.slug,
      html: bodyInner,
    };
  });

  const primaryHtml = `<body>\n${convertedPages[0]?.html || ''}\n</body>`;
  let css = buildWebsiteCss(spec, designSystem);
  if (spec.is3D || rawPages.some((p) => p.sections.some((s) => s.is3D))) {
    css += `\n\n${VF_3D_CSS}`;
  }

  return {
    html: primaryHtml,
    css,
    pages: convertedPages,
    generatedAssets,
    designSystem,
  };
}

/** Renders AI-proposed SectionSpec entries into token-aware HTML snippets for insertion. */
export function convertSectionsToHtml(
  sections: SectionSpec[],
  designSystem: ProjectDesignSystem,
  siteTitle: string = 'Rebuild Site'
): string {
  const stubSpec: WebsiteSpec = {
    title: siteTitle,
    type: 'business',
    theme: 'light',
    colors: {
      primary: designSystem.colors.primary,
      secondary: designSystem.colors.secondary,
      accent: designSystem.colors.accent,
      background: designSystem.colors.background,
      surface: designSystem.colors.surface,
      text: designSystem.colors.text,
      textMuted: designSystem.colors.textMuted,
      border: designSystem.colors.border,
    },
    typography: {
      fontFamily: designSystem.typography.bodyFont,
      headingFont: designSystem.typography.headingFont,
    },
    sections,
  };

  return sections.map((sec, idx) => renderSection(sec, stubSpec, idx)).join('\n');
}
