import type { AIProviderConfig } from './aiProvider.ts';
import {
  createGeminiClient,
  executeAIWithModelFallback,
  parseSafeJsonResponse as parseProviderJson,
} from './aiProvider.ts';
import type {
  AIEditAlternative,
  AIEditRequest,
  AIEditResponse,
  AIGenerationRequest,
  SectionSpec,
  SectionType,
  WebsiteCategory,
  WebsiteSpec,
  WebsiteTheme,
  WebsiteType,
} from '../src/types/aiWebsite.ts';
import { importWebsiteFromUrl } from './urlImportService.ts';

const VALID_SECTION_TYPES = new Set<SectionType>([
  'Navbar',
  'Hero',
  'About',
  'Services',
  'Features',
  'Portfolio',
  'Testimonials',
  'Pricing',
  'FAQ',
  'Cards',
  'Image',
  'CallToAction',
  'Contact',
  'Footer',
]);

const VALID_3D_OBJECTS = new Set(['cube', 'sphere', 'gem', 'torus', 'particles', 'card']);
const VALID_MOTION_EFFECTS = new Set(['mouse-follow', 'float', 'spin', 'scroll-trigger', 'pulse']);

const SECTION_SCHEMA_ITEM = {
  type: 'object',
  properties: {
    type: {
      type: 'string',
      enum: Array.from(VALID_SECTION_TYPES),
    },
    id: { type: 'string' },
    heading: { type: 'string' },
    subheading: { type: 'string' },
    content: { type: 'string' },
    buttonLabel: { type: 'string' },
    buttonUrl: { type: 'string' },
    secondaryButtonLabel: { type: 'string' },
    secondaryButtonUrl: { type: 'string' },
    highlighted: { type: 'boolean' },
    is3D: { type: 'boolean' },
    object3D: { type: 'string', enum: ['cube', 'sphere', 'gem', 'torus', 'particles', 'card'] },
    motionEffect: { type: 'string', enum: ['mouse-follow', 'float', 'spin', 'scroll-trigger', 'pulse'] },
    materialStyle: { type: 'string', enum: ['hologram', 'glass', 'neon', 'wireframe', 'minimal'] },
    navLinks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          url: { type: 'string' },
        },
        required: ['label', 'url'],
      },
    },
    cards: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          tag: { type: 'string' },
          price: { type: 'string' },
          features: { type: 'array', items: { type: 'string' } },
          linkText: { type: 'string' },
          linkUrl: { type: 'string' },
          authorRole: { type: 'string' },
        },
        required: ['title', 'description'],
      },
    },
    imageAlt: { type: 'string' },
    contactEmail: { type: 'string' },
    contactNote: { type: 'string' },
  },
  required: ['type'],
};

const GENERATE_WEBSITE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    type: { type: 'string', enum: ['portfolio', 'business', 'landing', 'blog'] },
    theme: { type: 'string', enum: ['light', 'dark', 'minimal'] },
    is3D: { type: 'boolean' },
    scenePreset: { type: 'string', enum: ['holographic-agency', 'web3-cyber', 'minimal-sculpture'] },
    primary3DObject: { type: 'string', enum: ['cube', 'sphere', 'gem', 'torus', 'particles'] },
    websitePlan: {
      type: 'object',
      properties: {
        purpose: { type: 'string' },
        targetAudience: { type: 'string' },
        navigation: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              url: { type: 'string' },
            },
            required: ['label', 'url'],
          },
        },
        contentHierarchy: { type: 'array', items: { type: 'string' } },
        visualDirection: { type: 'string' },
        responsiveBehavior: { type: 'string' },
      },
      required: ['purpose', 'targetAudience', 'contentHierarchy', 'visualDirection'],
    },
    colors: {
      type: 'object',
      properties: {
        primary: { type: 'string' },
        secondary: { type: 'string' },
        accent: { type: 'string' },
        background: { type: 'string' },
        surface: { type: 'string' },
        text: { type: 'string' },
        textMuted: { type: 'string' },
        border: { type: 'string' },
      },
      required: ['primary', 'accent', 'background', 'surface', 'text', 'textMuted', 'border'],
    },
    typography: {
      type: 'object',
      properties: {
        fontFamily: { type: 'string' },
        headingFont: { type: 'string' },
        baseFontSize: { type: 'string' },
        headingWeight: { type: 'string' },
      },
      required: ['fontFamily'],
    },
    pages: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          slug: { type: 'string' },
          isHome: { type: 'boolean' },
          sections: {
            type: 'array',
            items: SECTION_SCHEMA_ITEM,
          },
        },
        required: ['id', 'name', 'slug', 'sections'],
      },
    },
    sections: {
      type: 'array',
      items: SECTION_SCHEMA_ITEM,
    },
  },
  required: ['title', 'type', 'theme', 'colors', 'typography', 'sections', 'websitePlan'],
};

const DESIGN_SYSTEM_PATCH_SCHEMA = {
  type: 'object',
  properties: {
    presetId: { type: 'string' },
    presetName: { type: 'string' },
    colors: {
      type: 'object',
      properties: {
        primary: { type: 'string' },
        secondary: { type: 'string' },
        accent: { type: 'string' },
        background: { type: 'string' },
        surface: { type: 'string' },
        text: { type: 'string' },
        textMuted: { type: 'string' },
        border: { type: 'string' },
      },
    },
    typography: {
      type: 'object',
      properties: {
        headingFont: { type: 'string' },
        bodyFont: { type: 'string' },
        baseFontSize: { type: 'string' },
        h1Size: { type: 'string' },
        h2Size: { type: 'string' },
        headingWeight: { type: 'string' },
      },
    },
    shape: {
      type: 'object',
      properties: {
        borderRadius: { type: 'string' },
        cardRadius: { type: 'string' },
        buttonRadius: { type: 'string' },
      },
    },
  },
};

const EDIT_WEBSITE_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string' },
    editType: {
      type: 'string',
      enum: ['element_replace', 'insert_sections', 'design_system_update', 'alternatives'],
    },
    updatedHtml: { type: 'string' },
    insertedSections: {
      type: 'array',
      items: SECTION_SCHEMA_ITEM,
    },
    designSystemPatch: DESIGN_SYSTEM_PATCH_SCHEMA,
    alternatives: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          label: { type: 'string' },
          description: { type: 'string' },
          updatedHtml: { type: 'string' },
          insertedSections: { type: 'array', items: SECTION_SCHEMA_ITEM },
          designSystemPatch: DESIGN_SYSTEM_PATCH_SCHEMA,
        },
        required: ['id', 'label', 'description'],
      },
    },
  },
  required: ['summary', 'editType'],
};

const SYSTEM_INSTRUCTION = `You are a principal web product architect and senior UI/UX designer generating complete, structured multi-page JSON specifications for Rebuild, a browser-based website studio.
Rules:
1. Output strictly valid JSON conforming to the requested schema. No markdown fences or scripts.
2. Tailor sections intelligently to the user's domain and purpose (e.g., Portfolio uses Hero, Portfolio, About, Testimonials, Contact; SaaS uses Navbar, Hero, Features, Pricing, FAQ, CTA, Footer; Restaurant includes Hero/story, Menu Highlights via Services/Cards, About, Contact/Hours). Never dump unrelated boilerplate sections.
3. Author authentic, crisp, concrete copy suited to the niche. Never use clichés like "synergy", "revolutionary", "unleash", or "cutting-edge", and avoid "Lorem ipsum".
4. Choose accessible high-contrast hex colors matching the requested theme/design style/active design system.
5. Support responsive layout hierarchies cleanly without relying on fixed oversized widths or generic gradients.
6. Set is3D to true only when spatial/3D visuals are explicitly requested or fit naturally (e.g., tech/creative flagship).`;

export function mapCategoryToLegacyType(category?: WebsiteCategory, explicit?: WebsiteType): WebsiteType {
  if (explicit) return explicit;
  switch (category) {
    case 'portfolio':
    case 'personal-brand':
      return 'portfolio';
    case 'blog':
      return 'blog';
    case 'landing':
    case 'saas':
    case 'event':
      return 'landing';
    default:
      return 'business';
  }
}

export function sanitizeHtmlFragment(html?: string): string | undefined {
  if (typeof html !== 'string') return undefined;
  let cleaned = html.trim();
  cleaned = cleaned.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  cleaned = cleaned.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  cleaned = cleaned.replace(/javascript\s*:/gi, '#');
  return cleaned;
}

function normalizeSection(raw: Partial<SectionSpec>, idx: number): SectionSpec | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidateType = String(raw.type || '') as SectionType;
  const type: SectionType = VALID_SECTION_TYPES.has(candidateType) ? candidateType : 'Features';

  return {
    type,
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `section-${idx + 1}`,
    heading: typeof raw.heading === 'string' ? raw.heading.trim() : undefined,
    subheading: typeof raw.subheading === 'string' ? raw.subheading.trim() : undefined,
    content: typeof raw.content === 'string' ? raw.content.trim() : undefined,
    buttonLabel: typeof raw.buttonLabel === 'string' ? raw.buttonLabel.trim() : undefined,
    buttonUrl: typeof raw.buttonUrl === 'string' ? raw.buttonUrl.trim() : undefined,
    secondaryButtonLabel:
      typeof raw.secondaryButtonLabel === 'string' ? raw.secondaryButtonLabel.trim() : undefined,
    secondaryButtonUrl:
      typeof raw.secondaryButtonUrl === 'string' ? raw.secondaryButtonUrl.trim() : undefined,
    highlighted: typeof raw.highlighted === 'boolean' ? raw.highlighted : undefined,
    is3D: Boolean(raw.is3D),
    object3D:
      raw.object3D && VALID_3D_OBJECTS.has(raw.object3D) ? raw.object3D : undefined,
    motionEffect:
      raw.motionEffect && VALID_MOTION_EFFECTS.has(raw.motionEffect) ? raw.motionEffect : undefined,
    materialStyle: raw.materialStyle,
    navLinks: Array.isArray(raw.navLinks)
      ? raw.navLinks
          .filter((l) => l && typeof l.label === 'string' && typeof l.url === 'string')
          .slice(0, 8)
      : undefined,
    cards: Array.isArray(raw.cards)
      ? raw.cards
          .filter((c) => c && typeof c.title === 'string' && typeof c.description === 'string')
          .slice(0, 9)
      : undefined,
    imageUrl: typeof raw.imageUrl === 'string' ? raw.imageUrl.trim() : undefined,
    imageAlt: typeof raw.imageAlt === 'string' ? raw.imageAlt.trim() : undefined,
    contactEmail: typeof raw.contactEmail === 'string' ? raw.contactEmail.trim() : undefined,
    contactNote: typeof raw.contactNote === 'string' ? raw.contactNote.trim() : undefined,
  };
}

function validateAndNormalizeWebsiteSpec(
  raw: any,
  req: AIGenerationRequest
): WebsiteSpec {
  if (!raw || typeof raw !== 'object') {
    throw new Error('AI returned an invalid object structure.');
  }

  const normalizedSections = Array.isArray(raw.sections)
    ? raw.sections.map((s: any, i: number) => normalizeSection(s, i)).filter(Boolean) as SectionSpec[]
    : [];

  if (normalizedSections.length === 0) {
    throw new Error('Generated website contains no valid sections.');
  }

  const normalizedPages = Array.isArray(raw.pages) && raw.pages.length > 0
    ? raw.pages
        .slice(0, 6)
        .map((p: any, i: number) => {
          const secs = Array.isArray(p?.sections)
            ? (p.sections.map((s: any, j: number) => normalizeSection(s, j)).filter(Boolean) as SectionSpec[])
            : [];
          const pageName = typeof p?.name === 'string' && p.name.trim() ? p.name.trim() : i === 0 ? 'Home' : `Page ${i + 1}`;
          const slug = typeof p?.slug === 'string' && p.slug.trim()
            ? p.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-')
            : i === 0
              ? 'index'
              : pageName.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
          return {
            id: typeof p?.id === 'string' && p.id.trim() ? p.id.trim() : `page-${i + 1}`,
            name: pageName,
            slug,
            isHome: i === 0 || Boolean(p?.isHome),
            sections: secs.length > 0 ? secs : normalizedSections,
          };
        })
    : [
        {
          id: 'page-home',
          name: 'Home',
          slug: 'index',
          isHome: true,
          sections: normalizedSections,
        },
      ];

  const activeDs = req.activeDesignSystem;
  const fallbackTheme: WebsiteTheme =
    req.theme ||
    (req.designStyle === 'luxury' || req.designStyle === 'technology' ? 'dark' : 'light');

  const colors = {
    primary: activeDs?.colors.primary || raw.colors?.primary || '#7047FF',
    secondary: activeDs?.colors.secondary || raw.colors?.secondary || '#202236',
    accent: activeDs?.colors.accent || raw.colors?.accent || '#20B8CF',
    background: activeDs?.colors.background || raw.colors?.background || (fallbackTheme === 'dark' ? '#0E101B' : '#FFFFFF'),
    surface: activeDs?.colors.surface || raw.colors?.surface || (fallbackTheme === 'dark' ? '#171A2B' : '#F7F7FC'),
    text: activeDs?.colors.text || raw.colors?.text || (fallbackTheme === 'dark' ? '#F5F5FC' : '#202236'),
    textMuted: activeDs?.colors.textMuted || raw.colors?.textMuted || (fallbackTheme === 'dark' ? '#A5AAC0' : '#60657A'),
    border: activeDs?.colors.border || raw.colors?.border || (fallbackTheme === 'dark' ? '#2D314A' : '#DFE1EB'),
  };

  const fontBody =
    req.typographyPreference?.trim() ||
    activeDs?.typography.bodyFont ||
    raw.typography?.fontFamily ||
    "'Inter', system-ui, sans-serif";
  const fontHeading =
    req.typographyPreference?.trim() ||
    activeDs?.typography.headingFont ||
    raw.typography?.headingFont ||
    fontBody;

  const defaultHierarchy = normalizedPages[0].sections.map((s: SectionSpec) => s.type);

  return {
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : 'Generated Website',
    type: mapCategoryToLegacyType(req.category, raw.type || req.type),
    category: req.category,
    designStyle: req.designStyle,
    responsivePreference: req.responsivePreference || 'mobile-first',
    theme: (['light', 'dark', 'minimal'].includes(raw.theme) ? raw.theme : fallbackTheme) as WebsiteTheme,
    colors,
    typography: {
      fontFamily: fontBody,
      headingFont: fontHeading,
      baseFontSize: activeDs?.typography.baseFontSize || raw.typography?.baseFontSize || '16px',
      headingWeight: activeDs?.typography.headingWeight || raw.typography?.headingWeight || '700',
    },
    shape: {
      borderRadius: activeDs?.shape.borderRadius || '10px',
      cardRadius: activeDs?.shape.cardRadius || '14px',
      buttonRadius: activeDs?.shape.buttonRadius || '10px',
    },
    websitePlan: {
      purpose:
        raw.websitePlan?.purpose ||
        `Structured ${req.category || 'website'} tailored to: ${req.prompt.slice(0, 120)}`,
      targetAudience: raw.websitePlan?.targetAudience || 'Primary prospective visitors and customers',
      navigation: Array.isArray(raw.websitePlan?.navigation)
        ? raw.websitePlan.navigation
        : normalizedPages.map((p: { name: string; slug: string }, idx: number) => ({
            label: p.name,
            url: idx === 0 ? '#top' : `${p.slug}.html`,
          })),
      contentHierarchy: Array.isArray(raw.websitePlan?.contentHierarchy) && raw.websitePlan.contentHierarchy.length > 0
        ? raw.websitePlan.contentHierarchy
        : defaultHierarchy,
      visualDirection:
        raw.websitePlan?.visualDirection ||
        `${req.designStyle || 'modern'} layout system with accessible contrast and clear typographic hierarchy`,
      responsiveBehavior:
        raw.websitePlan?.responsiveBehavior ||
        'Fluid grid containers stacking cleanly at tablet (<=992px) and mobile (<=480px) breakpoints.',
    },
    pages: normalizedPages,
    sections: normalizedPages[0].sections,
    is3D: Boolean(raw.is3D),
    scenePreset: raw.scenePreset,
    primary3DObject: raw.primary3DObject,
  };
}

function buildFriendlyGeminiError(err: unknown, modelName: string): { code: string; message: string } {
  const errStr = String((err as { message?: string })?.message || err);
  if (errStr.includes('API_KEY_INVALID') || errStr.includes('invalid API key')) {
    return {
      code: 'INVALID_API_KEY',
      message: 'The configured GEMINI_API_KEY was rejected. Verify your API key in .env.',
    };
  }
  if (errStr.includes('503') || errStr.includes('high demand') || errStr.includes('UNAVAILABLE')) {
    return {
      code: 'HIGH_DEMAND',
      message: `Gemini model "${modelName}" is experiencing temporary high demand. Please retry in a few moments.`,
    };
  }
  if (errStr.includes('429') || errStr.includes('quota') || errStr.includes('RESOURCE_EXHAUSTED')) {
    return {
      code: 'QUOTA_EXHAUSTED',
      message: 'Gemini API quota limit reached. Please wait a moment before trying again.',
    };
  }
  if (errStr.includes('model not found') || errStr.includes('404')) {
    return {
      code: 'MODEL_NOT_FOUND',
      message: `Gemini model "${modelName}" was not found or is unavailable for your key.`,
    };
  }
  return {
    code: 'GENERATION_ERROR',
    message: errStr || 'AI service returned an unexpected error.',
  };
}

export async function generateStructuredWebsite(
  req: AIGenerationRequest,
  config: AIProviderConfig
): Promise<WebsiteSpec> {
  const ai = createGeminiClient(config.apiKey, config.timeoutMs);

  // Optional reference URL structure analysis (SSRF-safe)
  let referenceSummary = '';
  if (req.referenceUrl?.trim()) {
    const urlResult = await importWebsiteFromUrl(req.referenceUrl.trim(), {
      geminiApiKey: config.apiKey,
      geminiModel: config.modelName,
    });
    if (urlResult.success && urlResult.analysis) {
      const a = urlResult.analysis;
      referenceSummary = `\nReference Site Inspiration (${a.hostname}): Title="${a.title}", DetectedLayout=${a.detectedLayout}, Palette=[primary:${a.colors.primary}, accent:${a.colors.accent}, bg:${a.colors.background}], Hero="${a.heroHeading}", Sections=${a.sections.map((s) => s.heading).slice(0, 6).join(', ')}. Extract inspiration cleanly without copying proprietary text verbatim.`;
    }
  }

  const pagesLine =
    req.requestedPages && req.requestedPages.length > 0
      ? `Generate multi-page specs for these exact pages in pages[]: ${req.requestedPages.join(', ')} (with each page having its own tailored Navbar, main content sections, and Footer). Always include Home first.`
      : `Decide whether a focused single page ("Home") or a 2-3 page site ("Home", "About", "Contact") best fits the request, populating pages[] accordingly.`;

  const dsConstraints = req.activeDesignSystem
    ? `\nACTIVE PROJECT DESIGN SYSTEM TOKENS (YOU MUST MATCH THESE):\n- Primary Color: ${req.activeDesignSystem.colors.primary}\n- Accent Color: ${req.activeDesignSystem.colors.accent}\n- Background: ${req.activeDesignSystem.colors.background}\n- Surface: ${req.activeDesignSystem.colors.surface}\n- Text: ${req.activeDesignSystem.colors.text}\n- Border: ${req.activeDesignSystem.colors.border}\n- Heading Font: ${req.activeDesignSystem.typography.headingFont}\n- Body Font: ${req.activeDesignSystem.typography.bodyFont}`
    : '';

  const textPrompt = `Generate a complete website plan and structured component specification.
User Prompt: ${req.prompt}
Category Hint: ${req.category || 'infer from prompt'}
Design Style Hint: ${req.designStyle || 'modern'}
Color Preference: ${req.colorPreference || 'harmonized high-contrast palette'}
Typography Preference: ${req.typographyPreference || 'modern web pairing'}
Responsive Strategy: ${req.responsivePreference || 'mobile-first'}
${pagesLine}${dsConstraints}${referenceSummary}`;

  const parts: Array<Record<string, unknown>> = [{ text: textPrompt }];
  if (req.referenceImageBase64 && req.referenceImageMimeType) {
    parts.push({
      inlineData: {
        mimeType: req.referenceImageMimeType,
        data: req.referenceImageBase64,
      },
    });
  }

  const { result } = await executeAIWithModelFallback(
    config,
    '/api/generate-website',
    async (model) => {
      const response = await ai.models.generateContent({
        model,
        contents: parts.length === 1 ? textPrompt : [{ role: 'user', parts }],
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: GENERATE_WEBSITE_SCHEMA,
          temperature: 0.35,
        },
      });

      const parsed = parseProviderJson(response.text || '');
      return validateAndNormalizeWebsiteSpec(parsed, req);
    }
  );
  return result;
}

export async function generateWebsiteEditProposal(
  req: AIEditRequest,
  config: AIProviderConfig
): Promise<AIEditResponse> {
  const ai = createGeminiClient(config.apiKey, config.timeoutMs);

  const dsInfo = req.activeDesignSystem
    ? `Active Design System ("${req.activeDesignSystem.presetName}"): primary=${req.activeDesignSystem.colors.primary}, accent=${req.activeDesignSystem.colors.accent}, bg=${req.activeDesignSystem.colors.background}, surface=${req.activeDesignSystem.colors.surface}, text=${req.activeDesignSystem.colors.text}, headingFont=${req.activeDesignSystem.typography.headingFont}, bodyFont=${req.activeDesignSystem.typography.bodyFont}, borderRadius=${req.activeDesignSystem.shape.borderRadius}.`
    : 'Default Electric Violet design system.';

  const editInstruction = `You are Rebuild's AI Editing Assistant inside Website Studio.
Editing Mode: ${req.mode === 'element' ? 'SELECTED_ELEMENT_ONLY' : 'WHOLE_WEBSITE'}
Generate 3 Alternatives Requested: ${Boolean(req.generateAlternatives)}
User Request: "${req.instruction}"
${dsInfo}
Current Pages: ${(req.pageNames || ['Home']).join(', ')}
${req.currentSectionsSummary ? `Page Structure: ${req.currentSectionsSummary}` : ''}
${
  req.mode === 'element'
    ? `Selected Component (<${req.selectedTag || 'div'}> "${req.selectedName || 'Element'}") HTML:\n${(req.selectedHtml || '').slice(0, 4500)}`
    : `Current Canvas Snippet:\n${(req.currentHtmlSnippet || '').slice(0, 4500)}`
}

Return JSON strictly conforming to schema:
- When modifying a selected HTML element/section (and NOT generating 3 alternatives), set editType="element_replace" and provide clean semantic responsive HTML in updatedHtml using inline/token-friendly styles referencing var(--vf-primary, ...), var(--vf-surface, ...), var(--vf-text, ...), var(--vf-font-heading, ...). NO <script>, NO event attributes.
- When user asks for 3 alternatives (or generateAlternatives=true): set editType="alternatives" and populate alternatives[] with 3 genuinely distinct, high-craft options. In SELECTED_ELEMENT_ONLY mode, each alternative should include updatedHtml. In WHOLE_WEBSITE mode, each alternative MUST include designSystemPatch WITH explicit hex values in designSystemPatch.colors (primary, accent, background, surface, text, textMuted, border) plus matching presetId when applicable, and/or insertedSections (never updatedHtml alone in WHOLE_WEBSITE mode).
- When adding a new section (like "Add a pricing section"), set editType="insert_sections" and provide 1-2 structured SectionSpec entries in insertedSections[] aligned with activeDesignSystem.
- When user requests a visual theme / palette / typography shift (like "Change to dark luxury theme" or "Improve typography"), set editType="design_system_update" and populate designSystemPatch INCLUDING explicit designSystemPatch.colors hex codes AND presetId (if matching one of electric-violet, midnight-studio, clean-editorial, modern-business, soft-minimal, neo-brutalist, luxury-black, fresh-creative, tech-cyan) so content/structure stays intact!`;

  const { result: parsed } = await executeAIWithModelFallback(
    config,
    '/api/edit-website',
    async (model) => {
      const response = await ai.models.generateContent({
        model,
        contents: editInstruction,
        config: {
          systemInstruction:
            'You output strictly valid JSON website edit proposals for a visual editor. Never output JavaScript, scripts, markdown code fences, or destructive full-site wipes when a targeted edit is asked.',
          responseMimeType: 'application/json',
          responseSchema: EDIT_WEBSITE_SCHEMA,
          temperature: 0.4,
        },
      });

      return parseProviderJson(response.text || '');
    }
  );

  const editType = parsed.editType;
  if (
    editType !== 'element_replace' &&
    editType !== 'insert_sections' &&
    editType !== 'design_system_update' &&
    editType !== 'alternatives'
  ) {
    throw new Error('Unsupported AI edit proposal type returned.');
  }

  const sanitizedAlts: AIEditAlternative[] | undefined = Array.isArray(parsed.alternatives)
    ? parsed.alternatives.slice(0, 3).map((alt: any, idx: number) => ({
        id: String(alt?.id || `alt-${idx + 1}`),
        label: String(alt?.label || `Option ${idx + 1}`),
        description: String(alt?.description || 'Proposed alternative variation'),
        updatedHtml: sanitizeHtmlFragment(alt?.updatedHtml),
        insertedSections: Array.isArray(alt?.insertedSections)
          ? (alt.insertedSections.map((s: any, j: number) => normalizeSection(s, j)).filter(Boolean) as SectionSpec[])
          : undefined,
        designSystemPatch:
          alt?.designSystemPatch && typeof alt.designSystemPatch === 'object'
            ? alt.designSystemPatch
            : undefined,
      }))
    : undefined;

  const insertedSections = Array.isArray(parsed.insertedSections)
    ? (parsed.insertedSections.map((s: any, i: number) => normalizeSection(s, i)).filter(Boolean) as SectionSpec[])
    : undefined;

  const cleanResult: AIEditResponse = {
    success: true,
    summary: String(parsed.summary || 'Proposed visual update ready for preview.'),
    editType,
    updatedHtml: sanitizeHtmlFragment(parsed.updatedHtml),
    insertedSections,
    designSystemPatch: parsed.designSystemPatch,
    alternatives: sanitizedAlts,
  };

  if (cleanResult.editType === 'element_replace' && !cleanResult.updatedHtml) {
    throw new Error('AI element replacement returned no HTML content.');
  }
  if (cleanResult.editType === 'insert_sections' && (!cleanResult.insertedSections || cleanResult.insertedSections.length === 0)) {
    throw new Error('AI section insertion proposal returned no valid sections.');
  }

  return cleanResult;
}

export { buildFriendlyGeminiError };
