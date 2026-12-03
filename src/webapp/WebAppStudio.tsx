import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  FolderCode,
  Route as RouteIcon,
  Blocks,
  Component,
  Play,
  Code2,
  Columns2,
  Monitor,
  Tablet,
  Smartphone,
  Plus,
  Trash2,
  Check,
  X,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Database,
  Loader2,
  Lock,
  Unlock,
  Wrench,
  ShieldCheck,
  Webhook,
} from 'lucide-react';
import type { ProjectBackendState } from '../types/backend';
import type { VFWebAppProjectData } from '../types/project';
import type {
  WebAppCompileDiagnostic,
  WebAppFile,
  WebAppRoute,
} from '../types/webApp';
import { WEBAPP_COMPONENT_SNIPPETS } from './webAppTemplates';
import {
  checkAIStatus,
  compileWebAppFiles,
  executeUnifiedAI,
} from '../utils/aiClient';
import {
  PanelHeader,
  StatusBadge,
  StudioButton,
  StudioIconButton,
  StudioInput,
  StudioTextarea,
} from '../components/ui';

interface WebAppStudioProps {
  projectId: string;
  projectName: string;
  appData: VFWebAppProjectData;
  onChangeAppData: (next: VFWebAppProjectData) => void;
  backendState: ProjectBackendState | null;
  onOpenBackendStudio: () => void;
  onProvisionSuggestedBackend: () => void;
  onCompiledHtmlChange?: (html: string) => void;
  onDiagnosticsChange?: (
    diagnostics: WebAppCompileDiagnostic[],
    runtimeError: string | null
  ) => void;
  onOpenAIDebug?: () => void;
  onSyncToVisualCanvas?: () => void;
  showLeftSidebar?: boolean;
  showRightSidebar?: boolean;
}

type LeftTab = 'ai' | 'files' | 'routes' | 'blocks' | 'components';
type WorkspaceViewMode = 'split' | 'preview' | 'code';
type PreviewViewport = 'desktop' | 'tablet' | 'mobile';

interface PendingAIProposal {
  summary: string;
  modelUsed?: string;
  updatedFiles: WebAppFile[];
  updatedRoutes?: WebAppRoute[];
  validationPassed?: boolean;
  remainingDiagnostics?: WebAppCompileDiagnostic[];
  diagnosticAnalysis?: {
    affectedFile: string;
    likelyCause: string;
    suggestedFix: string;
  };
}

interface AIProviderStatusInfo {
  configured: boolean;
  provider: string;
  model: string;
}

export default function WebAppStudio({
  projectId,
  projectName,
  appData,
  onChangeAppData,
  backendState,
  onOpenBackendStudio,
  onProvisionSuggestedBackend,
  onCompiledHtmlChange,
  onDiagnosticsChange,
  onOpenAIDebug,
  onSyncToVisualCanvas,
  showLeftSidebar = true,
  showRightSidebar = true,
}: WebAppStudioProps) {
  const [leftTab, setLeftTab] = useState<LeftTab>('ai');
  const [viewMode, setViewMode] = useState<WorkspaceViewMode>('split');
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');

  const activeFilePath =
    appData.activeFilePath && appData.files.some((f) => f.path === appData.activeFilePath)
      ? appData.activeFilePath
      : appData.files[0]?.path || 'src/App.tsx';
  const activeFile = appData.files.find((f) => f.path === activeFilePath) || appData.files[0];

  // Compiler & Live Runtime State
  const [compiledHtml, setCompiledHtml] = useState('');
  const [diagnostics, setDiagnostics] = useState<WebAppCompileDiagnostic[]>([]);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [isCompiling, setIsCompiling] = useState(false);

  // AI Assistant State (Preview / Apply / Reject / Undo / Debug Verification)
  const [aiPrompt, setAiPrompt] = useState('');
  const [isAiBusy, setIsAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [pendingProposal, setPendingProposal] = useState<PendingAIProposal | null>(null);
  const [undoStack, setUndoStack] = useState<Array<{ files: WebAppFile[]; routes: WebAppRoute[] }>>([]);
  const [postApplyVerification, setPostApplyVerification] = useState<string | null>(null);
  const [awaitingPostApplyVerify, setAwaitingPostApplyVerify] = useState(false);
  const [aiStatus, setAiStatus] = useState<AIProviderStatusInfo | null>(null);

  // File / Route Creation Inputs
  const [newFileName, setNewFileName] = useState('');
  const [newRouteName, setNewRouteName] = useState('');

  useEffect(() => {
    let active = true;
    checkAIStatus<{ configured?: boolean; provider?: string; model?: string }>()
      .then((data) => {
        if (active && typeof data?.configured === 'boolean') {
          setAiStatus({
            configured: data.configured,
            provider: String(data.provider || 'gemini'),
            model: String(data.model || 'gemini-3.5-flash-lite'),
          });
        }
      })
      .catch(() => {
        // Ignore transient status fetch issues
      });
    return () => {
      active = false;
    };
  }, []);

  const compileApp = useCallback(
    async (filesToCompile: WebAppFile[]): Promise<boolean> => {
      setIsCompiling(true);
      setRuntimeError(null);
      try {
        const data = await compileWebAppFiles<{
          success?: boolean;
          previewHtml?: string;
          diagnostics?: WebAppCompileDiagnostic[];
        }>({
          title: projectName,
          projectId,
          files: filesToCompile,
        });
        if (data.success && data.previewHtml) {
          setCompiledHtml(data.previewHtml);
          setDiagnostics([]);
          onCompiledHtmlChange?.(data.previewHtml);
          if (awaitingPostApplyVerify) {
            setPostApplyVerification(
              `Patch applied & recompiled cleanly across ${filesToCompile.length} files (0 errors).`
            );
            setAwaitingPostApplyVerify(false);
          }
          return true;
        } else {
          const nextDiags = Array.isArray(data.diagnostics) ? data.diagnostics : [];
          setDiagnostics(nextDiags);
          if (nextDiags.length > 0) {
            setCompiledHtml((prev) => prev || '');
          }
          if (awaitingPostApplyVerify) {
            setPostApplyVerification(null);
            setAwaitingPostApplyVerify(false);
          }
          return false;
        }
      } catch (err) {
        setDiagnostics([
          {
            file: 'compiler',
            line: 1,
            column: 1,
            message: err instanceof Error ? err.message : 'Unable to reach Web App compiler.',
          },
        ]);
        setAwaitingPostApplyVerify(false);
        return false;
      } finally {
        setIsCompiling(false);
      }
    },
    [projectId, projectName, onCompiledHtmlChange, awaitingPostApplyVerify]
  );

  useEffect(() => {
    const t = window.setTimeout(() => {
      void compileApp(appData.files);
    }, 280);
    return () => window.clearTimeout(t);
  }, [appData.files, compileApp]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.data && e.data.type === 'rebuild-webapp-error') {
        setRuntimeError(String(e.data.message || 'Runtime exception in preview'));
      } else if (e.data && e.data.type === 'rebuild-webapp-ready') {
        setRuntimeError(null);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  useEffect(() => {
    onDiagnosticsChange?.(diagnostics, runtimeError);
  }, [diagnostics, runtimeError, onDiagnosticsChange]);

  const handleFileContentChange = (nextContent: string) => {
    if (!activeFile) return;
    const nextFiles = appData.files.map((f) =>
      f.path === activeFile.path ? { ...f, content: nextContent } : f
    );
    onChangeAppData({ ...appData, files: nextFiles });
  };

  const handleSelectFile = (path: string) => {
    onChangeAppData({ ...appData, activeFilePath: path });
  };

  const handleAddFile = () => {
    const clean = newFileName.trim().replace(/^\/+/, '');
    if (!clean) return;
    const finalPath = clean.startsWith('src/') ? clean : `src/components/${clean}`;
    if (appData.files.some((f) => f.path === finalPath)) return;
    const compName =
      clean
        .replace(/\.[^.]+$/, '')
        .replace(/[^a-zA-Z0-9]/g, '') || 'CustomPanel';
    const content = finalPath.endsWith('.css')
      ? `/* ${finalPath} */\n`
      : `import React from 'react';\n\nexport default function ${compName}() {\n  return (\n    <div className="app-card">\n      <h3 style={{ margin: '0 0 6px' }}>${compName}</h3>\n      <p style={{ margin: 0, fontSize: 13, color: 'var(--app-muted)' }}>Editable component ready.</p>\n    </div>\n  );\n}\n`;
    const nextFiles: WebAppFile[] = [
      ...appData.files,
      {
        path: finalPath,
        language: finalPath.endsWith('.css') ? 'css' : finalPath.endsWith('.ts') ? 'ts' : 'tsx',
        content,
      },
    ];
    onChangeAppData({ ...appData, files: nextFiles, activeFilePath: finalPath });
    setNewFileName('');
  };

  const handleDeleteFile = (path: string) => {
    if (path === 'src/App.tsx') return;
    const nextFiles = appData.files.filter((f) => f.path !== path);
    onChangeAppData({
      ...appData,
      files: nextFiles,
      activeFilePath: activeFilePath === path ? nextFiles[0]?.path : activeFilePath,
    });
  };

  const handleAddRoute = () => {
    const title = newRouteName.trim();
    if (!title) return;
    const slug =
      '/' +
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    const compName = title.replace(/[^a-zA-Z0-9]/g, '') + 'Page';
    const filePath = `src/pages/${compName}.tsx`;

    const nextRoutes: WebAppRoute[] = [
      ...appData.routes,
      {
        id: `rt_${Date.now()}`,
        path: slug,
        title,
        componentName: compName,
        filePath,
        requiresAuth: false,
      },
    ];

    const pageFile: WebAppFile = {
      path: filePath,
      language: 'tsx',
      content: `import React, { useState } from 'react';

export default function ${compName}() {
  const [note, setNote] = useState('${title} workspace ready');
  return (
    <div className="app-card">
      <h2 style={{ margin: '0 0 8px' }}>${title}</h2>
      <p style={{ margin: '0 0 12px', color: 'var(--app-muted)', fontSize: 13 }}>{note}</p>
      <button type="button" className="app-btn-primary" onClick={() => setNote('Updated interactively at ' + new Date().toLocaleTimeString())}>
        Test Interaction
      </button>
    </div>
  );
}
`,
    };

    const nextFiles = appData.files.some((f) => f.path === filePath)
      ? appData.files
      : [...appData.files, pageFile];

    onChangeAppData({
      ...appData,
      routes: nextRoutes,
      files: nextFiles,
      activeFilePath: filePath,
    });
    setNewRouteName('');
  };

  const handleToggleRouteAuth = (routeId: string) => {
    onChangeAppData({
      ...appData,
      routes: appData.routes.map((r) =>
        r.id === routeId ? { ...r, requiresAuth: !r.requiresAuth } : r
      ),
    });
  };

  const detectedComponentFiles = useMemo(
    () =>
      appData.files.filter(
        (f) =>
          (f.path.startsWith('src/components/') || f.path.startsWith('src/pages/')) &&
          (f.path.endsWith('.tsx') || f.path.endsWith('.jsx'))
      ),
    [appData.files]
  );

  const activeRoute = useMemo(
    () => appData.routes.find((r) => r.filePath === activeFilePath) || appData.routes[0],
    [appData.routes, activeFilePath]
  );

  const runAIAssist = async (
    instructionText: string,
    capability: 'webapp_edit' | 'webapp_debug' = 'webapp_edit'
  ) => {
    const cleanInstr = instructionText.trim();
    if (!cleanInstr || isAiBusy) return;
    setIsAiBusy(true);
    setAiError(null);
    setPendingProposal(null);
    setPostApplyVerification(null);

    try {
      const diagSummary = [
        ...diagnostics.map((d) => `${d.file}:${d.line}:${d.column} - ${d.message}`),
        ...(runtimeError ? [`Runtime Error: ${runtimeError}`] : []),
      ].join('\n');

      const schemaSummary = backendState
        ? backendState.tables.map((t) => `${t.name}(${t.columns.map((c) => c.name).join(',')})`).join('; ')
        : '';

      const routesSummary = appData.routes
        .map((r) => `${r.path} -> ${r.filePath} (${r.componentName}${r.requiresAuth ? ', protected' : ''})`)
        .join('\n');

      const data = await executeUnifiedAI<{
        success?: boolean;
        summary?: string;
        modelUsed?: string;
        updatedFiles?: WebAppFile[];
        updatedRoutes?: WebAppRoute[];
        validationPassed?: boolean;
        remainingDiagnostics?: WebAppCompileDiagnostic[];
        diagnosticAnalysis?: {
          affectedFile: string;
          likelyCause: string;
          suggestedFix: string;
        };
        message?: string;
        error?: string;
      }>({
        action: capability === 'webapp_debug' ? 'debug_code' : 'edit_app_feature',
        instruction: cleanInstr,
        projectId,
        projectName,
        assistRequest: {
          instruction: cleanInstr,
          projectId,
          projectName,
          files: appData.files,
          activeFilePath,
          activeRoutePath: activeRoute?.path,
          routesSummary: routesSummary || undefined,
          diagnosticsText: diagSummary || undefined,
          existingSchemaSummary: schemaSummary || undefined,
        },
      });

      if (!data.updatedFiles || data.updatedFiles.length === 0) {
        throw new Error(data.summary || 'AI returned no code modifications for this instruction.');
      }

      setPendingProposal({
        summary: data.summary || 'Proposed Web App updates ready.',
        modelUsed: data.modelUsed,
        updatedFiles: data.updatedFiles,
        updatedRoutes: data.updatedRoutes,
        validationPassed: data.validationPassed,
        remainingDiagnostics: data.remainingDiagnostics,
        diagnosticAnalysis: data.diagnosticAnalysis,
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach AI assistant.');
    } finally {
      setIsAiBusy(false);
    }
  };

  const applyAIProposal = () => {
    if (!pendingProposal) return;
    setUndoStack((prev) => [{ files: appData.files, routes: appData.routes }, ...prev.slice(0, 7)]);

    const normalizePath = (p: string) => p.replace(/^\/+/, '').trim();
    const mergedMap = new Map<string, WebAppFile>();
    for (const f of appData.files) {
      const k = normalizePath(f.path);
      if (k) mergedMap.set(k, { ...f, path: k });
    }
    for (const nf of pendingProposal.updatedFiles) {
      const k = normalizePath(nf.path);
      if (k) mergedMap.set(k, { ...nf, path: k });
    }

    setAwaitingPostApplyVerify(true);
    onChangeAppData({
      ...appData,
      files: Array.from(mergedMap.values()),
      routes:
        pendingProposal.updatedRoutes && pendingProposal.updatedRoutes.length > 0
          ? pendingProposal.updatedRoutes
          : appData.routes,
      activeFilePath: pendingProposal.updatedFiles[0]?.path || activeFilePath,
    });
    setPendingProposal(null);
    setAiPrompt('');
  };

  const handleUndoAI = () => {
    if (undoStack.length === 0) return;
    const [prevSnapshot, ...rest] = undoStack;
    setUndoStack(rest);
    setPostApplyVerification('Reverted last AI edit and triggered recompile.');
    onChangeAppData({
      ...appData,
      files: prevSnapshot.files,
      routes: prevSnapshot.routes,
    });
  };

  const insertSnippetIntoActiveFile = (snippetCode: string) => {
    if (!activeFile || !activeFile.path.endsWith('.tsx')) return;
    const returnIdx = activeFile.content.lastIndexOf('</div>');
    const updated =
      returnIdx >= 0
        ? `${activeFile.content.slice(0, returnIdx)}\n      ${snippetCode}\n    ${activeFile.content.slice(returnIdx)}`
        : `${activeFile.content}\n// Snippet:\n/*\n${snippetCode}\n*/\n`;
    handleFileContentChange(updated);
  };

  const previewFrameWidth =
    viewport === 'mobile' ? '390px' : viewport === 'tablet' ? '768px' : '100%';

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden bg-[var(--workspace-bg)]">
      {/* LEFT PANEL */}
      {showLeftSidebar && (
        <aside className="flex w-full md:w-[304px] shrink-0 border-r border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <nav
            aria-label="Web app builder tools"
            className="flex w-[60px] shrink-0 flex-col items-center gap-1 border-r border-[var(--border)] bg-[var(--surface-raised)] py-2.5 px-1"
          >
            {(
              [
                { id: 'ai', label: 'AI', title: 'AI App Builder & Debugger', Icon: Sparkles },
                { id: 'files', label: 'Files', title: 'Project Files & Source', Icon: FolderCode },
                { id: 'routes', label: 'Routes', title: 'Pages & Navigation Routes', Icon: RouteIcon },
                { id: 'blocks', label: 'Blocks', title: 'Reusable UI Snippets', Icon: Blocks },
                { id: 'components', label: 'Comps', title: 'Project React Components', Icon: Component },
              ] as const
            ).map(({ id, label, title, Icon }) => {
              const active = leftTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  title={title}
                  onClick={() => setLeftTab(id)}
                  className={`flex w-full flex-col items-center gap-0.5 rounded-xl py-2 px-1 text-[10px] font-semibold transition-colors cursor-pointer border ${
                    active
                      ? 'bg-[var(--surface)] text-[var(--accent)] border-[var(--border)] shadow-2xs'
                      : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon size={15} />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex flex-1 flex-col min-w-0 overflow-hidden bg-[var(--surface)]">
            {leftTab === 'ai' && (
              <>
                <PanelHeader
                  title="Rebuild AI Builder"
                  subtitle="Build, edit & debug React + TypeScript"
                  tone="violet"
                />
                <div className="flex-1 overflow-y-auto p-3 space-y-3 sidebar-scroll">
                  <StudioTextarea
                    rows={3}
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="Ask AI to add a feature, build a dashboard filter, add a Settings route, or bind a table..."
                  />

                  <div className="flex items-center gap-1.5">
                    <StudioButton
                      size="sm"
                      variant="primary"
                      className="flex-1"
                      disabled={isAiBusy || !aiPrompt.trim()}
                      onClick={() => void runAIAssist(aiPrompt, 'webapp_edit')}
                    >
                      {isAiBusy ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
                      <span>{isAiBusy ? 'Generating...' : 'Propose Edit'}</span>
                    </StudioButton>

                    {undoStack.length > 0 && (
                      <StudioIconButton
                        size="sm"
                        title="Undo last AI edit"
                        onClick={handleUndoAI}
                      >
                        <RotateCcw size={13} />
                      </StudioIconButton>
                    )}
                  </div>

                  {postApplyVerification && (
                    <div className="rounded-xl border border-[var(--success)]/35 bg-emerald-50 p-2.5 text-[11px] font-medium text-emerald-800 flex items-start gap-1.5">
                      <CheckCircle2 size={13} className="shrink-0 mt-0.5 text-[var(--success)]" />
                      <span>{postApplyVerification}</span>
                    </div>
                  )}

                  <div className="space-y-1.5 pt-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      Quick AI Actions (Click to Run)
                    </div>
                    {[
                      {
                        label: 'Add CSV export & summary metrics',
                        prompt: `Add a working Export CSV button and live summary metrics bar to ${activeFilePath}`,
                      },
                      {
                        label: 'Add status badges & delete confirm',
                        prompt: `Add color-coded status badges and a clean confirmation step before deleting items in ${activeFilePath}`,
                      },
                      {
                        label: 'Connect form to backend API',
                        prompt: `Connect form submission in ${activeFilePath} directly to callAppApi('POST', ...) with loading and error handling`,
                      },
                      {
                        label: 'Improve responsive mobile layout',
                        prompt: `Improve responsive desktop and mobile grid/flex layout cleanly across ${activeFilePath} and src/styles/app.css`,
                      },
                    ].map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        disabled={isAiBusy}
                        onClick={() => {
                          setAiPrompt(chip.prompt);
                          void runAIAssist(chip.prompt, 'webapp_edit');
                        }}
                        className="w-full text-left rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-2 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>

                  {(diagnostics.length > 0 || runtimeError) && (
                    <div className="rounded-xl border border-[var(--danger)]/35 bg-[var(--accent-coral-soft)] p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--danger)]">
                        <span className="inline-flex items-center gap-1.5">
                          <Wrench size={13} />
                          <span>Diagnostics Detected</span>
                        </span>
                        <span className="text-[10px] font-mono">
                          {diagnostics.length || 1} issue{(diagnostics.length || 1) === 1 ? '' : 's'}
                        </span>
                      </div>
                      <div className="max-h-24 overflow-y-auto space-y-1 text-[10.5px] font-mono text-[var(--danger)]">
                        {runtimeError && <div>Runtime: {runtimeError}</div>}
                        {diagnostics.map((d, i) => (
                          <div key={i} className="truncate" title={d.message}>
                            {d.file}:{d.line} — {d.message}
                          </div>
                        ))}
                      </div>
                      <StudioButton
                        size="xs"
                        variant="danger"
                        className="w-full"
                        disabled={isAiBusy}
                        onClick={() =>
                          void runAIAssist(
                            'Analyze these compiler/runtime errors, explain the affected file and cause, and return a validated fix.',
                            'webapp_debug'
                          )
                        }
                      >
                        <Sparkles size={12} />
                        <span>Fix Bugs with AI Debug Assistant</span>
                      </StudioButton>
                    </div>
                  )}

                  {aiError && (
                    <div className="rounded-xl border border-[var(--danger)]/40 bg-[var(--accent-coral-soft)] p-2.5 text-[11px] text-[var(--danger)]">
                      {aiError}
                    </div>
                  )}

                  {pendingProposal && (
                    <div className="rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-bold text-[var(--text-primary)]">
                          Review Proposed Edits ({pendingProposal.updatedFiles.length} file
                          {pendingProposal.updatedFiles.length === 1 ? '' : 's'})
                        </div>
                        {typeof pendingProposal.validationPassed === 'boolean' && (
                          <StatusBadge tone={pendingProposal.validationPassed ? 'lime' : 'amber'}>
                            {pendingProposal.validationPassed ? 'Verified OK' : 'Needs Review'}
                          </StatusBadge>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                        {pendingProposal.summary}
                      </p>
                      {pendingProposal.diagnosticAnalysis && (
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2 space-y-1 text-[10.5px]">
                          <div>
                            <strong className="text-[var(--text-primary)]">Affected:</strong>{' '}
                            <span className="font-mono text-[var(--accent)]">
                              {pendingProposal.diagnosticAnalysis.affectedFile}
                            </span>
                          </div>
                          <div>
                            <strong className="text-[var(--text-primary)]">Cause:</strong>{' '}
                            <span className="text-[var(--text-secondary)]">
                              {pendingProposal.diagnosticAnalysis.likelyCause}
                            </span>
                          </div>
                          <div>
                            <strong className="text-[var(--text-primary)]">Fix:</strong>{' '}
                            <span className="text-[var(--text-secondary)]">
                              {pendingProposal.diagnosticAnalysis.suggestedFix}
                            </span>
                          </div>
                        </div>
                      )}
                      <div className="space-y-1">
                        {pendingProposal.updatedFiles.map((f) => (
                          <button
                            key={f.path}
                            type="button"
                            onClick={() => handleSelectFile(f.path)}
                            className="w-full text-left rounded bg-[var(--surface)] px-2 py-1 text-[10px] font-mono text-[var(--text-primary)] border border-[var(--border)] hover:border-[var(--accent)] truncate cursor-pointer"
                          >
                            {f.path}
                          </button>
                        ))}
                      </div>
                      {pendingProposal.remainingDiagnostics &&
                        pendingProposal.remainingDiagnostics.length > 0 && (
                          <div className="rounded bg-[var(--accent-coral-soft)] p-2 text-[10px] font-mono text-[var(--danger)]">
                            Dry-compile check: {pendingProposal.remainingDiagnostics[0].file}:
                            {pendingProposal.remainingDiagnostics[0].line} —{' '}
                            {pendingProposal.remainingDiagnostics[0].message}
                          </div>
                        )}
                      <div className="flex items-center gap-2">
                        <StudioButton size="xs" variant="primary" className="flex-1" onClick={applyAIProposal}>
                          <Check size={12} />
                          <span>Apply &amp; Compile</span>
                        </StudioButton>
                        <StudioButton
                          size="xs"
                          variant="secondary"
                          onClick={() => setPendingProposal(null)}
                        >
                          <X size={12} />
                          <span>Reject</span>
                        </StudioButton>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {leftTab === 'files' && (
              <>
                <PanelHeader title="App Files" count={appData.files.length} tone="cyan" />
                <div className="p-2.5 border-b border-[var(--border)] flex gap-1.5">
                  <StudioInput
                    type="text"
                    value={newFileName}
                    onChange={(e) => setNewFileName(e.target.value)}
                    placeholder="NewComponent.tsx"
                    className="h-8 text-xs"
                  />
                  <StudioButton size="xs" variant="soft" onClick={handleAddFile}>
                    <Plus size={13} />
                  </StudioButton>
                </div>
                <div className="flex-1 overflow-y-auto p-2 space-y-1 sidebar-scroll">
                  {appData.files.map((f) => (
                    <div
                      key={f.path}
                      className={`group flex items-center justify-between rounded-lg px-2.5 py-2 text-xs transition-colors ${
                        f.path === activeFilePath
                          ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectFile(f.path)}
                        className="flex-1 text-left font-mono text-[11px] truncate cursor-pointer"
                      >
                        {f.path}
                      </button>
                      {f.path !== 'src/App.tsx' && (
                        <button
                          type="button"
                          onClick={() => handleDeleteFile(f.path)}
                          title="Delete file"
                          className="opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}

            {leftTab === 'routes' && (
              <>
                <PanelHeader title="App Routes" count={appData.routes.length} tone="lime" />
                <div className="p-2.5 border-b border-[var(--border)] flex gap-1.5">
                  <StudioInput
                    type="text"
                    value={newRouteName}
                    onChange={(e) => setNewRouteName(e.target.value)}
                    placeholder="e.g. Analytics or Settings"
                    className="h-8 text-xs"
                  />
                  <StudioButton size="xs" variant="soft" onClick={handleAddRoute}>
                    <Plus size={13} />
                  </StudioButton>
                </div>
                <div className="flex-1 overflow-y-auto p-2.5 space-y-2 sidebar-scroll">
                  {appData.routes.map((rt) => (
                    <div
                      key={rt.id}
                      onClick={() => handleSelectFile(rt.filePath)}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-2.5 space-y-1 cursor-pointer hover:border-[var(--accent)] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--text-primary)]">{rt.title}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleRouteAuth(rt.id);
                          }}
                          title="Toggle route auth guard"
                          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] cursor-pointer"
                        >
                          {rt.requiresAuth ? <Lock size={10} className="text-[var(--accent)]" /> : <Unlock size={10} />}
                          <span>{rt.requiresAuth ? 'Protected' : 'Public'}</span>
                        </button>
                      </div>
                      <div className="text-[10.5px] font-mono text-[var(--accent)]">{rt.path}</div>
                      <div className="text-[10px] font-mono text-[var(--text-muted)] truncate">{rt.filePath}</div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {leftTab === 'blocks' && (
              <>
                <PanelHeader title="App Blocks" subtitle="Click to insert into active .tsx file" tone="amber" />
                <div className="flex-1 overflow-y-auto p-2.5 space-y-2 sidebar-scroll">
                  {WEBAPP_COMPONENT_SNIPPETS.map((snip) => (
                    <div
                      key={snip.id}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3 space-y-1.5"
                    >
                      <div className="text-xs font-semibold text-[var(--text-primary)]">{snip.label}</div>
                      <p className="text-[11px] text-[var(--text-secondary)]">{snip.description}</p>
                      <StudioButton
                        size="xs"
                        variant="secondary"
                        onClick={() => insertSnippetIntoActiveFile(snip.code)}
                      >
                        <Plus size={11} />
                        <span>Insert into {activeFile?.path.split('/').pop()}</span>
                      </StudioButton>
                    </div>
                  ))}
                </div>
              </>
            )}

            {leftTab === 'components' && (
              <>
                <PanelHeader
                  title="Project Components"
                  count={detectedComponentFiles.length}
                  subtitle="React modules in this workspace"
                  tone="violet"
                />
                <div className="flex-1 overflow-y-auto p-2.5 space-y-2 sidebar-scroll">
                  {detectedComponentFiles.map((cf) => {
                    const compLabel = cf.path.split('/').pop()?.replace(/\.(tsx|jsx)$/, '') || cf.path;
                    return (
                      <div
                        key={cf.path}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-2.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {compLabel}
                          </span>
                          <span className="text-[10px] font-mono text-[var(--text-muted)]">
                            {cf.path.startsWith('src/pages/') ? 'Page' : 'Component'}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-[var(--text-muted)] truncate">
                          {cf.path}
                        </div>
                        <StudioButton
                          size="xs"
                          variant="secondary"
                          onClick={() => {
                            handleSelectFile(cf.path);
                            setViewMode((v) => (v === 'preview' ? 'split' : v));
                          }}
                        >
                          <Code2 size={11} />
                          <span>Open Source</span>
                        </StudioButton>
                      </div>
                    );
                  })}
                  <StudioButton
                    size="xs"
                    variant="soft"
                    className="w-full"
                    onClick={() => {
                      setLeftTab('ai');
                      setAiPrompt('Create a reusable src/components/SummaryMetricCard.tsx component and use it on the dashboard.');
                    }}
                  >
                    <Sparkles size={11} />
                    <span>Generate New Component with AI</span>
                  </StudioButton>
                </div>
              </>
            )}
          </div>
        </aside>
      )}

      {/* CENTER WORKSPACE: LIVE PREVIEW + EDITABLE CODE */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[var(--workspace-bg)]">
        {/* Sub-Toolbar */}
        <div className="flex h-11 shrink-0 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-3 gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-0.5">
            {(
              [
                { id: 'split', label: 'Split', Icon: Columns2 },
                { id: 'preview', label: 'Preview', Icon: Play },
                { id: 'code', label: 'Code', Icon: Code2 },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setViewMode(id)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  viewMode === id
                    ? 'bg-[var(--surface)] text-[var(--accent)] shadow-2xs border border-[var(--border)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                <Icon size={12} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {diagnostics.length === 0 && !runtimeError ? (
              <StatusBadge tone="lime" dot>
                {isCompiling ? 'Compiling...' : 'Compiled'}
              </StatusBadge>
            ) : (
              <StatusBadge tone="coral" dot>
                {diagnostics.length || 1} Issue{(diagnostics.length || 1) === 1 ? '' : 's'}
              </StatusBadge>
            )}

            <div className="hidden sm:flex items-center gap-0.5 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] p-0.5">
              {(
                [
                  { id: 'desktop', Icon: Monitor },
                  { id: 'tablet', Icon: Tablet },
                  { id: 'mobile', Icon: Smartphone },
                ] as const
              ).map(({ id, Icon }) => (
                <StudioIconButton
                  key={id}
                  size="xs"
                  active={viewport === id}
                  onClick={() => setViewport(id)}
                  title={`${id} preview`}
                >
                  <Icon size={13} />
                </StudioIconButton>
              ))}
            </div>

            <StudioButton size="xs" variant="secondary" onClick={() => void compileApp(appData.files)}>
              <Play size={11} />
              <span>Run</span>
            </StudioButton>
            {onSyncToVisualCanvas && (
              <StudioButton
                size="xs"
                variant="secondary"
                onClick={onSyncToVisualCanvas}
                title="Refresh Visual Editor pages & routes from app architecture"
              >
                <Sparkles size={11} />
                <span>Sync to Visual</span>
              </StudioButton>
            )}
          </div>
        </div>

        {/* Code + Preview Panes */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          {(viewMode === 'split' || viewMode === 'code') && activeFile && (
            <div
              className={`${
                viewMode === 'split' ? 'w-1/2 border-r border-[var(--border)]' : 'flex-1'
              } flex flex-col min-w-0 bg-[var(--surface)]`}
            >
              <div className="flex h-8 shrink-0 items-center justify-between border-b border-[var(--border)] bg-[var(--surface-raised)] px-3">
                <span className="text-[11px] font-mono font-semibold text-[var(--text-primary)]">
                  {activeFile.path}
                </span>
                <span className="text-[10px] font-mono text-[var(--text-muted)] uppercase">
                  {activeFile.language}
                </span>
              </div>
              <textarea
                value={activeFile.content}
                onChange={(e) => handleFileContentChange(e.target.value)}
                spellCheck={false}
                aria-label={`Code editor for ${activeFile.path}`}
                className="flex-1 w-full resize-none bg-[#FFFFFF] p-4 font-mono text-xs leading-relaxed text-[#202236] focus:outline-none"
              />
              {diagnostics.length > 0 && (
                <div className="max-h-32 overflow-y-auto border-t border-[var(--border)] bg-[var(--accent-coral-soft)] p-2.5 space-y-1">
                  {diagnostics.map((d, i) => (
                    <div key={i} className="text-[11px] font-mono text-[var(--danger)] flex items-start gap-1.5">
                      <AlertTriangle size={12} className="shrink-0 mt-0.5" />
                      <span>
                        {d.file}:{d.line}:{d.column} — {d.message}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {(viewMode === 'split' || viewMode === 'preview') && (
            <div className="flex-1 flex flex-col items-center justify-start overflow-auto p-3 sm:p-4 bg-[var(--workspace-bg)]">
              <div
                className="h-full min-h-[480px] rounded-xl border border-[var(--border)] bg-white shadow-md overflow-hidden transition-all"
                style={{ width: previewFrameWidth, maxWidth: '100%' }}
              >
                {compiledHtml ? (
                  <iframe
                    title="Rebuild Web App Live Preview"
                    srcDoc={compiledHtml}
                    className="h-full w-full border-0"
                  />
                ) : !isCompiling && (diagnostics.length > 0 || runtimeError) ? (
                  <div className="flex h-full flex-col items-center justify-center p-6 text-center space-y-3 bg-[var(--surface)]">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-coral-soft)] text-[var(--danger)]">
                      <AlertTriangle size={20} />
                    </div>
                    <div className="space-y-1 max-w-md">
                      <h3 className="text-sm font-bold text-[var(--text-primary)]">
                        Compilation Failed ({diagnostics.length || 1} issue
                        {(diagnostics.length || 1) === 1 ? '' : 's'})
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {diagnostics[0]
                          ? `${diagnostics[0].file}:${diagnostics[0].line}:${diagnostics[0].column} — ${diagnostics[0].message}`
                          : runtimeError}
                      </p>
                    </div>
                    <StudioButton
                      size="sm"
                      variant="danger"
                      disabled={isAiBusy}
                      onClick={() => {
                        if (onOpenAIDebug) {
                          onOpenAIDebug();
                          return;
                        }
                        setLeftTab('ai');
                        void runAIAssist(
                          'Analyze the compiler error, explain the affected file and cause, and fix it cleanly.',
                          'webapp_debug'
                        );
                      }}
                    >
                      <Wrench size={13} />
                      <span>Fix Bugs with AI Debug Assistant</span>
                    </StudioButton>
                  </div>
                ) : (
                  <div className="flex h-full items-center justify-center gap-2 text-xs text-[var(--text-muted)] p-6">
                    <Loader2 size={14} className="animate-spin text-[var(--accent)]" />
                    <span>Compiling React + TypeScript application...</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* RIGHT INSPECTOR PANEL */}
      {showRightSidebar && (
        <aside className="hidden xl:flex w-[288px] shrink-0 flex-col border-l border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <PanelHeader title="App Architecture" subtitle="Actual Project & Backend State" tone="cyan" />
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 sidebar-scroll">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-[var(--text-primary)] truncate">{projectName}</div>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                  {appData.routes.length} routes • {appData.files.length} files
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                {appData.description || appData.architectureSummary}
              </p>
            </div>

            {/* Real AI Provider Status */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                  <Sparkles size={13} className="text-[var(--accent)]" />
                  <span>AI Engine</span>
                </span>
                <StatusBadge tone={aiStatus?.configured ? 'lime' : 'amber'}>
                  {aiStatus ? (aiStatus.configured ? 'Connected' : 'No API Key') : 'Checking'}
                </StatusBadge>
              </div>
              {aiStatus && (
                <div className="text-[11px] text-[var(--text-secondary)] space-y-0.5">
                  <div>
                    Provider: <span className="font-mono">{aiStatus.provider}</span>
                  </div>
                  <div>
                    Model: <span className="font-mono">{aiStatus.model}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Real Backend Database, API & Auth Status */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                  <Database size={13} className="text-[var(--accent-cyan)]" />
                  <span>Database Tables</span>
                </span>
                <StatusBadge tone={backendState && backendState.tables.length > 0 ? 'lime' : 'amber'}>
                  {backendState ? `${backendState.tables.length} tables` : 'Not loaded'}
                </StatusBadge>
              </div>
              {backendState && backendState.tables.length > 0 ? (
                <div className="space-y-1">
                  {backendState.tables.map((t) => {
                    const rowCount = backendState.recordsByTable[t.id]?.length || 0;
                    return (
                      <div
                        key={t.id}
                        className="flex items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px]"
                      >
                        <span className="font-mono text-[var(--text-primary)] truncate">{t.name}</span>
                        <span className="text-[10px] font-mono text-[var(--text-muted)]">
                          {rowCount} rows
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-[11px] text-[var(--text-muted)]">
                  No backend tables provisioned for this workspace yet.
                </div>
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
                    <span>Authentication</span>
                  </span>
                  <span className="font-mono font-semibold text-[var(--text-primary)]">
                    {backendState?.authConfig
                      ? `${backendState.authConfig.allowPublicSignup ? 'Signup Open' : 'Invite Only'} (${backendState.users.length})`
                      : 'Not loaded'}
                  </span>
                </div>
              </div>

              <StudioButton size="xs" variant="cyan" className="w-full" onClick={onOpenBackendStudio}>
                <Database size={12} />
                <span>Open Backend Studio</span>
              </StudioButton>
              {appData.backendBlueprint &&
                appData.backendBlueprint.tables.length > 0 &&
                (!backendState || backendState.tables.length === 0) && (
                  <StudioButton
                    size="xs"
                    variant="secondary"
                    className="w-full"
                    onClick={onProvisionSuggestedBackend}
                  >
                    <Sparkles size={12} />
                    <span>Provision Blueprint Schema</span>
                  </StudioButton>
                )}
            </div>

            {/* Real Compiler Diagnostics */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3 space-y-1.5">
              <div className="text-xs font-bold text-[var(--text-primary)]">Compiler Diagnostics</div>
              {diagnostics.length === 0 && !runtimeError ? (
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--success)] font-medium">
                  <CheckCircle2 size={13} />
                  <span>All {appData.files.length} files compiled cleanly.</span>
                </div>
              ) : (
                <div className="text-[11px] text-[var(--danger)] space-y-1">
                  {runtimeError && <div>Runtime: {runtimeError}</div>}
                  {diagnostics.map((d, idx) => (
                    <div key={idx}>
                      {d.file}:{d.line}:{d.column} — {d.message}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
