export type DeploymentProviderId = 'vercel' | 'netlify' | 'cloudflare';

export type DeploymentStatus =
  | 'validating'
  | 'uploading'
  | 'building'
  | 'published'
  | 'failed'
  | 'rolled_back';

export interface DeployFilePayload {
  path: string;
  content: string;
  encoding: 'utf-8' | 'base64';
}

export interface ProviderCredentials {
  provider: DeploymentProviderId;
  token: string;
  accountId?: string;
  accountLabel: string;
  source: 'session' | 'server-env';
}

export interface ProviderPublicInfo {
  id: DeploymentProviderId;
  name: string;
  tagline: string;
  connected: boolean;
  hasServerEnvToken: boolean;
  accountLabel?: string;
  supportsRollback: boolean;
  supportsCustomDomains: boolean;
  freeTierSummary: string;
  potentialChargesNote: string;
  requiredScopes: string;
  docsUrl: string;
}

export interface DeploymentRecord {
  id: string;
  projectId: string;
  projectName: string;
  siteSlug: string;
  provider: DeploymentProviderId;
  environment: 'production' | 'preview';
  buildVersion: number;
  status: DeploymentStatus;
  url?: string;
  inspectorUrl?: string;
  providerProjectId?: string;
  providerDeploymentId?: string;
  createdAt: string;
  updatedAt: string;
  errorMessage?: string;
  fileCount: number;
  totalBytes: number;
}

export interface CustomDomainRecord {
  id: string;
  domain: string;
  projectId: string;
  provider: DeploymentProviderId;
  providerProjectId?: string;
  verified: boolean;
  sslStatus: 'pending' | 'provisioning' | 'active' | 'error';
  dnsInstructions: Array<{
    type: 'A' | 'CNAME' | 'TXT';
    name: string;
    value: string;
    reason: string;
  }>;
  errorMessage?: string;
  updatedAt: string;
}

export interface SubdomainBlueprintInfo {
  configured: boolean;
  managedDomain: string | null;
  exampleFormat: string;
  statusLabel: string;
  requirementsChecklist: Array<{
    key: string;
    label: string;
    satisfied: boolean;
    detail: string;
  }>;
  securityNotes: string[];
}
