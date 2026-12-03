import type { MobileNavigationPattern, StudioMode, VFScreen } from './componentModel';
import type {
  ProjectAssetItem,
  ProjectDesignSystem,
  ReusableComponentItem,
} from './designSystem';
import type { WebsitePlan } from './aiWebsite';
import type { WebAppFile, WebAppRoute, WebAppBackendBlueprint } from './webApp';

export type ProjectType = StudioMode; // 'website' | 'webapp' | 'backend' | 'mobile' | 'three3d'

export interface ProjectCapabilities {
  hasPages: boolean;
  hasRoutes: boolean;
  hasCodeFiles: boolean;
  hasBackend: boolean;
  hasAuth: boolean;
  hasDatabase: boolean;
  hasStorage: boolean;
}

export interface ProjectVersionSnapshot {
  id: string;
  label: string;
  savedAt: string;
  html?: string;
  css?: string;
  routesCount?: number;
  filesCount?: number;
}

export interface VFProjectMetadata {
  id: string;
  name: string;
  type: ProjectType;
  capabilities?: ProjectCapabilities;
  createdAt: string;
  updatedAt: string;
  autosaveAt?: string;
  summary?: string;
  templateId?: string;
  thumbnailColor?: string;
}

export interface UnifiedProjectData {
  // Visual Editor (GrapesJS) state
  projectData?: Record<string, unknown>;
  html?: string;
  css?: string;
  js?: string;
  designSystem?: ProjectDesignSystem;
  reusableComponents?: ReusableComponentItem[];
  assets?: ProjectAssetItem[];
  aiPlan?: WebsitePlan;
  // Interactive App / Code / Routes / Backend Blueprint state
  prompt?: string;
  description?: string;
  architectureSummary?: string;
  routes?: WebAppRoute[];
  files?: WebAppFile[];
  activeRouteId?: string;
  activeFilePath?: string;
  backendBlueprint?: WebAppBackendBlueprint;
  historySnapshots?: ProjectVersionSnapshot[];
}

export type VFWebsiteProjectData = UnifiedProjectData;

export interface VFWebAppProjectData extends UnifiedProjectData {
  routes: WebAppRoute[];
  files: WebAppFile[];
}

export interface VFMobileProjectData {
  screens: VFScreen[];
  activeScreenId?: string;
  initialScreenId?: string;
  navigationPattern?: MobileNavigationPattern;
}

export interface VFProject<T = UnifiedProjectData | VFWebAppProjectData | VFMobileProjectData>
  extends VFProjectMetadata {
  data: T;
}

export type ProjectSortOption =
  | 'updated_desc'
  | 'updated_asc'
  | 'name_asc'
  | 'name_desc';
