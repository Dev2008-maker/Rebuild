import type { ProjectDesignSystem } from './designSystem';

export type WebsiteType = 'portfolio' | 'business' | 'landing' | 'blog';

export type WebsiteCategory =
  | 'portfolio'
  | 'business'
  | 'saas'
  | 'ecommerce'
  | 'education'
  | 'college'
  | 'restaurant'
  | 'agency'
  | 'blog'
  | 'personal-brand'
  | 'event'
  | 'landing';

export type DesignStyle =
  | 'minimal'
  | 'modern'
  | 'editorial'
  | 'luxury'
  | 'brutalist'
  | 'creative'
  | 'corporate'
  | 'playful'
  | 'technology'
  | 'glass-inspired';

export type ResponsivePreference = 'mobile-first' | 'fluid-grid' | 'desktop-editorial';

export type WebsiteTheme = 'light' | 'dark' | 'minimal';

export type SectionType =
  | 'Navbar'
  | 'Hero'
  | 'About'
  | 'Services'
  | 'Features'
  | 'Portfolio'
  | 'Testimonials'
  | 'Pricing'
  | 'FAQ'
  | 'Cards'
  | 'Image'
  | 'CallToAction'
  | 'Contact'
  | 'Footer'
  | 'Text';

export interface CardItem {
  title: string;
  description: string;
  tag?: string;
  price?: string;
  features?: string[];
  linkText?: string;
  linkUrl?: string;
  imageUrl?: string;
  authorRole?: string;
}

export interface SectionSpec {
  type: SectionType;
  id?: string;
  heading?: string;
  subheading?: string;
  content?: string;
  buttonLabel?: string;
  buttonUrl?: string;
  secondaryButtonLabel?: string;
  secondaryButtonUrl?: string;
  cards?: CardItem[];
  imageUrl?: string;
  imageAlt?: string;
  navLinks?: Array<{ label: string; url: string }>;
  contactEmail?: string;
  contactNote?: string;
  highlighted?: boolean;
  // 3D & Motion attributes
  is3D?: boolean;
  object3D?: 'cube' | 'sphere' | 'gem' | 'torus' | 'particles' | 'card';
  motionEffect?: 'mouse-follow' | 'float' | 'spin' | 'scroll-trigger' | 'pulse';
  materialStyle?: 'hologram' | 'glass' | 'neon' | 'wireframe' | 'minimal';
}

export interface ThemeColors {
  primary: string;
  secondary?: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  border: string;
}

export interface WebsitePlan {
  purpose: string;
  targetAudience: string;
  navigation: Array<{ label: string; url: string }>;
  contentHierarchy: string[];
  visualDirection: string;
  responsiveBehavior: string;
}

export interface PageSpec {
  id: string;
  name: string;
  slug: string;
  isHome?: boolean;
  sections: SectionSpec[];
}

export interface WebsiteSpec {
  title: string;
  type: WebsiteType;
  category?: WebsiteCategory;
  designStyle?: DesignStyle;
  responsivePreference?: ResponsivePreference;
  theme: WebsiteTheme;
  colors: ThemeColors;
  typography: {
    fontFamily: string;
    headingFont?: string;
    baseFontSize?: string;
    headingWeight?: string;
  };
  shape?: {
    borderRadius?: string;
    cardRadius?: string;
    buttonRadius?: string;
  };
  websitePlan?: WebsitePlan;
  pages?: PageSpec[];
  sections: SectionSpec[];
  is3D?: boolean;
  scenePreset?: 'holographic-agency' | 'web3-cyber' | 'minimal-sculpture';
  primary3DObject?: 'cube' | 'sphere' | 'gem' | 'torus' | 'particles';
}

export interface AIGenerationRequest {
  prompt: string;
  category?: WebsiteCategory;
  designStyle?: DesignStyle;
  type?: WebsiteType;
  theme?: WebsiteTheme;
  colorPreference?: string;
  typographyPreference?: string;
  requestedPages?: string[];
  responsivePreference?: ResponsivePreference;
  referenceUrl?: string;
  referenceImageBase64?: string;
  referenceImageMimeType?: string;
  activeDesignSystem?: ProjectDesignSystem;
}

export interface AIGenerationResponse {
  success: boolean;
  spec?: WebsiteSpec;
  error?: string;
  message?: string;
}

export type AIEditMode = 'element' | 'website';

export interface AIEditRequest {
  instruction: string;
  mode: AIEditMode;
  selectedHtml?: string;
  selectedTag?: string;
  selectedName?: string;
  pageNames?: string[];
  currentSectionsSummary?: string;
  currentHtmlSnippet?: string;
  activeDesignSystem?: ProjectDesignSystem;
  generateAlternatives?: boolean;
}

export interface AIEditAlternative {
  id: string;
  label: string;
  description: string;
  updatedHtml?: string;
  insertedSections?: SectionSpec[];
  designSystemPatch?: {
    presetId?: string;
    presetName?: string;
    colors?: Partial<ProjectDesignSystem['colors']>;
    typography?: Partial<ProjectDesignSystem['typography']>;
    spacing?: Partial<ProjectDesignSystem['spacing']>;
    shape?: Partial<ProjectDesignSystem['shape']>;
  };
}

export interface AIEditResponse {
  success: boolean;
  summary?: string;
  editType?: 'element_replace' | 'insert_sections' | 'design_system_update' | 'alternatives';
  updatedHtml?: string;
  insertedSections?: SectionSpec[];
  designSystemPatch?: AIEditAlternative['designSystemPatch'];
  alternatives?: AIEditAlternative[];
  error?: string;
  message?: string;
}
