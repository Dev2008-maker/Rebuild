export type BackendColumnType =
  | 'text'
  | 'number'
  | 'boolean'
  | 'email'
  | 'timestamp'
  | 'json'
  | 'relation';

export type TableAccessPolicy =
  | 'public_read'
  | 'authenticated'
  | 'owner_only'
  | 'admin_only';

export interface BackendColumn {
  id: string;
  name: string;
  type: BackendColumnType;
  required?: boolean;
  unique?: boolean;
  relationTable?: string;
}

export interface BackendTable {
  id: string;
  name: string;
  description?: string;
  accessPolicy: TableAccessPolicy;
  columns: BackendColumn[];
  createdAt: string;
  updatedAt: string;
}

export interface BackendRecord {
  id: string;
  tableId: string;
  data: Record<string, unknown>;
  ownerUserId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BackendUserPublic {
  id: string;
  email: string;
  fullName: string;
  role: 'admin' | 'editor' | 'user';
  emailVerified: boolean;
  status: 'active' | 'pending' | 'disabled';
  createdAt: string;
  lastLoginAt?: string;
}

export interface BackendStorageFile {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  bucket: string;
  isPublic: boolean;
  createdAt: string;
}

export type BackendHttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type BackendHandlerType =
  | 'table_list'
  | 'table_create'
  | 'table_update'
  | 'table_delete'
  | 'custom_json';

export interface BackendEndpoint {
  id: string;
  method: BackendHttpMethod;
  path: string;
  description: string;
  handlerType: BackendHandlerType;
  tableId?: string;
  requireAuth: boolean;
  allowedRoles?: Array<'admin' | 'editor' | 'user'>;
  requestSchemaJson?: string;
  responseTemplateJson?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BackendEmailLog {
  id: string;
  to: string;
  subject: string;
  templateType: 'verification' | 'password_reset' | 'transactional' | 'notification';
  bodyPreview: string;
  deliveryMode: 'local_log' | 'smtp_sent';
  createdAt: string;
}

export interface BackendEnvVarPublic {
  id: string;
  key: string;
  maskedValue: string;
  scope: 'server' | 'client_public';
  updatedAt: string;
}

export interface BackendAuthConfig {
  allowPublicSignup: boolean;
  requireEmailVerification: boolean;
  defaultRole: 'user' | 'editor';
}

export interface BackendIntegrationStatus {
  id: 'database' | 'auth' | 'storage' | 'email' | 'payments' | 'oauth' | 'supabase';
  name: string;
  mode: 'built_in_active' | 'configured' | 'requires_env_setup';
  summary: string;
  requiredEnvVars: string[];
}

export interface ProjectBackendState {
  projectId: string;
  authConfig: BackendAuthConfig;
  tables: BackendTable[];
  recordsByTable: Record<string, BackendRecord[]>;
  users: BackendUserPublic[];
  storageFiles: BackendStorageFile[];
  endpoints: BackendEndpoint[];
  emailLogs: BackendEmailLog[];
  envVars: BackendEnvVarPublic[];
  integrations: BackendIntegrationStatus[];
}
