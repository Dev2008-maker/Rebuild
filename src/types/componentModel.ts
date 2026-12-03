/**
 * Universal component schema for VisualForge studio modes (Website & Mobile App).
 * Serializable to JSON for local persistence, templating, and future multi-platform code generation.
 */

export type StudioMode = 'website' | 'webapp' | 'backend' | 'mobile' | 'three3d';

export type MobileNavigationPattern = 'stack' | 'bottom-tabs';

export type ComponentType =
  // Basic
  | 'Text'
  | 'Heading'
  | 'Image'
  | 'Icon'
  | 'Button'
  | 'Divider'
  | 'Spacer'
  | 'Badge'
  | 'Avatar'
  // Layout
  | 'Container'
  | 'Row'
  | 'Column'
  | 'Grid'
  | 'ScrollView'
  | 'SafeArea'
  | 'Card'
  | 'ProductCard'
  // Forms
  | 'Input'
  | 'PasswordInput'
  | 'Checkbox'
  | 'Switch'
  | 'Radio'
  | 'SelectInput'
  | 'DatePicker'
  // Navigation
  | 'Navigation'
  | 'TopBar'
  | 'BackButton'
  | 'BottomNav'
  | 'TabBar'
  | 'Drawer'
  // App Elements
  | 'List'
  | 'SearchBar'
  | 'ProfileCard'
  | 'Notification'
  | 'ProgressBar'
  | 'Chart'
  | 'MediaCard';

export interface ComponentStyles {
  fontSize?: string;
  fontWeight?: string;
  color?: string;
  backgroundColor?: string;
  borderColor?: string;
  borderWidth?: string;
  borderRadius?: string;
  padding?: string;
  margin?: string;
  width?: string;
  height?: string;
  minHeight?: string;
  textAlign?: 'left' | 'center' | 'right';
  display?: 'flex' | 'block' | 'none';
  flexDirection?: 'row' | 'column';
  justifyContent?: string;
  alignItems?: string;
  gap?: string;
  opacity?: string;
  lineHeight?: string;
  letterSpacing?: string;
  [key: string]: string | undefined;
}

export interface ButtonAction {
  type: 'navigate' | 'back' | 'submit' | 'alert' | 'link' | 'none';
  targetScreenId?: string;
  alertMessage?: string;
  submitMessage?: string;
  url?: string;
}

export interface NavItemConfig {
  label: string;
  icon?: string;
  targetScreenId?: string;
}

export interface SelectOption {
  label: string;
  value: string;
}

export interface ComponentProperties {
  content?: string;
  placeholder?: string;
  label?: string;
  title?: string;
  description?: string;
  src?: string;
  alt?: string;
  url?: string;
  action?: ButtonAction;
  listItems?: string[];
  navItems?: NavItemConfig[];
  options?: SelectOption[];
  checked?: boolean;
  enabled?: boolean;
  selected?: string;
  badge?: string;
  icon?: string;
  price?: string;
  originalPrice?: string;
  rating?: number;
  subtitle?: string;
  level?: 1 | 2 | 3 | 4;
  inputType?: 'text' | 'email' | 'number' | 'password';
  progress?: number;
  chartValues?: number[];
  chartLabels?: string[];
  dateValue?: string;
  duration?: string;
  columns?: number;
  severity?: 'info' | 'success' | 'warning';
  email?: string;
  iconSize?: number;
  iconColor?: string;
  [key: string]: any;
}

export interface VFElement {
  id: string;
  type: ComponentType;
  name: string;
  properties: ComponentProperties;
  styles: ComponentStyles;
  children?: VFElement[];
}

export interface VFScreen {
  id: string;
  name: string;
  width?: number;
  height?: number;
  backgroundColor?: string;
  elements: VFElement[];
}

export interface MobileAppProject {
  id: string;
  name: string;
  screens: VFScreen[];
  activeScreenId: string;
  initialScreenId?: string;
  navigationPattern?: MobileNavigationPattern;
  selectedElementId?: string | null;
}
