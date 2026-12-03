import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  CustomDomainRecord,
  DeploymentProviderId,
  DeploymentRecord,
  DeployFilePayload,
  ProviderCredentials,
  ProviderPublicInfo,
  SubdomainBlueprintInfo,
} from './types.ts';
import { getProviderAdapter } from './providers.ts';

interface VaultSessionBucket {
  credentials: Partial<Record<DeploymentProviderId, ProviderCredentials>>;
  envAuthorized: Partial<Record<DeploymentProviderId, boolean>>;
  deployments: DeploymentRecord[];
  domains: CustomDomainRecord[];
}

interface ServerVaultFile {
  sessions: Record<string, VaultSessionBucket>;
}

const VAULT_BASE_DIR =
  process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME ? os.tmpdir() : process.cwd();
const VAULT_FILE_PATH = path.resolve(VAULT_BASE_DIR, '.vf-server-deploy-vault.json');

const ALLOWED_STATIC_EXTENSIONS = new Set([
  '.html',
  '.htm',
  '.css',
  '.js',
  '.mjs',
  '.json',
  '.svg',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.ico',
  '.woff',
  '.woff2',
  '.txt',
  '.xml',
  '.webmanifest',
]);

const FORBIDDEN_PATTERNS = ['..', '\\', '\0'];

const PROVIDER_METADATA: Record<
  DeploymentProviderId,
  Omit<ProviderPublicInfo, 'connected' | 'hasServerEnvToken' | 'accountLabel'>
> = {
  vercel: {
    id: 'vercel',
    name: 'Vercel',
    tagline: 'Instant global Edge deployments with preview & production URLs',
    supportsRollback: true,
    supportsCustomDomains: true,
    freeTierSummary: 'Hobby plan includes unlimited static sites, HTTPS & vercel.app subdomains.',
    potentialChargesNote: 'Commercial/team usage or excess bandwidth may require paid Vercel Pro.',
    requiredScopes: 'Personal Access Token with project & deployment write scope.',
    docsUrl: 'https://vercel.com/account/tokens',
  },
  netlify: {
    id: 'netlify',
    name: 'Netlify',
    tagline: 'Atomic static site deploys with instant rollbacks and DNS management',
    supportsRollback: true,
    supportsCustomDomains: true,
    freeTierSummary: 'Starter plan includes 100 GB bandwidth/month and netlify.app URLs.',
    potentialChargesNote: 'Extra team seats or bandwidth beyond free quota incur usage charges.',
    requiredScopes: 'Netlify Personal Access Token (OAuth/PAT).',
    docsUrl: 'https://app.netlify.com/user/applications#personal-access-tokens',
  },
  cloudflare: {
    id: 'cloudflare',
    name: 'Cloudflare Pages',
    tagline: 'Direct upload edge publishing on *.pages.dev with unlimited static bandwidth',
    supportsRollback: true,
    supportsCustomDomains: true,
    freeTierSummary: 'Free tier offers unlimited bandwidth/requests on *.pages.dev.',
    potentialChargesNote: 'Paid Workers/KV/Pro zone add-ons apply only if separately enabled.',
    requiredScopes: 'Account ID + API Token with "Cloudflare Pages: Edit" permission.',
    docsUrl: 'https://dash.cloudflare.com/profile/api-tokens',
  },
};

function readVault(): ServerVaultFile {
  try {
    if (fs.existsSync(VAULT_FILE_PATH)) {
      const raw = fs.readFileSync(VAULT_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as ServerVaultFile;
      if (parsed && typeof parsed.sessions === 'object') {
        return parsed;
      }
    }
  } catch {
    // Fallback cleanly if vault missing or corrupted
  }
  return { sessions: {} };
}

function writeVault(vault: ServerVaultFile): void {
  try {
    fs.writeFileSync(VAULT_FILE_PATH, JSON.stringify(vault, null, 2), { mode: 0o600 });
  } catch (err) {
    console.error('[DeployService] Unable to persist server vault:', err);
  }
}

export function hashSessionKey(rawSessionId?: string): string {
  const clean = (rawSessionId || '').trim();
  if (!clean || clean.length < 12) {
    throw new Error('UNAUTHORIZED_SESSION: Missing valid workspace authorization session.');
  }
  return crypto.createHash('sha256').update(clean).digest('hex');
}

function getOrCreateSessionBucket(vault: ServerVaultFile, sessionHash: string): VaultSessionBucket {
  if (!vault.sessions[sessionHash]) {
    vault.sessions[sessionHash] = {
      credentials: {},
      envAuthorized: {},
      deployments: [],
      domains: [],
    };
  }
  return vault.sessions[sessionHash];
}

function getEnvTokenForProvider(provider: DeploymentProviderId): { token?: string; accountId?: string } {
  if (provider === 'vercel') {
    return { token: process.env.VERCEL_TOKEN?.trim() };
  }
  if (provider === 'netlify') {
    return { token: process.env.NETLIFY_AUTH_TOKEN?.trim() || process.env.NETLIFY_TOKEN?.trim() };
  }
  if (provider === 'cloudflare') {
    return {
      token: process.env.CLOUDFLARE_API_TOKEN?.trim(),
      accountId: process.env.CLOUDFLARE_ACCOUNT_ID?.trim(),
    };
  }
  return {};
}

function resolveSessionCredentials(
  bucket: VaultSessionBucket,
  provider: DeploymentProviderId
): ProviderCredentials | null {
  const explicit = bucket.credentials[provider];
  if (explicit?.token) {
    return explicit;
  }
  if (bucket.envAuthorized[provider]) {
    const envCfg = getEnvTokenForProvider(provider);
    if (envCfg.token) {
      return {
        provider,
        token: envCfg.token,
        accountId: envCfg.accountId,
        accountLabel: 'Server Environment Credential',
        source: 'server-env',
      };
    }
  }
  return null;
}

export function listProvidersForSession(rawSessionId?: string): ProviderPublicInfo[] {
  const sessionHash = hashSessionKey(rawSessionId);
  const vault = readVault();
  const bucket = getOrCreateSessionBucket(vault, sessionHash);

  return (['vercel', 'netlify', 'cloudflare'] as DeploymentProviderId[]).map((id) => {
    const meta = PROVIDER_METADATA[id];
    const resolved = resolveSessionCredentials(bucket, id);
    const envCfg = getEnvTokenForProvider(id);
    const hasServerEnvToken = Boolean(
      envCfg.token && (id !== 'cloudflare' || envCfg.accountId)
    );

    return {
      ...meta,
      connected: Boolean(resolved?.token),
      hasServerEnvToken,
      accountLabel: resolved?.accountLabel,
    };
  });
}

export async function connectProviderForSession(
  rawSessionId: string | undefined,
  input: {
    provider: DeploymentProviderId;
    token?: string;
    accountId?: string;
    useServerEnv?: boolean;
    acknowledgedCostTerms?: boolean;
  }
): Promise<{ provider: DeploymentProviderId; accountLabel: string }> {
  const sessionHash = hashSessionKey(rawSessionId);
  if (!input.acknowledgedCostTerms) {
    throw new Error('AUTHORIZATION_REQUIRED: Acknowledge provider terms and free-tier boundaries first.');
  }

  const adapter = getProviderAdapter(input.provider);
  const vault = readVault();
  const bucket = getOrCreateSessionBucket(vault, sessionHash);

  if (input.useServerEnv) {
    const envCfg = getEnvTokenForProvider(input.provider);
    if (!envCfg.token) {
      throw new Error(`No server environment token configured for ${input.provider}.`);
    }
    const verified = await adapter.verifyCredentials(envCfg.token, envCfg.accountId);
    bucket.envAuthorized[input.provider] = true;
    delete bucket.credentials[input.provider];
    writeVault(vault);
    return { provider: input.provider, accountLabel: verified.accountLabel };
  }

  const cleanToken = (input.token || '').trim();
  if (!cleanToken) {
    throw new Error('API token is required to authorize hosting provider.');
  }

  const verified = await adapter.verifyCredentials(cleanToken, input.accountId);
  bucket.credentials[input.provider] = {
    provider: input.provider,
    token: cleanToken,
    accountId: verified.extraAccountId || input.accountId?.trim(),
    accountLabel: verified.accountLabel,
    source: 'session',
  };
  writeVault(vault);
  return { provider: input.provider, accountLabel: verified.accountLabel };
}

export function disconnectProviderForSession(
  rawSessionId: string | undefined,
  provider: DeploymentProviderId
): void {
  const sessionHash = hashSessionKey(rawSessionId);
  const vault = readVault();
  const bucket = getOrCreateSessionBucket(vault, sessionHash);
  delete bucket.credentials[provider];
  delete bucket.envAuthorized[provider];
  writeVault(vault);
}

export function validateDeployFiles(files: DeployFilePayload[]): {
  safeFiles: DeployFilePayload[];
  totalBytes: number;
} {
  if (!Array.isArray(files) || files.length === 0) {
    throw new Error('INVALID_BUILD: Production build contains zero files.');
  }
  if (files.length > 160) {
    throw new Error('INVALID_BUILD: Build exceeds 160 file limit.');
  }

  const seenPaths = new Set<string>();
  const safeFiles: DeployFilePayload[] = [];
  let totalBytes = 0;
  let hasIndexHtml = false;

  for (const raw of files) {
    if (!raw || typeof raw.path !== 'string' || typeof raw.content !== 'string') {
      throw new Error('INVALID_BUILD: Malformed file payload.');
    }
    if (FORBIDDEN_PATTERNS.some((p) => raw.path.includes(p))) {
      throw new Error(`SECURITY_BLOCKED: Illegal path sequence in "${raw.path}".`);
    }
    const cleanPath = raw.path.replace(/^\/+/, '').trim();
    if (!cleanPath || seenPaths.has(cleanPath)) {
      throw new Error(`INVALID_BUILD: Duplicate or empty path "${raw.path}".`);
    }
    seenPaths.add(cleanPath);

    const ext = path.extname(cleanPath).toLowerCase();
    if (!ALLOWED_STATIC_EXTENSIONS.has(ext)) {
      throw new Error(`SECURITY_BLOCKED: Disallowed file type "${ext}" in "${cleanPath}".`);
    }
    if (cleanPath === 'index.html') {
      hasIndexHtml = true;
    }

    const encoding = raw.encoding === 'base64' ? 'base64' : 'utf-8';
    const byteLength =
      encoding === 'base64'
        ? Buffer.from(raw.content, 'base64').byteLength
        : Buffer.byteLength(raw.content, 'utf-8');

    if (byteLength > 5 * 1024 * 1024) {
      throw new Error(`INVALID_BUILD: File "${cleanPath}" exceeds 5 MB single-file limit.`);
    }
    totalBytes += byteLength;
    if (totalBytes > 25 * 1024 * 1024) {
      throw new Error('INVALID_BUILD: Total production bundle exceeds 25 MB upload budget.');
    }

    safeFiles.push({ path: cleanPath, content: raw.content, encoding });
  }

  if (!hasIndexHtml) {
    throw new Error('INVALID_BUILD: Production website must include root "index.html".');
  }

  return { safeFiles, totalBytes };
}

function sanitizeSiteSlug(raw: string): string {
  return (
    raw
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || `vf-site-${Date.now().toString().slice(-6)}`
  );
}

export async function publishWebsiteForSession(
  rawSessionId: string | undefined,
  input: {
    projectId: string;
    projectName: string;
    siteSlug?: string;
    provider: DeploymentProviderId;
    environment?: 'production' | 'preview';
    files: DeployFilePayload[];
  }
): Promise<DeploymentRecord> {
  const sessionHash = hashSessionKey(rawSessionId);
  const { safeFiles, totalBytes } = validateDeployFiles(input.files);

  const vault = readVault();
  const bucket = getOrCreateSessionBucket(vault, sessionHash);
  const creds = resolveSessionCredentials(bucket, input.provider);
  if (!creds) {
    throw new Error(
      `PROVIDER_NOT_CONNECTED: Connect and authorize ${PROVIDER_METADATA[input.provider].name} before publishing.`
    );
  }

  const projectId = (input.projectId || 'default').trim();
  const existingForProj = bucket.deployments.filter(
    (d) => d.projectId === projectId && d.provider === input.provider
  );
  const previousProviderProjId = existingForProj.find((d) => d.providerProjectId)?.providerProjectId;
  const nextVersion = existingForProj.length + 1;
  const siteSlug = sanitizeSiteSlug(input.siteSlug || input.projectName);
  const environment = input.environment === 'preview' ? 'preview' : 'production';
  const now = new Date().toISOString();

  const record: DeploymentRecord = {
    id: `dep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    projectId,
    projectName: input.projectName || 'VisualForge Site',
    siteSlug,
    provider: input.provider,
    environment,
    buildVersion: nextVersion,
    status: 'uploading',
    createdAt: now,
    updatedAt: now,
    fileCount: safeFiles.length,
    totalBytes,
  };

  try {
    const adapter = getProviderAdapter(input.provider);
    const result = await adapter.publishFiles(creds, {
      siteSlug,
      projectName: record.projectName,
      environment,
      files: safeFiles,
      existingProviderProjectId: previousProviderProjId,
    });

    record.status = result.status === 'failed' ? 'failed' : 'published';
    record.url = result.url;
    record.inspectorUrl = result.inspectorUrl;
    record.providerDeploymentId = result.providerDeploymentId;
    record.providerProjectId = result.providerProjectId;
    record.errorMessage = result.errorMessage;
    record.updatedAt = new Date().toISOString();

    bucket.deployments = [record, ...bucket.deployments].slice(0, 60);
    writeVault(vault);
    return record;
  } catch (err) {
    record.status = 'failed';
    record.errorMessage = err instanceof Error ? err.message : 'Deployment request failed.';
    record.updatedAt = new Date().toISOString();
    bucket.deployments = [record, ...bucket.deployments].slice(0, 60);
    writeVault(vault);
    return record;
  }
}

export function getDeploymentsForSession(
  rawSessionId: string | undefined,
  projectId?: string
): { deployments: DeploymentRecord[]; domains: CustomDomainRecord[] } {
  const sessionHash = hashSessionKey(rawSessionId);
  const vault = readVault();
  const bucket = getOrCreateSessionBucket(vault, sessionHash);
  return {
    deployments: projectId
      ? bucket.deployments.filter((d) => d.projectId === projectId)
      : bucket.deployments,
    domains: projectId ? bucket.domains.filter((d) => d.projectId === projectId) : bucket.domains,
  };
}

export async function rollbackDeploymentForSession(
  rawSessionId: string | undefined,
  deploymentId: string
): Promise<{ record: DeploymentRecord; message: string }> {
  const sessionHash = hashSessionKey(rawSessionId);
  const vault = readVault();
  const bucket = getOrCreateSessionBucket(vault, sessionHash);
  const target = bucket.deployments.find((d) => d.id === deploymentId);
  if (!target) {
    throw new Error('NOT_FOUND: Deployment record not found in your workspace session.');
  }
  if (!target.providerDeploymentId) {
    throw new Error('ROLLBACK_UNAVAILABLE: Target deployment has no provider deployment ID.');
  }

  const creds = resolveSessionCredentials(bucket, target.provider);
  if (!creds) {
    throw new Error(`PROVIDER_NOT_CONNECTED: Reconnect ${target.provider} to perform rollback.`);
  }

  const adapter = getProviderAdapter(target.provider);
  const res = await adapter.rollbackDeployment(creds, {
    providerProjectId: target.providerProjectId,
    providerDeploymentId: target.providerDeploymentId,
    siteSlug: target.siteSlug,
  });

  if (!res.ok) {
    throw new Error(res.message);
  }

  target.updatedAt = new Date().toISOString();
  const promotedRecord: DeploymentRecord = {
    ...target,
    id: `dep-rb-${Date.now()}`,
    buildVersion: bucket.deployments.length + 1,
    status: 'published',
    url: res.url || target.url,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  bucket.deployments = [promotedRecord, ...bucket.deployments].slice(0, 60);
  writeVault(vault);
  return { record: promotedRecord, message: res.message };
}

export async function addCustomDomainForSession(
  rawSessionId: string | undefined,
  input: {
    projectId: string;
    provider: DeploymentProviderId;
    domain: string;
    providerProjectId?: string;
    siteSlug: string;
  }
): Promise<CustomDomainRecord> {
  const sessionHash = hashSessionKey(rawSessionId);
  const cleanDomain = (input.domain || '').trim().toLowerCase();
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(cleanDomain)) {
    throw new Error('INVALID_DOMAIN: Enter a valid hostname such as example.com or www.example.com.');
  }

  const vault = readVault();
  const bucket = getOrCreateSessionBucket(vault, sessionHash);
  const creds = resolveSessionCredentials(bucket, input.provider);
  if (!creds) {
    throw new Error(`PROVIDER_NOT_CONNECTED: Authorize ${input.provider} first.`);
  }

  const resolvedProjId =
    input.providerProjectId ||
    bucket.deployments.find(
      (d) =>
        d.projectId === input.projectId &&
        d.provider === input.provider &&
        d.providerProjectId
    )?.providerProjectId;

  const adapter = getProviderAdapter(input.provider);
  const attached = await adapter.attachCustomDomain(creds, {
    domain: cleanDomain,
    providerProjectId: resolvedProjId,
    siteSlug: sanitizeSiteSlug(input.siteSlug),
  });

  const record: CustomDomainRecord = {
    id: `dom-${Date.now()}`,
    projectId: input.projectId,
    provider: input.provider,
    updatedAt: new Date().toISOString(),
    ...attached,
  };
  bucket.domains = [
    record,
    ...bucket.domains.filter((d) => !(d.domain === cleanDomain && d.projectId === input.projectId)),
  ];
  writeVault(vault);
  return record;
}

export async function verifyCustomDomainForSession(
  rawSessionId: string | undefined,
  domainId: string
): Promise<CustomDomainRecord> {
  const sessionHash = hashSessionKey(rawSessionId);
  const vault = readVault();
  const bucket = getOrCreateSessionBucket(vault, sessionHash);
  const existing = bucket.domains.find((d) => d.id === domainId);
  if (!existing) {
    throw new Error('NOT_FOUND: Custom domain entry not found.');
  }

  const creds = resolveSessionCredentials(bucket, existing.provider);
  if (!creds) {
    throw new Error(`PROVIDER_NOT_CONNECTED: Reconnect ${existing.provider} to check DNS verification.`);
  }

  const adapter = getProviderAdapter(existing.provider);
  const verifiedRes = await adapter.verifyCustomDomain(creds, {
    domain: existing.domain,
    providerProjectId: existing.providerProjectId,
    siteSlug: existing.projectId,
  });

  const updated: CustomDomainRecord = {
    ...existing,
    ...verifiedRes,
    updatedAt: new Date().toISOString(),
  };
  bucket.domains = bucket.domains.map((d) => (d.id === domainId ? updated : d));
  writeVault(vault);
  return updated;
}

export function getSubdomainArchitectureBlueprint(projectSlug: string): SubdomainBlueprintInfo {
  const configuredDomain = process.env.VF_MANAGED_DOMAIN?.trim() || null;
  const cleanSlug = sanitizeSiteSlug(projectSlug || 'my-site');
  const hasEdgeZone = Boolean(
    configuredDomain &&
      (process.env.CLOUDFLARE_API_TOKEN?.trim() || process.env.VERCEL_TOKEN?.trim())
  );

  return {
    configured: hasEdgeZone,
    managedDomain: configuredDomain,
    exampleFormat: configuredDomain
      ? `https://${cleanSlug}.${configuredDomain}`
      : `https://${cleanSlug}.rebuild.example`,
    statusLabel: hasEdgeZone
      ? `Managed subdomain zone active (${configuredDomain})`
      : 'Architectural Blueprint Only — No Rebuild-owned wildcard domain provisioned on server',
    requirementsChecklist: [
      {
        key: 'domain_ownership',
        label: 'Verified Domain Ownership & Wildcard DNS',
        satisfied: Boolean(configuredDomain),
        detail: configuredDomain
          ? `Server configured for *.${configuredDomain}`
          : 'Requires owning a real domain and configuring VF_MANAGED_DOMAIN in server .env with wildcard CNAME (* -> edge host).',
      },
      {
        key: 'ssl_wildcard',
        label: 'Wildcard TLS/SSL Certificate Issuance',
        satisfied: hasEdgeZone,
        detail: 'Automated edge wildcard TLS via Cloudflare Universal SSL or Vercel wildcard cert verification.',
      },
      {
        key: 'tenant_mapping',
        label: 'Tenant Project-to-Subdomain Ownership Binding',
        satisfied: true,
        detail: 'Each project maps strictly to its authenticated workspace session slug to block subdomain hijacking.',
      },
      {
        key: 'security_boundaries',
        label: 'Cross-Origin & Session Isolation Headers',
        satisfied: true,
        detail: 'Static tenant sites must be isolated from Rebuild app cookies/localStorage origin using separate eTLD+1 subdomains.',
      },
    ],
    securityNotes: [
      'Never share Rebuild app session cookies onto published tenant *.subdomain origins.',
      'Enforce per-user slug ownership reservations before issuing DNS CNAME/hostname records.',
      'Validate uploaded static assets server-side and reject executable server scripts.',
    ],
  };
}
