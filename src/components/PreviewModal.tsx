import { useState, useEffect } from 'react';
import { X, ExternalLink, Monitor, Tablet, Smartphone } from 'lucide-react';
import { buildStandalonePreviewHtml } from '../utils/exportWebsite';
import type { ProjectDesignSystem } from '../types/designSystem';

interface PreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  html: string;
  css: string;
  projectName: string;
  designSystem?: ProjectDesignSystem;
}

type DeviceMode = 'desktop' | 'tablet' | 'mobile';

export default function PreviewModal({
  isOpen,
  onClose,
  html,
  css,
  projectName,
  designSystem,
}: PreviewModalProps) {
  const [device, setDevice] = useState<DeviceMode>('desktop');

  // Handle Escape key to exit preview
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Build standalone preview HTML with inlined CSS and clean body content
  const previewHtml = buildStandalonePreviewHtml(projectName, html, css, '', designSystem);

  const getContainerWidth = () => {
    switch (device) {
      case 'mobile':
        return 'w-[375px] h-[667px] shadow-2xl rounded-2xl border border-[#E4E4E7] overflow-hidden';
      case 'tablet':
        return 'w-[768px] h-[90%] shadow-2xl rounded-xl border border-[#E4E4E7] overflow-hidden';
      case 'desktop':
      default:
        return 'w-full h-full shadow-sm rounded-md overflow-hidden';
    }
  };

  const openInNewTab = () => {
    try {
      const blob = new Blob([previewHtml], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const newTab = window.open(url, '_blank');
      if (!newTab) {
        alert('Pop-up was blocked by your browser. Please allow pop-ups for this page to view in a new tab.');
      }
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      console.error('Failed to open preview in new tab:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[var(--background)] animate-in fade-in duration-150">
      {/* Top Preview Bar */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Preview
          </span>
          <span className="text-xs text-[var(--border)]">|</span>
          <span className="text-xs font-medium text-[var(--text-primary)] truncate max-w-[200px]">
            {projectName || 'Rebuild Website'}
          </span>
        </div>

        {/* Viewport Width Controls */}
        <div className="flex items-center gap-1 rounded-md border border-[var(--border)] p-0.5 bg-[var(--surface-raised)]">
          <button
            title="Desktop view (100%)"
            onClick={() => setDevice('desktop')}
            className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              device === 'desktop'
                ? 'bg-[var(--surface)] text-[var(--accent)] border border-[var(--border)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Monitor size={14} />
            <span className="hidden sm:inline">Desktop</span>
          </button>
          <button
            title="Tablet view (768px)"
            onClick={() => setDevice('tablet')}
            className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              device === 'tablet'
                ? 'bg-[var(--surface)] text-[var(--accent)] border border-[var(--border)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Tablet size={14} />
            <span className="hidden sm:inline">Tablet</span>
          </button>
          <button
            title="Mobile view (375px)"
            onClick={() => setDevice('mobile')}
            className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
              device === 'mobile'
                ? 'bg-[var(--surface)] text-[var(--accent)] border border-[var(--border)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Smartphone size={14} />
            <span className="hidden sm:inline">Mobile</span>
          </button>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={openInNewTab}
            title="Open preview in new tab"
            className="flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <ExternalLink size={13} />
            <span className="hidden sm:inline">New Tab</span>
          </button>
          <button
            onClick={onClose}
            title="Return to editor (Esc)"
            className="flex items-center gap-1 rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
          >
            <X size={14} />
            <span>Return to Editor</span>
          </button>
        </div>
      </header>

      {/* Sandboxed Preview Canvas (preserved user design) */}
      <main
        className="flex flex-1 items-center justify-center overflow-auto bg-[var(--workspace-bg)] p-4 md:p-8"
        style={{
          backgroundImage: 'radial-gradient(var(--canvas-dot) 1.25px, transparent 1.25px)',
          backgroundSize: '22px 22px',
        }}
      >
        <div className={`vf-user-canvas-preserve transition-all duration-200 bg-white ${getContainerWidth()}`}>
          <iframe
            key={`${isOpen}-${html.length}-${css.length}`}
            title="Website Preview"
            srcDoc={previewHtml}
            sandbox="allow-scripts allow-same-origin"
            className="h-full w-full border-none bg-white"
          />
        </div>
      </main>
    </div>
  );
}
