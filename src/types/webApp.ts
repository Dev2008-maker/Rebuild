import type { ProjectDesignSystem } from './designSystem';
import type { BackendColumnType, BackendHttpMethod, BackendHandlerType, TableAccessPolicy } from './backend';

export type WebAppFileLanguage = 'tsx' | 'ts' | 'css' | 'json' | 'html' | 'sql' | 'md';

export interface WebAppFile {
  path: string;
  language: WebAppFileLanguage;
  content: string;
}

export interface WebAppRoute {
  id: string;
  path: string;
  title: string;
  componentName: string;
  filePath: string;
  requiresAuth?: boolean;
  description?: string;
}

export interface WebAppSuggestedTable {
  name: string;
  description?: string;
  accessPolicy: TableAccessPolicy;
  columns: Array<{
    name: string;
    type: BackendColumnType;
    required?: boolean;
  }>;
  seedRows?: Array<Record<string, unknown>>;
}

export interface WebAppSuggestedEndpoint {
  method: BackendHttpMethod;
  path: string;
  description: string;
  handlerType: BackendHandlerType;
  tableName?: string;
  requireAuth?: boolean;
}

export interface WebAppBackendBlueprint {
  databaseNeeded: boolean;
  authRequired: boolean;
  authRoles?: Array<'admin' | 'editor' | 'user'>;
  tables: WebAppSuggestedTable[];
  endpoints: WebAppSuggestedEndpoint[];
  storageBuckets?: string[];
}

export interface WebAppSpec {
  title: string;
  slug: string;
  description: string;
  architectureSummary: string;
  designSystem?: ProjectDesignSystem;
  routes: WebAppRoute[];
  files: WebAppFile[];
  backendBlueprint?: WebAppBackendBlueprint;
}

export interface WebAppGenerationRequest {
  prompt: string;
  projectName?: string;
  designStyle?: string;
  requestedPages?: string[];
  requestedFeatures?: string[];
  databaseNeeded?: boolean;
  authNeeded?: boolean;
  activeDesignSystem?: ProjectDesignSystem;
}

export interface WebAppCompileDiagnostic {
  file: string;
  line: number;
  column: number;
  message: string;
}

export interface WebAppCompileResult {
  success: boolean;
  previewHtml?: string;
  diagnostics: WebAppCompileDiagnostic[];
  runtimeError?: string;
}
