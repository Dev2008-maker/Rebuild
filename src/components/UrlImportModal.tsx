import { useState, useEffect, useRef } from 'react';
import {
  Globe,
  X,
  ArrowRight,
  Upload,
  AlertTriangle,
  CheckCircle2,
  Monitor,
  Tablet,
  Smartphone,
  Loader2,
  ShieldCheck,
  Image as ImageIcon,
  Sliders,
} from 'lucide-react';
import { buildWebsitePreviewDoc } from '../utils/previewHelpers';
import {
  analyzeReferenceWithAI,
  importUrlWithAI,
  RebuildApiError,
} from '../utils/aiClient';

interface ExtractedSiteAnalysis {
  sourceUrl: string;
  hostname: string;
  title: string;
  description: string;
  navLinks: { label: string; url: string }[];
  heroHeading: string;
  heroSubheading: string;
  heroCta: string;
  sections: { heading: string; summary: string; items: string[] }[];
  colors: {
    background: string;
    surface: string;
    primary: string;
    accent: string;
    text: string;
  };
  fonts: string[];
  detectedLayout: 'institution' | 'commerce' | 'editorial' | 'saas' | 'social';
  warnings: string[];
}

interface UrlImportApiResult {
  success: boolean;
  status: 'captured' | 'blocked' | 'invalid_url' | 'ssrf_blocked' | 'fetch_failed';
  message: string;
  analysis?: ExtractedSiteAnalysis;
  html?: string;
  css?: string;
  suggestedTitle?: string;
  allowManualFallback?: boolean;
}

interface UrlImportModalProps {
  isOpen: boolean;
  initialUrl?: string;
  onClose: () => void;
  onOpenInStudio: (html: string, css: string, projectName: string) => void;
}

type ImportMode = 'url' | 'reference';
type PreviewViewport = 'desktop' | 'tablet' | 'mobile';

function isClientUrlSyntaxValid(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return 'Enter a website URL starting with https:// or http://.';
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return 'Invalid URL format. Example: https://example.org';
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return 'Only HTTP and HTTPS websites can be imported.';
  }
  const h = parsed.hostname.toLowerCase();
  if (
    h === 'localhost' ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    h === '127.0.0.1' ||
    h === '0.0.0.0' ||
    h === '::1' ||
    h.startsWith('192.168.') ||
    h.startsWith('10.') ||
    h.startsWith('169.254.')
  ) {
    return 'Localhost and private network URLs are blocked for security.';
  }
  return null;
}

export default function UrlImportModal({
  isOpen,
  initialUrl = '',
  onClose,
  onOpenInStudio,
}: UrlImportModalProps) {
  const [mode, setMode] = useState<ImportMode>('url');
  const [urlInput, setUrlInput] = useState(initialUrl);
  const [isLoading, setIsLoading] = useState(false);
  const [errorState, setErrorState] = useState<{
    status: string;
    message: string;
    allowFallback?: boolean;
  } | null>(null);
  const [result, setResult] = useState<UrlImportApiResult | null>(null);
  const [projectTitle, setProjectTitle] = useState('');
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');

  // Manual Reference / Screenshot Capture fields
  const [refTitle, setRefTitle] = useState('');
  const [refLayout, setRefLayout] = useState<'institution' | 'commerce' | 'saas' | 'editorial' | 'social'>('saas');
  const [refHeroHeading, setRefHeroHeading] = useState('');
  const [refHeroSubheading, setRefHeroSubheading] = useState('');
  const [refNavItems, setRefNavItems] = useState('Overview, Features, Pricing, Contact');
  const [refPrimaryColor, setRefPrimaryColor] = useState('#202636');
  const [refAccentColor, setRefAccentColor] = useState('#6D28D9');
  const [screenshotPreview, setScreenshotPreview] = useState<string | null>(null);
  const [screenshotMime, setScreenshotMime] = useState<string>('image/png');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleAnalyzeUrl = async (overrideUrl?: string) => {
    const targetUrl = (overrideUrl ?? urlInput).trim();
    const clientErr = isClientUrlSyntaxValid(targetUrl);
    if (clientErr) {
      setErrorState({ status: 'invalid_url', message: clientErr, allowFallback: false });
      return;
    }

    setIsLoading(true);
    setErrorState(null);
    setResult(null);

    try {
      const data = await importUrlWithAI<UrlImportApiResult>({ url: targetUrl });

      if (!data.success || !data.html) {
        setErrorState({
          status: data.status || 'fetch_failed',
          message: data.message || 'Could not extract layout from this URL.',
          allowFallback: data.allowManualFallback ?? true,
        });
        return;
      }

      setResult(data);
      setProjectTitle(data.suggestedTitle || data.analysis?.title || 'Imported Website');
    } catch (err) {
      setErrorState({
        status: err instanceof RebuildApiError ? err.code : 'fetch_failed',
        message: err instanceof Error ? err.message : 'Unable to reach URL analysis backend.',
        allowFallback: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleScreenshotSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
      setErrorState({
        status: 'invalid_file',
        message: 'Upload a PNG, JPG, or WebP screenshot image.',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (dataUrl) {
        setScreenshotPreview(dataUrl);
        setScreenshotMime(file.type);
        setErrorState(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAnalyzeReference = async () => {
    setIsLoading(true);
    setErrorState(null);
    setResult(null);

    try {
      const base64Payload = screenshotPreview
        ? screenshotPreview.replace(/^data:[^;]+;base64,/, '')
        : undefined;

      const data = await analyzeReferenceWithAI<UrlImportApiResult>({
        title: refTitle.trim() || 'Reference Inspired Website',
        sourceUrl: urlInput.trim() || undefined,
        layoutType: refLayout,
        heroHeading: refHeroHeading.trim() || undefined,
        heroSubheading: refHeroSubheading.trim() || undefined,
        navItems: refNavItems
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        primaryColor: refPrimaryColor,
        accentColor: refAccentColor,
        screenshotBase64: base64Payload,
        screenshotMimeType: screenshotMime,
      });

      if (!data.success || !data.html) {
        setErrorState({
          status: 'fetch_failed',
          message: data.message || 'Could not generate layout from reference.',
        });
        return;
      }

      setResult(data);
      setProjectTitle(data.suggestedTitle || refTitle || 'Reference Inspired Website');
    } catch (err) {
      setErrorState({
        status: 'fetch_failed',
        message: err instanceof Error ? err.message : 'Reference reconstruction failed.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmOpenInStudio = () => {
    if (!result?.html) return;
    onOpenInStudio(
      result.html,
      result.css || '',
      projectTitle.trim() || result.suggestedTitle || 'Imported Website'
    );
    onClose();
  };

  const viewportClass = () => {
    if (viewport === 'mobile') return 'w-[375px] max-w-full h-full';
    if (viewport === 'tablet') return 'w-[768px] max-w-full h-full';
    return 'w-full h-full';
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="url-import-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="vf-themed-modal flex h-[92vh] w-full max-w-6xl flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="flex flex-wrap min-h-14 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 sm:px-6 py-2.5 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-cyan-soft)] text-[var(--accent-cyan)] shrink-0">
              <Globe size={17} />
            </div>
            <div className="min-w-0">
              <h2 id="url-import-dialog-title" className="text-sm font-semibold text-[var(--text-primary)] truncate">
                Import Website from URL
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                Analyze public page layout, typography, and colors into an editable Rebuild project
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Mode Switcher */}
            <div className="flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-0.5">
              <button
                type="button"
                onClick={() => {
                  setMode('url');
                  setErrorState(null);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  mode === 'url'
                    ? 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Website URL
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('reference');
                  setErrorState(null);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  mode === 'reference'
                    ? 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Screenshot / Reference
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close URL import modal"
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        {/* Body */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* Left Panel: URL Input / Reference Form + Extracted Structure */}
          <div className="w-full lg:w-[400px] shrink-0 border-b lg:border-b-0 lg:border-r border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 overflow-y-auto space-y-4">
            {mode === 'url' ? (
              <>
                <div>
                  <label
                    htmlFor="vf-url-import-input"
                    className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
                  >
                    Public Website URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="vf-url-import-input"
                      type="url"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAnalyzeUrl();
                        }
                      }}
                      placeholder="https://example.org"
                      className="h-9 flex-1 min-w-0 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleAnalyzeUrl()}
                      disabled={isLoading}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 h-9 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors cursor-pointer shrink-0"
                    >
                      {isLoading ? <Loader2 size={14} className="animate-spin" /> : null}
                      <span>{isLoading ? 'Analyzing...' : 'Analyze'}</span>
                    </button>
                  </div>

                  {/* Example links */}
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="text-[var(--text-muted)]">Try:</span>
                    {['https://mmit.edu.in/', 'https://example.org'].map((sample) => (
                      <button
                        key={sample}
                        type="button"
                        onClick={() => {
                          setUrlInput(sample);
                          handleAnalyzeUrl(sample);
                        }}
                        className="rounded border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-0.5 text-[11px] font-mono text-[var(--text-secondary)] hover:border-[var(--accent-cyan)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        {sample.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Security & Permission Notice */}
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-3 flex items-start gap-2.5 text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  <ShieldCheck size={15} className="text-[var(--success)] shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-[var(--text-primary)] font-medium block mb-0.5">
                      Safe Structural Reconstruction
                    </strong>
                    Only public HTTP/HTTPS pages are analyzed server-side with SSRF &amp; private-IP blocking. Remote scripts are stripped, and only editable structure is imported—ensure you hold permission before reusing any brand assets.
                  </div>
                </div>
              </>
            ) : (
              /* Screenshot Upload & Manual Reference Capture */
              <div className="space-y-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Screenshot Upload (Optional)
                    </span>
                    {screenshotPreview && (
                      <button
                        type="button"
                        onClick={() => setScreenshotPreview(null)}
                        className="text-[11px] text-[var(--danger)] hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleScreenshotSelect}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="w-full rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-raised)] p-4 text-center hover:border-[var(--accent-cyan)] transition-colors cursor-pointer"
                  >
                    {screenshotPreview ? (
                      <img
                        src={screenshotPreview}
                        alt="Uploaded website reference"
                        className="max-h-28 mx-auto rounded-lg object-contain"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                        <Upload size={18} className="text-[var(--accent-cyan)]" />
                        <span>Upload a webpage screenshot (PNG, JPG, WebP)</span>
                      </div>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                      Site / Project Name
                    </label>
                    <input
                      type="text"
                      value={refTitle}
                      onChange={(e) => setRefTitle(e.target.value)}
                      placeholder="e.g. Horizon College"
                      className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 text-xs text-[var(--text-primary)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                      Layout Archetype
                    </label>
                    <select
                      value={refLayout}
                      onChange={(e) => setRefLayout(e.target.value as typeof refLayout)}
                      className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-2 text-xs text-[var(--text-primary)]"
                    >
                      <option value="saas">SaaS / Tech</option>
                      <option value="institution">College / Institution</option>
                      <option value="commerce">Marketplace / Store</option>
                      <option value="editorial">Editorial / Agency</option>
                      <option value="social">Social / Community</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    Hero Headline
                  </label>
                  <input
                    type="text"
                    value={refHeroHeading}
                    onChange={(e) => setRefHeroHeading(e.target.value)}
                    placeholder="Main headline for your page"
                    className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 text-xs text-[var(--text-primary)]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    Summary / Subtitle (Optional)
                  </label>
                  <input
                    type="text"
                    value={refHeroSubheading}
                    onChange={(e) => setRefHeroSubheading(e.target.value)}
                    placeholder="Short description or layout goal"
                    className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 text-xs text-[var(--text-primary)]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    Navigation Links (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={refNavItems}
                    onChange={(e) => setRefNavItems(e.target.value)}
                    className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 text-xs text-[var(--text-primary)]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                      Primary Color
                    </label>
                    <input
                      type="color"
                      value={refPrimaryColor}
                      onChange={(e) => setRefPrimaryColor(e.target.value)}
                      className="h-8 w-full rounded border border-[var(--border)] bg-[var(--surface-raised)] p-0.5 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                      Accent Color
                    </label>
                    <input
                      type="color"
                      value={refAccentColor}
                      onChange={(e) => setRefAccentColor(e.target.value)}
                      className="h-8 w-full rounded border border-[var(--border)] bg-[var(--surface-raised)] p-0.5 cursor-pointer"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAnalyzeReference}
                  disabled={isLoading}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] h-9 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
                >
                  {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Sliders size={14} />}
                  <span>{isLoading ? 'Generating Layout...' : 'Reconstruct Editable Layout'}</span>
                </button>
              </div>
            )}

            {/* Error & Access-Blocked Fallback Prompt */}
            {errorState && (
              <div className="rounded-xl border border-[var(--danger)]/40 bg-[var(--surface-raised)] p-3.5 space-y-2.5">
                <div className="flex items-start gap-2 text-xs text-[var(--danger)] font-medium">
                  <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                  <span>{errorState.message}</span>
                </div>
                {errorState.allowFallback && mode === 'url' && (
                  <div className="pt-1 border-t border-[var(--border)] flex flex-col gap-2">
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      Many large platforms restrict automated fetching. Switch to Screenshot Upload or Manual Reference Capture to reconstruct an editable layout safely.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reference');
                        setErrorState(null);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-hover)] cursor-pointer"
                    >
                      <ImageIcon size={13} className="text-[var(--accent-cyan)]" />
                      <span>Use Screenshot / Reference Capture</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Analysis Summary Card */}
            {result?.success && result.analysis && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3.5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--success)]">
                  <CheckCircle2 size={15} />
                  <span>Layout Analysis Ready</span>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
                    New Project Name
                  </label>
                  <input
                    type="text"
                    value={projectTitle}
                    onChange={(e) => setProjectTitle(e.target.value)}
                    className="h-8 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--text-primary)]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-lg bg-[var(--surface)] border border-[var(--border)] p-2">
                    <span className="text-[var(--text-muted)] block">Nav Items</span>
                    <strong className="text-[var(--text-primary)] font-mono">
                      {result.analysis.navLinks.length} links
                    </strong>
                  </div>
                  <div className="rounded-lg bg-[var(--surface)] border border-[var(--border)] p-2">
                    <span className="text-[var(--text-muted)] block">Sections</span>
                    <strong className="text-[var(--text-primary)] font-mono">
                      {result.analysis.sections.length + 2} blocks
                    </strong>
                  </div>
                </div>

                {/* Color Swatches */}
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[var(--text-secondary)]">Palette:</span>
                  <div className="flex items-center gap-1.5">
                    {[result.analysis.colors.primary, result.analysis.colors.accent, result.analysis.colors.background].map((hex, idx) => (
                      <span
                        key={idx}
                        title={hex}
                        className="h-4 w-4 rounded border border-[var(--border)]"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                    <span className="font-mono text-[10px] text-[var(--text-muted)] ml-1">
                      {result.analysis.fonts[0]}
                    </span>
                  </div>
                </div>

                {result.analysis.warnings.map((w, i) => (
                  <p key={i} className="text-[11px] text-[var(--text-muted)] leading-snug m-0">
                    {w}
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* Right Panel: Live Interactive Preview + Open in Website Studio */}
          <div className="flex-1 flex flex-col bg-[var(--background)] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 shrink-0">
              <div className="flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewport('desktop')}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    viewport === 'desktop'
                      ? 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <Monitor size={12} />
                  <span>Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('tablet')}
                  className={`hidden sm:flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    viewport === 'tablet'
                      ? 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <Tablet size={12} />
                  <span>Tablet</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewport('mobile')}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    viewport === 'mobile'
                      ? 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <Smartphone size={12} />
                  <span>Mobile</span>
                </button>
              </div>

              <button
                type="button"
                disabled={!result?.success || !result.html}
                onClick={handleConfirmOpenInStudio}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <span>Open in Website Studio</span>
                <ArrowRight size={14} />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-3 sm:p-5 flex items-center justify-center">
              {result?.success && result.html ? (
                <div
                  className={`vf-user-canvas-preserve rounded-xl border border-[var(--border)] bg-white shadow-sm overflow-hidden transition-all ${viewportClass()}`}
                >
                  <iframe
                    title="Reconstructed website preview"
                    srcDoc={buildWebsitePreviewDoc(result.html, result.css || '', false)}
                    sandbox="allow-scripts"
                    className="h-full w-full border-0"
                  />
                </div>
              ) : (
                <div className="max-w-md text-center space-y-3 p-6">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--accent-cyan)]">
                    <Globe size={22} />
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                    Paste a URL or upload a screenshot to preview
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    Rebuild reconstructs headers, hero layouts, content cards, typography, and colors into customizable Website Studio blocks.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
