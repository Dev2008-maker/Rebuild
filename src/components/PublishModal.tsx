import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  X,
  Rocket,
  CheckCircle2,
  AlertTriangle,
  Globe,
  Shield,
  History,
  ExternalLink,
  RefreshCw,
  RotateCcw,
  Loader2,
  Link2Off,
  KeyRound,
  Info,
} from 'lucide-react';
import type {
  ProjectAssetItem,
  ProjectDesignSystem,
  ReusableComponentItem,
} from '../types/designSystem';
import {
  generateWebsiteExportBundle,
  type ExportPageItem,
} from '../utils/exportWebsite';
import {
  attachCustomDomain,
  connectHostingProvider,
  disconnectHostingProvider,
  fetchDeployHistory,
  fetchDeployProviders,
  fetchSubdomainBlueprint,
  publishWebsiteBundle,
  rollbackDeploymentById,
  verifyCustomDomainStatus,
  type CustomDomainRecord,
  type DeploymentProviderId,
  type DeploymentRecord,
  type ProviderPublicInfo,
  type SubdomainBlueprintInfo,
} from '../utils/deployClient';
import {
  FieldLabel,
  StatusBadge,
  StudioButton,
  StudioInput,
  StudioSelect,
  StudioTabs,
} from './ui';

interface PublishModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  projectName: string;
  html: string;
  css: string;
  js: string;
  pages: ExportPageItem[];
  designSystem: ProjectDesignSystem;
  reusableComponents: ReusableComponentItem[];
  assets: ProjectAssetItem[];
}

type PublishTab = 'publish' | 'domains' | 'history';

export default function PublishModal({
  isOpen,
  onClose,
  projectId,
  projectName,
  html,
  css,
  js,
  pages,
  designSystem,
  reusableComponents,
  assets,
}: PublishModalProps) {
  const [tab, setTab] = useState<PublishTab>('publish');
  const [siteSlug, setSiteSlug] = useState(() =>
    (projectName || 'rebuild-site')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'rebuild-site'
  );
  const [environment, setEnvironment] = useState<'production' | 'preview'>('production');
  const [selectedProvider, setSelectedProvider] = useState<DeploymentProviderId>('vercel');

  const [providers, setProviders] = useState<ProviderPublicInfo[]>([]);
  const [deployments, setDeployments] = useState<DeploymentRecord[]>([]);
  const [domains, setDomains] = useState<CustomDomainRecord[]>([]);
  const [blueprint, setBlueprint] = useState<SubdomainBlueprintInfo | null>(null);

  // Provider credential connection state (submitted once to backend; cleared from UI memory after connect)
  const [apiTokenInput, setApiTokenInput] = useState('');
  const [cfAccountIdInput, setCfAccountIdInput] = useState('');
  const [ackTerms, setAckTerms] = useState(false);

  const [isConnecting, setIsConnecting] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [latestResult, setLatestResult] = useState<DeploymentRecord | null>(null);

  // Domain input
  const [customDomainInput, setCustomDomainInput] = useState('');
  const [domainBusy, setDomainBusy] = useState(false);

  const productionBundle = useMemo(
    () =>
      generateWebsiteExportBundle({
        projectName,
        html,
        css,
        js,
        pages,
        designSystem,
        reusableComponents,
        assets,
        format: 'static-optimized',
      }),
    [projectName, html, css, js, pages, designSystem, reusableComponents, assets]
  );

  const refreshState = useCallback(async () => {
    try {
      const [provList, histData, bpData] = await Promise.all([
        fetchDeployProviders(),
        fetchDeployHistory(projectId),
        fetchSubdomainBlueprint(siteSlug),
      ]);
      setProviders(provList);
      setDeployments(histData.deployments);
      setDomains(histData.domains);
      setBlueprint(bpData);
      setStatusError(null);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Unable to reach deployment service.');
    }
  }, [projectId, siteSlug]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    Promise.all([
      fetchDeployProviders(),
      fetchDeployHistory(projectId),
      fetchSubdomainBlueprint(siteSlug),
    ])
      .then(([provList, histData, bpData]) => {
        if (!active) return;
        setProviders(provList);
        setDeployments(histData.deployments);
        setDomains(histData.domains);
        setBlueprint(bpData);
        setStatusError(null);
      })
      .catch((err) => {
        if (!active) return;
        setStatusError(err instanceof Error ? err.message : 'Unable to reach deployment service.');
      });
    return () => {
      active = false;
    };
  }, [isOpen, projectId, siteSlug]);

  if (!isOpen) return null;

  const activeProviderInfo = providers.find((p) => p.id === selectedProvider);

  const handleConnectProvider = async (useServerEnv: boolean) => {
    setStatusError(null);
    if (!ackTerms) {
      setStatusError('Check the authorization checkbox confirming provider free-tier & charge boundaries.');
      return;
    }
    setIsConnecting(true);
    try {
      await connectHostingProvider({
        provider: selectedProvider,
        token: useServerEnv ? undefined : apiTokenInput,
        accountId: selectedProvider === 'cloudflare' ? cfAccountIdInput : undefined,
        useServerEnv,
        acknowledgedCostTerms: true,
      });
      setApiTokenInput('');
      setCfAccountIdInput('');
      await refreshState();
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Provider authentication failed.');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    setStatusError(null);
    try {
      await disconnectHostingProvider(selectedProvider);
      await refreshState();
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Disconnect failed.');
    }
  };

  const handlePublish = async (overrideSlug?: string) => {
    setStatusError(null);
    setLatestResult(null);
    if (!productionBundle.validation.isValid) {
      setStatusError('Fix blocking export validation errors before publishing.');
      return;
    }
    setIsPublishing(true);
    try {
      const record = await publishWebsiteBundle({
        projectId,
        projectName,
        siteSlug: overrideSlug || siteSlug,
        provider: selectedProvider,
        environment,
        files: productionBundle.files,
      });
      setLatestResult(record);
      if (record.status === 'failed') {
        setStatusError(record.errorMessage || 'Provider rejected deployment.');
      }
      await refreshState();
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Deployment failed.');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleRollback = async (deploymentId: string) => {
    setStatusError(null);
    setIsPublishing(true);
    try {
      const res = await rollbackDeploymentById(deploymentId);
      setLatestResult(res.record);
      await refreshState();
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Rollback request failed.');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleAddDomain = async () => {
    setStatusError(null);
    if (!customDomainInput.trim()) return;
    setDomainBusy(true);
    try {
      await attachCustomDomain({
        projectId,
        provider: selectedProvider,
        domain: customDomainInput.trim(),
        siteSlug,
      });
      setCustomDomainInput('');
      await refreshState();
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Custom domain configuration failed.');
    } finally {
      setDomainBusy(false);
    }
  };

  const handleVerifyDomain = async (domainId: string) => {
    setStatusError(null);
    setDomainBusy(true);
    try {
      await verifyCustomDomainStatus(domainId);
      await refreshState();
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'DNS verification failed.');
    } finally {
      setDomainBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="publish-website-title"
        className="vf-themed-modal flex h-[90vh] max-h-[840px] w-full max-w-4xl flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)] border border-[var(--border)]">
              <Rocket size={16} />
            </div>
            <div className="min-w-0">
              <h2
                id="publish-website-title"
                className="text-sm font-bold text-[var(--text-primary)] truncate"
              >
                Publish Website &amp; Deployment Infrastructure
              </h2>
              <p className="text-[11px] text-[var(--text-muted)] truncate">
                Validate production build, authorize hosting provider &amp; verify live URL
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close publish dialog"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X size={17} />
          </button>
        </header>

        {/* Tabs */}
        <div className="border-b border-[var(--border)] bg-[var(--surface-raised)] px-5 py-2.5">
          <StudioTabs<PublishTab>
            size="sm"
            value={tab}
            onChange={setTab}
            items={[
              { id: 'publish', label: 'Publish & Providers', icon: <Rocket size={12} /> },
              { id: 'domains', label: 'Domains & Subdomains', icon: <Globe size={12} /> },
              {
                id: 'history',
                label: `History (${deployments.length})`,
                icon: <History size={12} />,
              },
            ]}
          />
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
          {statusError && (
            <div className="rounded-xl border border-[var(--danger)]/40 bg-[var(--accent-coral-soft)] p-3.5 text-xs text-[var(--danger)] flex items-start gap-2.5">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-bold">Deployment Attention Required</div>
                <p>{statusError}</p>
              </div>
            </div>
          )}

          {latestResult && latestResult.status === 'published' && latestResult.url && (
            <div className="rounded-xl border border-[var(--accent-lime)]/45 bg-[var(--accent-lime-soft)] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 size={18} className="text-[var(--accent-lime)] shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[var(--text-primary)]">
                    Published Live via {latestResult.provider} (v{latestResult.buildVersion})
                  </div>
                  <div className="text-xs font-mono text-[var(--accent)] truncate">
                    {latestResult.url}
                  </div>
                </div>
              </div>
              <a
                href={latestResult.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] transition-colors"
              >
                <span>Open Live Site</span>
                <ExternalLink size={12} />
              </a>
            </div>
          )}

          {tab === 'publish' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Left: Build Validation & Configuration */}
              <div className="space-y-4">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)]">
                      1. Validated Production Build
                    </span>
                    <StatusBadge
                      tone={productionBundle.validation.isValid ? 'lime' : 'coral'}
                      dot
                    >
                      {productionBundle.validation.isValid ? 'Build Valid' : 'Errors Found'}
                    </StatusBadge>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                    Minified HTML ({productionBundle.createdPages.length} pages), CSS tokens,
                    extracted media assets, and sitemap ready ({productionBundle.files.length} files).
                  </p>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <FieldLabel>Project URL Slug</FieldLabel>
                      <StudioInput
                        mono
                        value={siteSlug}
                        onChange={(e) => setSiteSlug(e.target.value)}
                        aria-label="Deployment site slug"
                      />
                    </div>
                    <div>
                      <FieldLabel>Target Environment</FieldLabel>
                      <StudioSelect
                        value={environment}
                        onChange={(e) =>
                          setEnvironment(e.target.value as 'production' | 'preview')
                        }
                        aria-label="Deployment environment"
                      >
                        <option value="production">Production</option>
                        <option value="preview">Preview</option>
                      </StudioSelect>
                    </div>
                  </div>
                </div>

                {/* Security & Cost Control Box */}
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2 text-[11px]">
                  <div className="flex items-center gap-2 font-bold text-[var(--text-primary)]">
                    <Shield size={14} className="text-[var(--accent)]" />
                    <span>Security &amp; Cost Controls</span>
                  </div>
                  <ul className="space-y-1 text-[var(--text-secondary)] list-disc pl-4 leading-relaxed">
                    <li>Credentials are transmitted once and held strictly in the server session vault — never exposed in browser storage or client JS.</li>
                    <li>Server validates every static file extension &amp; blocks path traversal before upload.</li>
                    <li>Free-tier boundaries depend on your connected account plan; review limits on the right before authorizing.</li>
                  </ul>
                </div>
              </div>

              {/* Right: Hosting Provider Selection & Authorization */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[var(--text-primary)]">
                    2. Select &amp; Authorize Hosting Provider
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {providers.map((p) => {
                      const active = selectedProvider === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedProvider(p.id)}
                          className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                            active
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                              : 'border-[var(--border)] bg-[var(--surface-raised)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <div className="text-xs font-bold text-[var(--text-primary)]">{p.name}</div>
                          <div className="mt-1">
                            <StatusBadge tone={p.connected ? 'lime' : 'neutral'} dot>
                              {p.connected ? 'Connected' : 'Setup'}
                            </StatusBadge>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {activeProviderInfo && (
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-[var(--text-primary)]">
                          {activeProviderInfo.name}
                        </div>
                        <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                          {activeProviderInfo.tagline}
                        </p>
                      </div>
                      {activeProviderInfo.connected && (
                        <StudioButton size="xs" variant="secondary" onClick={handleDisconnect}>
                          <Link2Off size={11} />
                          Disconnect
                        </StudioButton>
                      )}
                    </div>

                    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 space-y-1 text-[10.5px] text-[var(--text-secondary)]">
                      <div>
                        <strong className="text-[var(--text-primary)]">Free Tier:</strong>{' '}
                        {activeProviderInfo.freeTierSummary}
                      </div>
                      <div>
                        <strong className="text-[var(--text-primary)]">Cost Notice:</strong>{' '}
                        {activeProviderInfo.potentialChargesNote}
                      </div>
                    </div>

                    {activeProviderInfo.connected ? (
                      <div className="space-y-3">
                        <div className="rounded-lg border border-[var(--accent-lime)]/40 bg-[var(--accent-lime-soft)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] flex items-center justify-between">
                          <span>Authorized as: {activeProviderInfo.accountLabel}</span>
                          <CheckCircle2 size={14} className="text-[var(--accent-lime)]" />
                        </div>

                        <StudioButton
                          size="md"
                          variant="primary"
                          className="w-full"
                          disabled={isPublishing || !productionBundle.validation.isValid}
                          onClick={() => handlePublish()}
                        >
                          {isPublishing ? (
                            <>
                              <Loader2 size={14} className="animate-spin" />
                              <span>Uploading &amp; Awaiting Provider Confirmation...</span>
                            </>
                          ) : (
                            <>
                              <Rocket size={14} />
                              <span>Publish {environment} to {activeProviderInfo.name}</span>
                            </>
                          )}
                        </StudioButton>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div>
                          <FieldLabel hint={activeProviderInfo.requiredScopes}>
                            <KeyRound size={11} /> {activeProviderInfo.name} API Token
                          </FieldLabel>
                          <StudioInput
                            type="password"
                            value={apiTokenInput}
                            onChange={(e) => setApiTokenInput(e.target.value)}
                            placeholder={`Paste ${activeProviderInfo.name} API token...`}
                            aria-label={`${activeProviderInfo.name} API Token`}
                          />
                        </div>

                        {selectedProvider === 'cloudflare' && (
                          <div>
                            <FieldLabel>Cloudflare Account ID</FieldLabel>
                            <StudioInput
                              mono
                              value={cfAccountIdInput}
                              onChange={(e) => setCfAccountIdInput(e.target.value)}
                              placeholder="32-character Cloudflare Account ID"
                            />
                          </div>
                        )}

                        <label className="flex items-start gap-2 text-[11px] text-[var(--text-secondary)] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={ackTerms}
                            onChange={(e) => setAckTerms(e.target.checked)}
                            className="mt-0.5 accent-[var(--accent)]"
                          />
                          <span>
                            I authorize connecting this hosting account to Rebuild&apos;s server
                            session and understand any provider quota or charges apply to my account.
                          </span>
                        </label>

                        <div className="flex flex-wrap items-center gap-2">
                          <StudioButton
                            size="sm"
                            variant="primary"
                            className="flex-1"
                            disabled={isConnecting || !apiTokenInput.trim()}
                            onClick={() => handleConnectProvider(false)}
                          >
                            {isConnecting ? 'Verifying...' : `Authorize ${activeProviderInfo.name}`}
                          </StudioButton>
                          {activeProviderInfo.hasServerEnvToken && (
                            <StudioButton
                              size="sm"
                              variant="cyan"
                              disabled={isConnecting}
                              onClick={() => handleConnectProvider(true)}
                            >
                              Use Server .env Token
                            </StudioButton>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'domains' && (
            <div className="space-y-5">
              {/* VisualForge Managed Subdomain Architecture Blueprint */}
              {blueprint && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-[var(--text-primary)]">
                        Rebuild Subdomain Routing Architecture
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        Example URL format: <code>{blueprint.exampleFormat}</code>
                      </p>
                    </div>
                    <StatusBadge tone={blueprint.configured ? 'lime' : 'amber'} dot>
                      {blueprint.configured ? 'Zone Active' : 'Blueprint Only'}
                    </StatusBadge>
                  </div>

                  <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[11px] text-[var(--text-secondary)] flex items-center gap-2">
                    <Info size={13} className="text-[var(--accent-amber)] shrink-0" />
                    <span>{blueprint.statusLabel}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {blueprint.requirementsChecklist.map((item) => (
                      <div
                        key={item.key}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-[11px]"
                      >
                        <div className="flex items-center justify-between gap-2 font-semibold text-[var(--text-primary)]">
                          <span>{item.label}</span>
                          <StatusBadge tone={item.satisfied ? 'lime' : 'neutral'}>
                            {item.satisfied ? 'Ready' : 'Unconfigured'}
                          </StatusBadge>
                        </div>
                        <p className="mt-1 text-[10.5px] text-[var(--text-muted)]">{item.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Custom Domain Attachment & DNS Verification */}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4 space-y-3">
                <div className="text-xs font-bold text-[var(--text-primary)]">
                  Connect Custom Domain (via {activeProviderInfo?.name || selectedProvider})
                </div>
                <div className="flex flex-wrap gap-2">
                  <div className="flex-1 min-w-[220px]">
                    <StudioInput
                      mono
                      value={customDomainInput}
                      onChange={(e) => setCustomDomainInput(e.target.value)}
                      placeholder="e.g. www.yourdomain.com"
                      aria-label="Custom domain hostname"
                    />
                  </div>
                  <StudioButton
                    size="sm"
                    variant="primary"
                    disabled={domainBusy || !customDomainInput.trim()}
                    onClick={handleAddDomain}
                  >
                    Attach Domain
                  </StudioButton>
                </div>

                {domains.length > 0 && (
                  <div className="space-y-2.5 pt-1">
                    {domains.map((dom) => (
                      <div
                        key={dom.id}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-[var(--text-primary)]">
                              {dom.domain}
                            </span>
                            <StatusBadge tone={dom.verified ? 'lime' : 'amber'} dot>
                              {dom.verified
                                ? `Verified • SSL ${dom.sslStatus}`
                                : `Pending DNS • SSL ${dom.sslStatus}`}
                            </StatusBadge>
                          </div>
                          <StudioButton
                            size="xs"
                            variant="secondary"
                            disabled={domainBusy}
                            onClick={() => handleVerifyDomain(dom.id)}
                          >
                            <RefreshCw size={11} />
                            Verify DNS
                          </StudioButton>
                        </div>

                        <div className="space-y-1">
                          {dom.dnsInstructions.map((rec, idx) => (
                            <div
                              key={idx}
                              className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1.5 text-[10.5px] font-mono text-[var(--text-secondary)] flex flex-wrap gap-3"
                            >
                              <strong className="text-[var(--accent)]">{rec.type}</strong>
                              <span>Name: {rec.name}</span>
                              <span>Value: {rec.value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'history' && (
            <div className="space-y-2.5">
              {deployments.length === 0 ? (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-8 text-center text-xs text-[var(--text-muted)]">
                  No deployments recorded for this project yet. Publish from the first tab after authorizing a provider.
                </div>
              ) : (
                deployments.map((dep) => (
                  <div
                    key={dep.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          {dep.projectName} (v{dep.buildVersion})
                        </span>
                        <StatusBadge
                          tone={dep.status === 'published' ? 'lime' : 'coral'}
                          dot
                        >
                          {dep.status}
                        </StatusBadge>
                        <StatusBadge tone="neutral">
                          {dep.provider} • {dep.environment}
                        </StatusBadge>
                      </div>
                      <div className="text-[10.5px] text-[var(--text-muted)] font-mono">
                        {new Date(dep.createdAt).toLocaleString()} &middot; {dep.fileCount} files
                        ({Math.round(dep.totalBytes / 1024)} KB)
                      </div>
                      {dep.url && (
                        <a
                          href={dep.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-mono text-[var(--accent)] hover:underline"
                        >
                          <span>{dep.url}</span>
                          <ExternalLink size={11} />
                        </a>
                      )}
                      {dep.errorMessage && (
                        <p className="text-[11px] text-[var(--danger)]">{dep.errorMessage}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <StudioButton
                        size="xs"
                        variant="secondary"
                        disabled={isPublishing}
                        onClick={() => handlePublish(dep.siteSlug)}
                      >
                        <RefreshCw size={11} />
                        Redeploy
                      </StudioButton>
                      {dep.providerDeploymentId && dep.status === 'published' && (
                        <StudioButton
                          size="xs"
                          variant="soft"
                          disabled={isPublishing}
                          onClick={() => handleRollback(dep.id)}
                        >
                          <RotateCcw size={11} />
                          Rollback
                        </StudioButton>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
