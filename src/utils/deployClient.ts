import type { ExportFileEntry } from './exportWebsite';

export type DeploymentProviderId = 'vercel' | 'netlify' | 'cloudflare';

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
  status: 'validating' | 'uploading' | 'building' | 'published' | 'failed' | 'rolled_back';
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

const WORKSPACE_SESSION_KEY = 'vf_workspace_session_id';

/** Obtains or generates an opaque workspace authorization session ID (NOT a hosting secret). */
export function getWorkspaceSessionId(): string {
  try {
    let existing = localStorage.getItem(WORKSPACE_SESSION_KEY);
    if (existing && existing.length >= 16) return existing;
    const generated =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? `${crypto.randomUUID()}-${Date.now()}`
        : `vf-sess-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem(WORKSPACE_SESSION_KEY, generated);
    return generated;
  } catch {
    return `vf-ephemeral-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function exportFilesToDeployPayloads(files: ExportFileEntry[]): Array<{
  path: string;
  content: string;
  encoding: 'utf-8' | 'base64';
}> {
  return files.map((f) => {
    if (f.content instanceof Uint8Array) {
      return {
        path: f.path,
        content: uint8ToBase64(f.content),
        encoding: 'base64',
      };
    }
    return {
      path: f.path,
      content: f.content,
      encoding: 'utf-8',
    };
  });
}

async function deployFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'X-VF-Session': getWorkspaceSessionId(),
      ...(init?.headers || {}),
    },
  });
  const data = (await res.json()) as T & { success?: boolean; error?: string };
  if (!res.ok || data?.success === false) {
    throw new Error(data?.error || `Deployment request failed (${res.status}).`);
  }
  return data;
}

export async function fetchDeployProviders(): Promise<ProviderPublicInfo[]> {
  const res = await deployFetch<{ providers: ProviderPublicInfo[] }>('/api/deploy/providers');
  return res.providers;
}

export async function connectHostingProvider(payload: {
  provider: DeploymentProviderId;
  token?: string;
  accountId?: string;
  useServerEnv?: boolean;
  acknowledgedCostTerms: boolean;
}): Promise<{ provider: DeploymentProviderId; accountLabel: string }> {
  return await deployFetch('/api/deploy/connect', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function disconnectHostingProvider(provider: DeploymentProviderId): Promise<void> {
  await deployFetch('/api/deploy/disconnect', {
    method: 'POST',
    body: JSON.stringify({ provider }),
  });
}

export async function fetchDeployHistory(projectId?: string): Promise<{
  deployments: DeploymentRecord[];
  domains: CustomDomainRecord[];
}> {
  const qs = projectId ? `?projectId=${encodeURIComponent(projectId)}` : '';
  return await deployFetch(`/api/deploy/history${qs}`);
}

export async function fetchSubdomainBlueprint(slug: string): Promise<SubdomainBlueprintInfo> {
  const res = await deployFetch<{ blueprint: SubdomainBlueprintInfo }>(
    `/api/deploy/subdomain-blueprint?slug=${encodeURIComponent(slug)}`
  );
  return res.blueprint;
}

export async function publishWebsiteBundle(payload: {
  projectId: string;
  projectName: string;
  siteSlug: string;
  provider: DeploymentProviderId;
  environment: 'production' | 'preview';
  files: ExportFileEntry[];
}): Promise<DeploymentRecord> {
  const res = await fetch('/api/deploy/publish', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-VF-Session': getWorkspaceSessionId(),
    },
    body: JSON.stringify({
      ...payload,
      files: exportFilesToDeployPayloads(payload.files),
    }),
  });
  const data = (await res.json()) as {
    success?: boolean;
    record?: DeploymentRecord;
    error?: string;
  };
  if (data.record) return data.record;
  throw new Error(data.error || `Publish failed (${res.status}).`);
}

export async function rollbackDeploymentById(
  deploymentId: string
): Promise<{ record: DeploymentRecord; message: string }> {
  return await deployFetch('/api/deploy/rollback', {
    method: 'POST',
    body: JSON.stringify({ deploymentId }),
  });
}

export async function attachCustomDomain(payload: {
  projectId: string;
  provider: DeploymentProviderId;
  domain: string;
  siteSlug: string;
}): Promise<CustomDomainRecord> {
  const res = await deployFetch<{ domain: CustomDomainRecord }>('/api/deploy/domains', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.domain;
}

export async function verifyCustomDomainStatus(domainId: string): Promise<CustomDomainRecord> {
  const res = await deployFetch<{ domain: CustomDomainRecord }>('/api/deploy/domains/verify', {
    method: 'POST',
    body: JSON.stringify({ domainId }),
  });
  return res.domain;
}
