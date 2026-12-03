import crypto from 'node:crypto';
import type {
  CustomDomainRecord,
  DeploymentProviderId,
  DeployFilePayload,
  ProviderCredentials,
} from './types.ts';

export interface VerifiedAccountResult {
  accountLabel: string;
  extraAccountId?: string;
}

export interface ProviderPublishResult {
  providerDeploymentId: string;
  providerProjectId?: string;
  url: string;
  inspectorUrl?: string;
  status: 'published' | 'building' | 'failed';
  errorMessage?: string;
}

export interface ProviderAdapter {
  id: DeploymentProviderId;
  verifyCredentials(token: string, accountId?: string): Promise<VerifiedAccountResult>;
  publishFiles(
    creds: ProviderCredentials,
    opts: {
      siteSlug: string;
      projectName: string;
      environment: 'production' | 'preview';
      files: DeployFilePayload[];
      existingProviderProjectId?: string;
    }
  ): Promise<ProviderPublishResult>;
  rollbackDeployment(
    creds: ProviderCredentials,
    opts: {
      providerProjectId?: string;
      providerDeploymentId: string;
      siteSlug: string;
    }
  ): Promise<{ ok: boolean; url?: string; message: string }>;
  attachCustomDomain(
    creds: ProviderCredentials,
    opts: { domain: string; providerProjectId?: string; siteSlug: string }
  ): Promise<Omit<CustomDomainRecord, 'id' | 'projectId' | 'provider' | 'updatedAt'>>;
  verifyCustomDomain(
    creds: ProviderCredentials,
    opts: { domain: string; providerProjectId?: string; siteSlug: string }
  ): Promise<Omit<CustomDomainRecord, 'id' | 'projectId' | 'provider' | 'updatedAt'>>;
}

function toBuffer(file: DeployFilePayload): Buffer {
  return file.encoding === 'base64'
    ? Buffer.from(file.content, 'base64')
    : Buffer.from(file.content, 'utf-8');
}

function inferMimeType(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'text/html; charset=utf-8';
  if (lower.endsWith('.css')) return 'text/css; charset=utf-8';
  if (lower.endsWith('.js') || lower.endsWith('.mjs')) return 'application/javascript; charset=utf-8';
  if (lower.endsWith('.json')) return 'application/json; charset=utf-8';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.xml')) return 'application/xml';
  if (lower.endsWith('.txt')) return 'text/plain; charset=utf-8';
  return 'application/octet-stream';
}

async function parseJsonSafe(res: Response): Promise<Record<string, any>> {
  const txt = await res.text();
  try {
    return JSON.parse(txt || '{}') as Record<string, any>;
  } catch {
    return { rawText: txt };
  }
}

export const VercelProvider: ProviderAdapter = {
  id: 'vercel',

  async verifyCredentials(token: string) {
    const res = await fetch('https://api.vercel.com/v2/user', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await parseJsonSafe(res);
    if (!res.ok || !data?.user) {
      throw new Error(data?.error?.message || `Vercel authentication failed (${res.status}).`);
    }
    return {
      accountLabel: data.user.username || data.user.email || data.user.name || 'Vercel Account',
    };
  },

  async publishFiles(creds, opts) {
    const vercelFiles = opts.files.map((f) => ({
      file: f.path.replace(/^\/+/, ''),
      data: f.encoding === 'base64' ? f.content : Buffer.from(f.content, 'utf-8').toString('base64'),
      encoding: 'base64' as const,
    }));

    const res = await fetch('https://api.vercel.com/v13/deployments', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${creds.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: opts.siteSlug,
        files: vercelFiles,
        target: opts.environment === 'production' ? 'production' : undefined,
        projectSettings: { framework: null },
      }),
    });

    const data = await parseJsonSafe(res);
    if (!res.ok || !data?.id) {
      throw new Error(data?.error?.message || `Vercel deploy rejected (${res.status}).`);
    }

    const rawUrl = typeof data.url === 'string' ? data.url : '';
    const liveUrl = rawUrl.startsWith('http') ? rawUrl : rawUrl ? `https://${rawUrl}` : '';

    return {
      providerDeploymentId: String(data.id),
      providerProjectId: data.projectId ? String(data.projectId) : opts.siteSlug,
      url: liveUrl,
      inspectorUrl: typeof data.inspectorUrl === 'string' ? data.inspectorUrl : undefined,
      status: data.readyState === 'ERROR' ? 'failed' : 'published',
      errorMessage: data.readyState === 'ERROR' ? 'Vercel reported deployment error state.' : undefined,
    };
  },

  async rollbackDeployment(creds, opts) {
    if (!opts.providerProjectId) {
      return {
        ok: false,
        message: 'Vercel project ID missing; promote/rollback requires an existing Vercel project ID.',
      };
    }
    const res = await fetch(
      `https://api.vercel.com/v9/projects/${encodeURIComponent(opts.providerProjectId)}/promote/${encodeURIComponent(opts.providerDeploymentId)}`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${creds.token}` },
      }
    );
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      return {
        ok: false,
        message: data?.error?.message || `Vercel rollback failed (${res.status}).`,
      };
    }
    return {
      ok: true,
      url: opts.siteSlug ? `https://${opts.siteSlug}.vercel.app` : undefined,
      message: `Promoted Vercel deployment ${opts.providerDeploymentId} to production.`,
    };
  },

  async attachCustomDomain(creds, opts) {
    const projectKey = opts.providerProjectId || opts.siteSlug;
    const res = await fetch(
      `https://api.vercel.com/v10/projects/${encodeURIComponent(projectKey)}/domains`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${creds.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: opts.domain }),
      }
    );
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(data?.error?.message || `Vercel domain attachment failed (${res.status}).`);
    }

    const instructions: CustomDomainRecord['dnsInstructions'] = [
      {
        type: opts.domain.split('.').length <= 2 ? 'A' : 'CNAME',
        name: opts.domain.split('.').length <= 2 ? '@' : opts.domain.split('.')[0],
        value: opts.domain.split('.').length <= 2 ? '76.76.21.21' : 'cname.vercel-dns.com',
        reason: 'Point domain traffic to Vercel edge network',
      },
    ];

    if (Array.isArray(data.verification)) {
      data.verification.forEach((v: any) => {
        if (v?.type && v?.domain && v?.value) {
          instructions.push({
            type: v.type === 'TXT' ? 'TXT' : 'CNAME',
            name: String(v.domain),
            value: String(v.value),
            reason: String(v.reason || 'Domain ownership verification'),
          });
        }
      });
    }

    return {
      domain: opts.domain,
      providerProjectId: projectKey,
      verified: Boolean(data.verified),
      sslStatus: data.verified ? 'active' : 'pending',
      dnsInstructions: instructions,
    };
  },

  async verifyCustomDomain(creds, opts) {
    const projectKey = opts.providerProjectId || opts.siteSlug;
    const res = await fetch(
      `https://api.vercel.com/v9/projects/${encodeURIComponent(projectKey)}/domains/${encodeURIComponent(opts.domain)}/verify`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${creds.token}` },
      }
    );
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(data?.error?.message || `Domain verification check failed (${res.status}).`);
    }

    const instructions: CustomDomainRecord['dnsInstructions'] = Array.isArray(data.verification)
      ? data.verification
          .filter((v: any) => v?.domain && v?.value)
          .map((v: any) => ({
            type: (v.type === 'TXT' ? 'TXT' : 'CNAME') as 'TXT' | 'CNAME',
            name: String(v.domain),
            value: String(v.value),
            reason: String(v.reason || 'Required DNS verification record'),
          }))
      : [
          {
            type: 'CNAME',
            name: opts.domain,
            value: 'cname.vercel-dns.com',
            reason: 'Standard Vercel edge CNAME routing',
          },
        ];

    return {
      domain: opts.domain,
      providerProjectId: projectKey,
      verified: Boolean(data.verified),
      sslStatus: data.verified ? 'active' : 'pending',
      dnsInstructions: instructions,
    };
  },
};

export const NetlifyProvider: ProviderAdapter = {
  id: 'netlify',

  async verifyCredentials(token: string) {
    const res = await fetch('https://api.netlify.com/api/v1/user', {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await parseJsonSafe(res);
    if (!res.ok || !data?.id) {
      throw new Error(data?.message || `Netlify authentication failed (${res.status}).`);
    }
    return {
      accountLabel: data.full_name || data.email || 'Netlify Account',
    };
  },

  async publishFiles(creds, opts) {
    let siteId = opts.existingProviderProjectId;

    if (!siteId) {
      const siteRes = await fetch('https://api.netlify.com/api/v1/sites', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${creds.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: `${opts.siteSlug}-${Date.now().toString().slice(-4)}` }),
      });
      const siteData = await parseJsonSafe(siteRes);
      if (!siteRes.ok || !siteData?.id) {
        throw new Error(siteData?.message || `Failed to create Netlify site (${siteRes.status}).`);
      }
      siteId = String(siteData.id);
    }

    const filesDigest: Record<string, string> = {};
    const pathToFile = new Map<string, { cleanPath: string; bytes: Buffer }>();
    const shaToPaths = new Map<string, Array<{ cleanPath: string; bytes: Buffer }>>();

    for (const f of opts.files) {
      const cleanPath = `/${f.path.replace(/^\/+/, '')}`;
      const bytes = toBuffer(f);
      const sha1 = crypto.createHash('sha1').update(bytes).digest('hex');
      filesDigest[cleanPath] = sha1;
      pathToFile.set(cleanPath, { cleanPath, bytes });
      const list = shaToPaths.get(sha1) || [];
      list.push({ cleanPath, bytes });
      shaToPaths.set(sha1, list);
    }

    const deployRes = await fetch(`https://api.netlify.com/api/v1/sites/${encodeURIComponent(siteId)}/deploys`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${creds.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        files: filesDigest,
        draft: opts.environment === 'preview',
      }),
    });
    const deployData = await parseJsonSafe(deployRes);
    if (!deployRes.ok || !deployData?.id) {
      throw new Error(deployData?.message || `Netlify deploy init failed (${deployRes.status}).`);
    }

    const deployId = String(deployData.id);
    const requiredHashes: string[] = Array.isArray(deployData.required) ? deployData.required : [];

    for (const hash of requiredHashes) {
      const targets = shaToPaths.get(hash) || [];
      for (const item of targets) {
        const upRes = await fetch(
          `https://api.netlify.com/api/v1/deploys/${encodeURIComponent(deployId)}/files${item.cleanPath}`,
          {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${creds.token}`,
              'Content-Type': 'application/octet-stream',
            },
            body: new Uint8Array(item.bytes),
          }
        );
        if (!upRes.ok) {
          const upErr = await parseJsonSafe(upRes);
          throw new Error(
            upErr?.message || `Failed uploading file ${item.cleanPath} to Netlify (${upRes.status}).`
          );
        }
      }
    }

    const finalRes = await fetch(
      `https://api.netlify.com/api/v1/deploys/${encodeURIComponent(deployId)}`,
      { headers: { Authorization: `Bearer ${creds.token}` } }
    );
    const finalData = await parseJsonSafe(finalRes);
    const liveUrl = String(
      finalData.deploy_ssl_url ||
        finalData.ssl_url ||
        finalData.url ||
        deployData.deploy_ssl_url ||
        deployData.ssl_url ||
        ''
    );

    return {
      providerDeploymentId: deployId,
      providerProjectId: siteId,
      url: liveUrl,
      inspectorUrl: typeof finalData.admin_url === 'string' ? finalData.admin_url : undefined,
      status: finalData.state === 'error' ? 'failed' : 'published',
      errorMessage:
        finalData.state === 'error' ? String(finalData.error_message || 'Netlify build error.') : undefined,
    };
  },

  async rollbackDeployment(creds, opts) {
    if (!opts.providerProjectId) {
      return { ok: false, message: 'Netlify site ID missing for restore.' };
    }
    const res = await fetch(
      `https://api.netlify.com/api/v1/sites/${encodeURIComponent(opts.providerProjectId)}/deploys/${encodeURIComponent(opts.providerDeploymentId)}/restore`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${creds.token}` },
      }
    );
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      return {
        ok: false,
        message: data?.message || `Netlify rollback failed (${res.status}).`,
      };
    }
    return {
      ok: true,
      url: String(data.ssl_url || data.url || ''),
      message: `Restored Netlify deploy ${opts.providerDeploymentId} as active production release.`,
    };
  },

  async attachCustomDomain(creds, opts) {
    if (!opts.providerProjectId) {
      throw new Error('Publish the website to a Netlify site before attaching a custom domain.');
    }
    const res = await fetch(
      `https://api.netlify.com/api/v1/sites/${encodeURIComponent(opts.providerProjectId)}`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${creds.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ custom_domain: opts.domain }),
      }
    );
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(data?.message || `Netlify custom domain update failed (${res.status}).`);
    }
    const targetSub = String(data.subdomain ? `${data.subdomain}.netlify.app` : 'apex-loadbalancer.netlify.com');
    const isApex = opts.domain.split('.').length <= 2;

    return {
      domain: opts.domain,
      providerProjectId: opts.providerProjectId,
      verified: Boolean(data.ssl),
      sslStatus: data.ssl ? 'active' : 'pending',
      dnsInstructions: [
        isApex
          ? {
              type: 'A',
              name: '@',
              value: '75.2.60.5',
              reason: 'Point apex domain A record to Netlify load balancer',
            }
          : {
              type: 'CNAME',
              name: opts.domain.split('.')[0],
              value: targetSub,
              reason: 'Point subdomain CNAME to your Netlify site hostname',
            },
      ],
    };
  },

  async verifyCustomDomain(creds, opts) {
    if (!opts.providerProjectId) {
      throw new Error('Missing Netlify site ID.');
    }
    const res = await fetch(
      `https://api.netlify.com/api/v1/sites/${encodeURIComponent(opts.providerProjectId)}`,
      { headers: { Authorization: `Bearer ${creds.token}` } }
    );
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(data?.message || `Netlify domain status check failed (${res.status}).`);
    }
    const matches = String(data.custom_domain || '').toLowerCase() === opts.domain.toLowerCase();
    const sslActive = matches && Boolean(data.ssl);
    return {
      domain: opts.domain,
      providerProjectId: opts.providerProjectId,
      verified: sslActive,
      sslStatus: sslActive ? 'active' : 'pending',
      dnsInstructions: [
        {
          type: 'CNAME',
          name: opts.domain,
          value: String(data.default_domain || `${data.subdomain || opts.siteSlug}.netlify.app`),
          reason: 'Verify DNS propagation matches Netlify site custom_domain',
        },
      ],
    };
  },
};

export const CloudflarePagesProvider: ProviderAdapter = {
  id: 'cloudflare',

  async verifyCredentials(token: string, accountId?: string) {
    const cleanAcc = (accountId || '').trim();
    if (!cleanAcc) {
      throw new Error('Cloudflare Account ID is required along with API Token.');
    }
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(cleanAcc)}/pages/projects`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const data = await parseJsonSafe(res);
    if (!res.ok || data?.success === false) {
      const msg = data?.errors?.[0]?.message || `Cloudflare verification failed (${res.status}).`;
      throw new Error(msg);
    }
    return {
      accountLabel: `Cloudflare Account (${cleanAcc.slice(0, 6)}...)`,
      extraAccountId: cleanAcc,
    };
  },

  async publishFiles(creds, opts) {
    const accountId = (creds.accountId || '').trim();
    if (!accountId) {
      throw new Error('Missing Cloudflare Account ID.');
    }
    const projectName = opts.siteSlug;

    // 1. Ensure Pages project exists
    const getProj = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/pages/projects/${encodeURIComponent(projectName)}`,
      { headers: { Authorization: `Bearer ${creds.token}` } }
    );
    if (getProj.status === 404) {
      const createRes = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/pages/projects`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${creds.token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ name: projectName, production_branch: 'main' }),
        }
      );
      const createData = await parseJsonSafe(createRes);
      if (!createRes.ok || createData?.success === false) {
        throw new Error(
          createData?.errors?.[0]?.message || `Failed to initialize Cloudflare Pages project.`
        );
      }
    }

    // 2. Get short-lived Direct Upload JWT
    const tokenRes = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/pages/projects/${encodeURIComponent(projectName)}/upload-token`,
      { headers: { Authorization: `Bearer ${creds.token}` } }
    );
    const tokenData = await parseJsonSafe(tokenRes);
    const jwt = tokenData?.result?.jwt;
    if (!tokenRes.ok || !jwt) {
      throw new Error(
        tokenData?.errors?.[0]?.message || `Failed to obtain Cloudflare Direct Upload token.`
      );
    }

    // 3. Build asset payload & upload using MD5 32-char digest keys accepted by Direct Upload
    const manifest: Record<string, string> = {};
    const uploadBatch: Array<{
      key: string;
      value: string;
      metadata: { contentType: string };
      base64: boolean;
    }> = [];

    for (const f of opts.files) {
      const cleanPath = `/${f.path.replace(/^\/+/, '')}`;
      const bytes = toBuffer(f);
      const key = crypto.createHash('md5').update(bytes).digest('hex');
      manifest[cleanPath] = key;
      uploadBatch.push({
        key,
        value: bytes.toString('base64'),
        metadata: { contentType: inferMimeType(cleanPath) },
        base64: true,
      });
    }

    const uploadRes = await fetch('https://api.cloudflare.com/client/v4/pages/assets/upload', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${jwt}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(uploadBatch),
    });
    const uploadData = await parseJsonSafe(uploadRes);
    if (!uploadRes.ok || uploadData?.success === false) {
      throw new Error(
        uploadData?.errors?.[0]?.message || `Cloudflare Pages asset upload failed (${uploadRes.status}).`
      );
    }

    // 4. Create final deployment with multipart manifest
    const formData = new FormData();
    formData.append('manifest', JSON.stringify(manifest));
    formData.append('branch', opts.environment === 'production' ? 'main' : 'preview');

    const deployRes = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/pages/projects/${encodeURIComponent(projectName)}/deployments`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${creds.token}` },
        body: formData,
      }
    );
    const deployData = await parseJsonSafe(deployRes);
    if (!deployRes.ok || !deployData?.result?.id) {
      throw new Error(
        deployData?.errors?.[0]?.message || `Cloudflare Pages deployment failed (${deployRes.status}).`
      );
    }

    const r = deployData.result;
    return {
      providerDeploymentId: String(r.id),
      providerProjectId: projectName,
      url: String(r.url || `https://${projectName}.pages.dev`),
      status: r.latest_stage?.status === 'failure' ? 'failed' : 'published',
    };
  },

  async rollbackDeployment(creds, opts) {
    const accountId = (creds.accountId || '').trim();
    const projectName = opts.providerProjectId || opts.siteSlug;
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/pages/projects/${encodeURIComponent(projectName)}/deployments/${encodeURIComponent(opts.providerDeploymentId)}/rollback`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${creds.token}` },
      }
    );
    const data = await parseJsonSafe(res);
    if (!res.ok || data?.success === false) {
      return {
        ok: false,
        message: data?.errors?.[0]?.message || `Cloudflare rollback failed (${res.status}).`,
      };
    }
    return {
      ok: true,
      url: String(data?.result?.url || `https://${projectName}.pages.dev`),
      message: `Rolled back Cloudflare Pages project "${projectName}" to deployment ${opts.providerDeploymentId}.`,
    };
  },

  async attachCustomDomain(creds, opts) {
    const accountId = (creds.accountId || '').trim();
    const projectName = opts.providerProjectId || opts.siteSlug;
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/pages/projects/${encodeURIComponent(projectName)}/domains`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${creds.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: opts.domain }),
      }
    );
    const data = await parseJsonSafe(res);
    if (!res.ok || data?.success === false) {
      throw new Error(
        data?.errors?.[0]?.message || `Cloudflare custom domain registration failed (${res.status}).`
      );
    }
    const r = data.result || {};
    const verified = r.status === 'active';
    return {
      domain: opts.domain,
      providerProjectId: projectName,
      verified,
      sslStatus: verified ? 'active' : 'pending',
      dnsInstructions: [
        {
          type: 'CNAME',
          name: opts.domain,
          value: `${projectName}.pages.dev`,
          reason: 'Route custom domain via CNAME to Cloudflare Pages project',
        },
      ],
    };
  },

  async verifyCustomDomain(creds, opts) {
    const accountId = (creds.accountId || '').trim();
    const projectName = opts.providerProjectId || opts.siteSlug;
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/pages/projects/${encodeURIComponent(projectName)}/domains/${encodeURIComponent(opts.domain)}`,
      { headers: { Authorization: `Bearer ${creds.token}` } }
    );
    const data = await parseJsonSafe(res);
    if (!res.ok || data?.success === false) {
      throw new Error(
        data?.errors?.[0]?.message || `Cloudflare domain status check failed (${res.status}).`
      );
    }
    const r = data.result || {};
    const verified = r.status === 'active';
    return {
      domain: opts.domain,
      providerProjectId: projectName,
      verified,
      sslStatus: verified ? 'active' : 'pending',
      dnsInstructions: [
        {
          type: 'CNAME',
          name: opts.domain,
          value: `${projectName}.pages.dev`,
          reason: `Current Cloudflare domain status: ${r.status || 'pending'}`,
        },
      ],
    };
  },
};

export function getProviderAdapter(id: DeploymentProviderId): ProviderAdapter {
  switch (id) {
    case 'vercel':
      return VercelProvider;
    case 'netlify':
      return NetlifyProvider;
    case 'cloudflare':
      return CloudflarePagesProvider;
  }
}
