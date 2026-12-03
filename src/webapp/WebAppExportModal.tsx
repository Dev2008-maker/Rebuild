import { useMemo, useState } from 'react';
import {
  X,
  Download,
  Code2,
  CheckCircle2,
  Database,
  FileCode,
  Copy,
  Check,
  Rocket,
} from 'lucide-react';
import type { ProjectBackendState } from '../types/backend';
import type { VFWebAppProjectData } from '../types/project';
import { downloadWebAppExportZip, generateWebAppExportFiles } from './webAppExport';
import { StudioButton, StatusBadge } from '../components/ui';

interface WebAppExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPublish?: () => void;
  projectName: string;
  appData: VFWebAppProjectData;
  backendState: ProjectBackendState | null;
}

export default function WebAppExportModal({
  isOpen,
  onClose,
  onOpenPublish,
  projectName,
  appData,
  backendState,
}: WebAppExportModalProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const [isZipping, setIsZipping] = useState(false);

  const bundle = useMemo(
    () => generateWebAppExportFiles(projectName, appData, backendState),
    [projectName, appData, backendState]
  );

  if (!isOpen) return null;

  const activeFile = bundle.files[selectedIdx] || bundle.files[0];

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownload = async () => {
    setIsZipping(true);
    try {
      await downloadWebAppExportZip(projectName, appData, backendState);
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="webapp-export-title"
        className="flex h-[88vh] max-h-[820px] w-full max-w-5xl flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border)] px-5 bg-[var(--surface)]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--border)]">
              <Code2 size={16} />
            </div>
            <div>
              <h2 id="webapp-export-title" className="text-sm font-bold text-[var(--text-primary)]">
                Export Full-Stack Web Application
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                {projectName} · {appData.routes.length} routes · {bundle.files.length} files (React + Vite + SQL + .env.example)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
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
                <span>Publish Beta</span>
              </StudioButton>
            )}
            <StudioButton size="sm" variant="primary" onClick={handleDownload} disabled={isZipping}>
              <Download size={13} />
              <span>{isZipping ? 'Packaging ZIP...' : 'Download Web App ZIP'}</span>
            </StudioButton>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close web app export"
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X size={17} />
            </button>
          </div>
        </header>

        <div className="flex flex-1 min-h-0 overflow-hidden">
          <div className="w-64 shrink-0 border-r border-[var(--border)] bg-[var(--surface-raised)] p-3 overflow-y-auto space-y-3 sidebar-scroll">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--text-primary)]">Bundle Readiness</span>
                <StatusBadge tone="lime" dot>Ready</StatusBadge>
              </div>
              <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                <CheckCircle2 size={12} className="text-[var(--success)]" />
                <span>{appData.files.length} app source modules</span>
              </div>
              <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                <Database size={12} className="text-[var(--accent-cyan)]" />
                <span>{backendState?.tables.length || 0} SQL tables &amp; endpoints</span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="px-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Archive Files ({bundle.files.length})
              </div>
              {bundle.files.map((f, idx) => (
                <button
                  key={f.path}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  className={`w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-left truncate transition-colors cursor-pointer ${
                    idx === selectedIdx
                      ? 'bg-[var(--surface)] text-[var(--accent)] font-semibold border border-[var(--border)] shadow-2xs'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] border border-transparent'
                  }`}
                >
                  <FileCode size={12} className="shrink-0" />
                  <span className="truncate">{f.path}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 flex flex-col min-w-0 bg-[var(--surface)]">
            <div className="flex h-10 items-center justify-between border-b border-[var(--border)] px-4 bg-[var(--surface-raised)]">
              <span className="text-xs font-mono font-semibold text-[var(--text-primary)]">
                {activeFile?.path}
              </span>
              <StudioButton size="xs" variant="secondary" onClick={handleCopy}>
                {copied ? <Check size={12} /> : <Copy size={12} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </StudioButton>
            </div>
            <div className="flex-1 overflow-auto p-4 bg-[#F7F7FC]">
              <pre className="text-xs font-mono text-[#202236] leading-relaxed whitespace-pre-wrap">
                <code>{activeFile?.content}</code>
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
