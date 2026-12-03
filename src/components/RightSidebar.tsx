import { useState, useEffect } from 'react';
import {
  SlidersHorizontal,
  Settings,
  Sparkles,
  Database,
  CheckCircle2,
  AlertTriangle,
  Webhook,
  ShieldCheck,
} from 'lucide-react';
import ContextualInspector from '../editor/ContextualInspector';
import type { SelectedComponentInfo, VFPageInfo } from '../editor/useGrapesEditor';
import type { ProjectBackendState } from '../types/backend';
import type { WebAppCompileDiagnostic } from '../types/webApp';
import { PanelHeader, StatusBadge, StudioButton, StudioTabs, type StudioTabItem } from './ui';

interface RightSidebarProps {
  styleContainerId: string;
  traitContainerId: string;
  selectedInfo: SelectedComponentInfo | null;
  pages?: VFPageInfo[];
  onUpdateStyle: (style: Record<string, string>) => void;
  onUpdateAttributes: (attrs: Record<string, string>) => void;
  onUpdateContent: (content: string) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onSelectParent: () => void;
  onDetachReusable?: () => void;
  onOpenUnifiedAI?: () => void;
  // Real Backend & Compiler Status Props
  projectName?: string;
  backendState?: ProjectBackendState | null;
  routesCount?: number;
  filesCount?: number;
  compileDiagnostics?: WebAppCompileDiagnostic[];
  onOpenBackendSurface?: () => void;
  onProvisionBackend?: () => void;
  hasBackendBlueprint?: boolean;
}

type WebsiteRightTab = 'inspector' | 'style' | 'traits' | 'backend';

export default function RightSidebar({
  styleContainerId,
  traitContainerId,
  selectedInfo,
  pages = [],
  onUpdateStyle,
  onUpdateAttributes,
  onUpdateContent,
  onDelete,
  onDuplicate,
  onSelectParent,
  onDetachReusable,
  onOpenUnifiedAI,
  projectName = 'Rebuild Project',
  backendState = null,
  routesCount = 0,
  filesCount = 0,
  compileDiagnostics = [],
  onOpenBackendSurface,
  onProvisionBackend,
  hasBackendBlueprint = false,
}: RightSidebarProps) {
  const [tab, setTab] = useState<WebsiteRightTab>('inspector');

  useEffect(() => {
    if (selectedInfo && tab === 'inspector') {
      // Keep inspector focused
    }
  }, [selectedInfo, tab]);

  const tabItems: StudioTabItem<WebsiteRightTab>[] = [
    {
      id: 'inspector',
      label: 'Inspect',
      icon: <Sparkles size={11} className="hidden xl:inline" />,
      badgeDot: Boolean(selectedInfo),
    },
    {
      id: 'style',
      label: 'Styles',
      icon: <SlidersHorizontal size={11} className="hidden xl:inline" />,
    },
    {
      id: 'traits',
      label: 'Attrs',
      icon: <Settings size={11} className="hidden xl:inline" />,
    },
    {
      id: 'backend',
      label: 'Backend',
      icon: <Database size={11} className="hidden xl:inline" />,
      badgeDot: compileDiagnostics.length > 0,
    },
  ];

  return (
    <aside className="flex h-full w-full md:w-[276px] xl:w-[304px] shrink-0 flex-col border-l border-[var(--border)] bg-[var(--surface)] select-none overflow-hidden">
      {/* Segmented Inspector Mode Header */}
      <div className="border-b border-[var(--border)] bg-[var(--surface)] p-2 shrink-0">
        <StudioTabs items={tabItems} value={tab} onChange={setTab} size="xs" />
      </div>

      {/* 1. Contextual React Inspector */}
      {tab === 'inspector' && (
        <ContextualInspector
          selectedInfo={selectedInfo}
          pages={pages}
          onUpdateStyle={onUpdateStyle}
          onUpdateAttributes={onUpdateAttributes}
          onUpdateContent={onUpdateContent}
          onDelete={onDelete}
          onDuplicate={onDuplicate}
          onSelectParent={onSelectParent}
          onDetachReusable={onDetachReusable}
          onEditWithAI={onOpenUnifiedAI}
        />
      )}

      {/* 2. GrapesJS Style Manager Container (Always kept mounted in DOM) */}
      <div
        id={styleContainerId}
        className={`sidebar-scroll flex-1 overflow-y-auto bg-[var(--surface)] ${
          tab !== 'style' ? 'hidden' : 'block'
        }`}
      />

      {/* 3. GrapesJS Trait Manager Container (Always kept mounted in DOM) */}
      <div
        id={traitContainerId}
        className={`sidebar-scroll flex-1 overflow-y-auto bg-[var(--surface)] ${
          tab !== 'traits' ? 'hidden' : 'block'
        }`}
      />

      {/* 4. Project Backend & Compiler Overview */}
      {tab === 'backend' && (
        <div className="flex flex-1 flex-col bg-[var(--surface)] overflow-hidden">
          <PanelHeader title="Project Tools" subtitle={projectName} tone="cyan" />
          <div className="sidebar-scroll flex-1 overflow-y-auto p-3.5 space-y-3.5">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-[var(--text-primary)]">
                <span className="inline-flex items-center gap-1.5">
                  <Database size={13} className="text-[var(--accent-cyan)]" />
                  <span>Database</span>
                </span>
                <StatusBadge tone={backendState && backendState.tables.length > 0 ? 'lime' : 'amber'}>
                  {backendState ? `${backendState.tables.length} tables` : 'Not loaded'}
                </StatusBadge>
              </div>
              {backendState && backendState.tables.length > 0 ? (
                <div className="space-y-1">
                  {backendState.tables.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px]"
                    >
                      <span className="font-mono text-[var(--text-primary)] truncate">{t.name}</span>
                      <span className="text-[10px] font-mono text-[var(--text-muted)]">
                        {backendState.recordsByTable[t.id]?.length || 0} rows
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-[var(--text-muted)]">
                  No tables provisioned yet for this project.
                </p>
              )}

              <div className="border-t border-[var(--border)] pt-2 space-y-1 text-[11px] text-[var(--text-secondary)]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1">
                    <Webhook size={11} className="text-[var(--accent-cyan)]" />
                    <span>API Endpoints</span>
                  </span>
                  <span className="font-mono font-semibold text-[var(--text-primary)]">
                    {backendState?.endpoints.length ?? 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck size={11} className="text-[var(--accent)]" />
                    <span>Auth Users</span>
                  </span>
                  <span className="font-mono font-semibold text-[var(--text-primary)]">
                    {backendState?.users.length ?? 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Pages / Routes / Files</span>
                  <span className="font-mono font-semibold text-[var(--text-primary)]">
                    {pages.length} / {routesCount} / {filesCount}
                  </span>
                </div>
              </div>

              {onOpenBackendSurface && (
                <StudioButton size="xs" variant="cyan" className="w-full" onClick={onOpenBackendSurface}>
                  <Database size={12} />
                  <span>Open Database &amp; Auth Tools</span>
                </StudioButton>
              )}

              {hasBackendBlueprint &&
                (!backendState || backendState.tables.length === 0) &&
                onProvisionBackend && (
                  <StudioButton size="xs" variant="secondary" className="w-full" onClick={onProvisionBackend}>
                    <Sparkles size={12} />
                    <span>Provision Blueprint Schema</span>
                  </StudioButton>
                )}
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3 space-y-1.5">
              <div className="text-xs font-bold text-[var(--text-primary)]">Compiler Status</div>
              {compileDiagnostics.length === 0 ? (
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--success)] font-medium">
                  <CheckCircle2 size={13} />
                  <span>
                    {filesCount > 0 ? `${filesCount} code files ready.` : 'Visual workspace ready.'}
                  </span>
                </div>
              ) : (
                <div className="text-[11px] text-[var(--danger)] space-y-1">
                  {compileDiagnostics.map((d, idx) => (
                    <div key={idx} className="flex items-start gap-1">
                      <AlertTriangle size={12} className="shrink-0 mt-0.5" />
                      <span>
                        {d.file}:{d.line} — {d.message}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
