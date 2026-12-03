import { useMemo, useState } from 'react';
import {
  X,
  Download,
  CheckCircle2,
  AlertTriangle,
  Info,
  FileCode2,
  FolderTree,
  Globe,
  Zap,
  Code2,
  Package,
  Copy,
  Check,
  Rocket,
} from 'lucide-react';
import type {
  ProjectAssetItem,
  ProjectDesignSystem,
  ReusableComponentItem,
} from '../types/designSystem';
import type { WebsitePlan } from '../types/aiWebsite';
import type { ExportFormatId } from '../utils/websiteExportValidator';
import {
  downloadWebsiteExportBundle,
  generateWebsiteExportBundle,
  type ExportPageItem,
} from '../utils/exportWebsite';
import { StatusBadge, StudioButton } from './ui';

interface WebsiteExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPublish?: () => void;
  projectName: string;
  html: string;
  css: string;
  js: string;
  pages: ExportPageItem[];
  designSystem: ProjectDesignSystem;
  reusableComponents: ReusableComponentItem[];
  assets: ProjectAssetItem[];
  aiPlan?: WebsitePlan;
  projectDataJson?: Record<string, unknown> | null;
}

const FORMAT_OPTIONS: Array<{
  id: ExportFormatId;
  title: string;
  subtitle: string;
  badge: string;
  Icon: typeof Globe;
}> = [
  {
    id: 'static-html',
    title: 'HTML / CSS / JS Website',
    subtitle: 'Clean multi-page HTML, compiled design tokens, extracted images & fonts.',
    badge: 'Standard ZIP',
    Icon: Globe,
  },
  {
    id: 'static-optimized',
    title: 'Optimized Production Build',
    subtitle: 'Minified HTML/CSS/JS, extracted assets, sitemap.xml & robots.txt.',
    badge: 'Deploy Ready',
    Icon: Zap,
  },
  {
    id: 'react-vite',
    title: 'React + Vite Project',
    subtitle: 'Complete package.json, App.jsx hash router, tokens CSS & component blocks.',
    badge: 'React 19',
    Icon: Code2,
  },
  {
    id: 'source-complete',
    title: 'Complete Project Source',
    subtitle: 'Both static & React builds plus serialized visualforge.project.json.',
    badge: 'Full Archive',
    Icon: Package,
  },
];

export default function WebsiteExportModal({
  isOpen,
  onClose,
  onOpenPublish,
  projectName,
  html,
  css,
  js,
  pages,
  designSystem,
  reusableComponents,
  assets,
  aiPlan,
  projectDataJson,
}: WebsiteExportModalProps) {
  const [format, setFormat] = useState<ExportFormatId>('static-html');
  const [selectedPath, setSelectedPath] = useState<string>('index.html');
  const [isDownloading, setIsDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  const bundle = useMemo(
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
        aiPlan,
        format,
        projectDataJson,
      }),
    [
      projectName,
      html,
      css,
      js,
      pages,
      designSystem,
      reusableComponents,
      assets,
      aiPlan,
      format,
      projectDataJson,
    ]
  );

  if (!isOpen) return null;

  const activeFile =
    bundle.files.find((f) => f.path === selectedPath) || bundle.files[0];

  const handleDownload = async () => {
    try {
      setIsDownloading(true);
      await downloadWebsiteExportBundle(bundle);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCopyFile = async () => {
    if (!activeFile?.previewableText) return;
    await navigator.clipboard.writeText(activeFile.previewableText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="website-export-title"
        className="vf-themed-modal flex h-[90vh] max-h-[840px] w-full max-w-5xl flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--border)]">
              <FileCode2 size={16} />
            </div>
            <div className="min-w-0">
              <h2
                id="website-export-title"
                className="text-sm font-bold text-[var(--text-primary)] truncate"
              >
                Export Production Website
              </h2>
              <p className="text-[11px] text-[var(--text-muted)] truncate">
                {projectName} &middot; {bundle.createdPages.length} page
                {bundle.createdPages.length === 1 ? '' : 's'} &middot;{' '}
                {bundle.files.length} files packaged
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenPublish && (
              <StudioButton
                size="sm"
                variant="cyan"
                onClick={() => {
                  onClose();
                  onOpenPublish();
                }}
              >
                <Rocket size={13} />
                <span className="hidden sm:inline">Publish Online</span>
              </StudioButton>
            )}
            <StudioButton
              size="sm"
              variant="primary"
              disabled={!bundle.validation.isValid || isDownloading}
              onClick={handleDownload}
            >
              <Download size={13} />
              <span>{isDownloading ? 'Packaging...' : 'Download ZIP'}</span>
            </StudioButton>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close export modal"
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X size={17} />
            </button>
          </div>
        </header>

        {/* Body Split: Left Options + Validation | Right Code Explorer */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* Left Column */}
          <div className="w-full lg:w-[370px] shrink-0 border-b lg:border-b-0 lg:border-r border-[var(--border)] overflow-y-auto p-4 space-y-4 custom-scrollbar bg-[var(--surface-raised)]">
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                1. Export Target Format
              </div>
              <div className="space-y-2">
                {FORMAT_OPTIONS.map((opt) => {
                  const active = format === opt.id;
                  const Icon = opt.Icon;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setFormat(opt.id);
                      }}
                      className={`w-full rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] shadow-xs'
                          : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Icon
                            size={14}
                            className={active ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'}
                          />
                          <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                            {opt.title}
                          </span>
                        </div>
                        <StatusBadge tone={active ? 'violet' : 'neutral'}>{opt.badge}</StatusBadge>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                        {opt.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Export Validation Report */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  2. Pre-Export Validation
                </span>
                <StatusBadge
                  tone={
                    bundle.validation.errorsCount > 0
                      ? 'coral'
                      : bundle.validation.warningsCount > 0
                      ? 'amber'
                      : 'lime'
                  }
                  dot
                >
                  {bundle.validation.errorsCount > 0
                    ? `${bundle.validation.errorsCount} Blocking`
                    : bundle.validation.warningsCount > 0
                    ? `${bundle.validation.warningsCount} Warnings`
                    : 'All Checks Passed'}
                </StatusBadge>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2">
                  <div className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                    {bundle.validation.stats.pageCount}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)]">Pages</div>
                </div>
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2">
                  <div className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                    {bundle.validation.stats.assetCount}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)]">Media Refs</div>
                </div>
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2">
                  <div className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                    {bundle.validation.stats.linkCount}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)]">Links</div>
                </div>
              </div>

              {bundle.validation.issues.length === 0 ? (
                <div className="rounded-xl border border-[var(--accent-lime)]/35 bg-[var(--accent-lime-soft)] p-3 text-xs text-[var(--text-primary)] flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-[var(--accent-lime)] shrink-0" />
                  <span>
                    Structure, assets, links, CSS media queries, and scripts validated cleanly.
                  </span>
                </div>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5 custom-scrollbar">
                  {bundle.validation.issues.map((issue, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-[11px] flex items-start gap-2"
                    >
                      {issue.severity === 'error' ? (
                        <AlertTriangle size={13} className="text-[var(--danger)] shrink-0 mt-0.5" />
                      ) : issue.severity === 'warning' ? (
                        <AlertTriangle size={13} className="text-[var(--accent-amber)] shrink-0 mt-0.5" />
                      ) : (
                        <Info size={13} className="text-[var(--accent-cyan)] shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="font-medium text-[var(--text-primary)]">{issue.message}</div>
                        {issue.recommendation && (
                          <div className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                            {issue.recommendation}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: File Explorer + Code Inspector */}
          <div className="flex-1 flex flex-col sm:flex-row min-w-0 overflow-hidden bg-[var(--surface)]">
            <div className="w-full sm:w-56 shrink-0 border-b sm:border-b-0 sm:border-r border-[var(--border)] overflow-y-auto p-2.5 space-y-1 max-h-44 sm:max-h-none custom-scrollbar">
              <div className="flex items-center gap-1.5 px-2 py-1 text-[10.5px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                <FolderTree size={12} />
                <span>Files ({bundle.files.length})</span>
              </div>
              {bundle.files.map((f) => {
                const isSelected = activeFile?.path === f.path;
                return (
                  <button
                    key={f.path}
                    type="button"
                    onClick={() => setSelectedPath(f.path)}
                    className={`w-full rounded-lg px-2.5 py-1.5 text-left text-[11px] font-mono truncate transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                    }`}
                    title={f.path}
                  >
                    {f.path}
                  </button>
                );
              })}
            </div>

            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
              <div className="flex h-10 shrink-0 items-center justify-between border-b border-[var(--border)] px-3.5 bg-[var(--surface-raised)]">
                <span className="text-xs font-mono font-semibold text-[var(--text-primary)] truncate">
                  {activeFile?.path}
                </span>
                {activeFile?.previewableText && (
                  <StudioButton size="xs" variant="secondary" onClick={handleCopyFile}>
                    {copied ? <Check size={11} /> : <Copy size={11} />}
                    {copied ? 'Copied' : 'Copy'}
                  </StudioButton>
                )}
              </div>
              <pre className="flex-1 overflow-auto p-4 text-[11.5px] leading-relaxed font-mono text-[var(--text-secondary)] bg-[var(--background)] select-text custom-scrollbar">
                {activeFile?.previewableText ||
                  `[Binary media asset: ${activeFile?.path} (${
                    activeFile?.content instanceof Uint8Array ? activeFile.content.byteLength : 0
                  } bytes)]`}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
