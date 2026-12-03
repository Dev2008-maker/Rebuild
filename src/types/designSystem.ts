export interface DesignTokenPalette {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  border: string;
  success: string;
  warning: string;
  error: string;
}

export interface DesignTokenTypography {
  headingFont: string;
  bodyFont: string;
  baseFontSize: string;
  h1Size: string;
  h2Size: string;
  headingWeight: string;
  bodyWeight: string;
  lineHeight: string;
  letterSpacing: string;
}

export interface DesignTokenSpacing {
  sm: string;
  md: string;
  lg: string;
  sectionPaddingY: string;
  containerMaxWidth: string;
}

export type ElevationPreset = 'flat' | 'soft' | 'elevated' | 'brutal';

export interface DesignTokenShape {
  borderRadius: string;
  cardRadius: string;
  buttonRadius: string;
  borderWidth: string;
  shadowSm: string;
  shadowMd: string;
  elevation: ElevationPreset;
}

export interface BreakpointTokenOverride {
  containerMaxWidth?: string;
  sectionPaddingY?: string;
  h1Size?: string;
  baseFontSize?: string;
  spaceLg?: string;
}

export interface ResponsiveDesignOverrides {
  tablet: BreakpointTokenOverride;
  mobile: BreakpointTokenOverride;
}

export interface ProjectDesignSystem {
  presetId: string;
  presetName: string;
  colors: DesignTokenPalette;
  typography: DesignTokenTypography;
  spacing: DesignTokenSpacing;
  shape: DesignTokenShape;
  responsiveOverrides: ResponsiveDesignOverrides;
}

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  category: string;
  isCustom?: boolean;
  designSystem: Omit<ProjectDesignSystem, 'presetId' | 'presetName'>;
}

export type ReusableComponentCategory =
  | 'Navbar'
  | 'Hero'
  | 'Features'
  | 'Pricing'
  | 'Testimonials'
  | 'CTA'
  | 'Footer'
  | 'Contact'
  | 'Custom';

export interface ReusableComponentItem {
  id: string;
  name: string;
  category: ReusableComponentCategory;
  description: string;
  html: string;
  css: string;
  createdAt: string;
  updatedAt: string;
}

export type AssetKind = 'image' | 'icon' | 'font' | 'video' | 'file';

export interface ProjectAssetItem {
  id: string;
  name: string;
  kind: AssetKind;
  category: string;
  url: string;
  mimeType?: string;
  sizeBytes?: number;
  width?: number;
  height?: number;
  alt: string;
  licenseNote: string;
  source?: 'uploaded' | 'curated' | 'ai-generated' | 'external';
  createdAt: string;
}
