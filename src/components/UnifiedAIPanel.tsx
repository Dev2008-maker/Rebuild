import { useEffect, useState } from 'react';
import {
  Sparkles,
  Wand2,
  MousePointerClick,
  Layers,
  Code2,
  Check,
  X,
  RotateCcw,
  Loader2,
  AlertCircle,
  CopyCheck,
  Wrench,
  Activity,
} from 'lucide-react';
import type {
  AIEditAlternative,
  AIEditResponse,
} from '../types/aiWebsite';
import type { ProjectDesignSystem } from '../types/designSystem';
import type { SelectedComponentInfo, VFPageInfo } from '../editor/useGrapesEditor';
import type { ProjectBackendState } from '../types/backend';
import type {
  WebAppBackendBlueprint,
  WebAppCompileDiagnostic,
  WebAppFile,
  WebAppRoute,
} from '../types/webApp';
import { BUILT_IN_THEME_PRESETS, presetToProjectDesignSystem } from '../data/themePresets';
import {
  checkAIStatus,
  executeUnifiedAI,
  testAIConnection,
} from '../utils/aiClient';
import { convertSectionsToHtml } from '../utils/specToGrapes';
import { buildStandalonePreviewHtml } from '../utils/exportWebsite';
import {
  FieldLabel,
  InspectorSection,
  PanelHeader,
  StatusBadge,
  StudioButton,
  StudioTabs,
  StudioTextarea,
} from './ui';

export type UnifiedAIScope = 'element' | 'site' | 'code';

interface UnifiedAIPanelProps {
  projectId: string;
  projectName: string;
  selectedInfo: SelectedComponentInfo | null;
  pages: VFPageInfo[];
  activePageId: string;
  designSystem: ProjectDesignSystem;
  getSelectedHtml: () => string;
  getCanvasSummary: () => { pageNames: string[]; currentHtmlSnippet: string; sectionCount: number };
  onReplaceSelectedHtml: (html: string) => boolean;
  onInsertHtml: (html: string) => void;
  onApplyDesignSystem: (next: ProjectDesignSystem, recordPrevious?: boolean) => void;
  onUndoLastCanvasEdit: () => void;
  // App code, routes & backend awareness
  appFiles: WebAppFile[];
  appRoutes: WebAppRoute[];
  activeFilePath?: string;
  backendState: ProjectBackendState | null;
  compileDiagnostics: WebAppCompileDiagnostic[];
  runtimeError: string | null;
  onApplyCodeUpdate: (
    updatedFiles: WebAppFile[],
    updatedRoutes?: WebAppRoute[]
  ) => void;
  onApplyBackendBlueprint?: (blueprint: WebAppBackendBlueprint) => Promise<void> | void;
  requestedScope?: UnifiedAIScope;
}

interface PendingUnifiedProposal {
  kind: 'visual' | 'code' | 'backend' | 'seo';
  summary: string;
  modelUsed?: string;
  visualCandidate?: AIEditAlternative;
  alternatives?: AIEditAlternative[];
  updatedFiles?: WebAppFile[];
  updatedRoutes?: WebAppRoute[];
  validationPassed?: boolean;
  remainingDiagnostics?: WebAppCompileDiagnostic[];
  diagnosticAnalysis?: {
    affectedFile: string;
    likelyCause: string;
    suggestedFix: string;
  };
  backendBlueprint?: WebAppBackendBlueprint;
  seoMeta?: {
    title: string;
    description: string;
    keywords: string[];
    ogTitle: string;
  };
}

interface UndoEntry {
  label: string;
  kind: 'element' | 'insert' | 'design_system' | 'code';
  previousDesignSystem?: ProjectDesignSystem;
  previousFiles?: WebAppFile[];
  previousRoutes?: WebAppRoute[];
}

function mergeDesignSystemPatch(
  base: ProjectDesignSystem,
  patch: NonNullable<AIEditAlternative['designSystemPatch']>
): ProjectDesignSystem {
  const matchedPreset = patch.presetId
    ? BUILT_IN_THEME_PRESETS.find((p) => p.id === patch.presetId)
    : undefined;
  const startingBase = matchedPreset ? presetToProjectDesignSystem(matchedPreset) : base;

  return {
    ...startingBase,
    presetId: patch.presetId || `ai-edit-${Date.now()}`,
    presetName:
      patch.presetName || (matchedPreset ? matchedPreset.name : `${startingBase.presetName} (AI)`),
    colors: { ...startingBase.colors, ...(patch.colors || {}) },
    typography: { ...startingBase.typography, ...(patch.typography || {}) },
    spacing: { ...startingBase.spacing, ...(patch.spacing || {}) },
    shape: { ...startingBase.shape, ...(patch.shape || {}) },
  };
}

export default function UnifiedAIPanel({
  projectId,
  projectName,
  selectedInfo,
  pages,
  activePageId,
  designSystem,
  getSelectedHtml,
  getCanvasSummary,
  onReplaceSelectedHtml,
  onInsertHtml,
  onApplyDesignSystem,
  onUndoLastCanvasEdit,
  appFiles,
  appRoutes,
  activeFilePath,
  backendState,
  compileDiagnostics,
  runtimeError,
  onApplyCodeUpdate,
  onApplyBackendBlueprint,
  requestedScope,
}: UnifiedAIPanelProps) {
  const [scope, setScope] = useState<UnifiedAIScope>(
    requestedScope || (selectedInfo ? 'element' : 'site')
  );
  const [prevRequestedScope, setPrevRequestedScope] = useState(requestedScope);
  if (requestedScope && requestedScope !== prevRequestedScope) {
    setPrevRequestedScope(requestedScope);
    setScope(requestedScope);
  }
  const [instruction, setInstruction] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [proposal, setProposal] = useState<PendingUnifiedProposal | null>(null);
  const [activeAltIndex, setActiveAltIndex] = useState(0);
  const [historyStack, setHistoryStack] = useState<UndoEntry[]>([]);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const [aiHealth, setAiHealth] = useState<{
    checked: boolean;
    ok: boolean;
    label: string;
  }>({ checked: false, ok: false, label: 'Checking AI...' });
  const [isTestingConn, setIsTestingConn] = useState(false);

  useEffect(() => {
    let active = true;
    checkAIStatus<{ configured?: boolean; provider?: string; model?: string }>()
      .then((data) => {
        if (!active) return;
        setAiHealth({
          checked: true,
          ok: Boolean(data?.configured),
          label: data?.configured
            ? `${data.provider || 'gemini'} (${data.model || 'gemini-3.5-flash-lite'})`
            : 'API Key Missing',
        });
      })
      .catch((err) => {
        if (active) {
          setAiHealth({
            checked: true,
            ok: false,
            label: err instanceof Error ? 'API Offline' : 'AI Offline',
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const runLiveConnectionTest = async () => {
    setIsTestingConn(true);
    setErrorMsg(null);
    try {
      const data = await testAIConnection<{
        success?: boolean;
        modelUsed?: string;
        modelConfigured?: string;
        latencyMs?: number;
        message?: string;
      }>();
      setAiHealth({
        checked: true,
        ok: Boolean(data?.success),
        label: data?.success
          ? `${data.modelUsed || data.modelConfigured} (${data.latencyMs}ms)`
          : 'Connection Failed',
      });
      if (data?.success) {
        setStatusBanner(data.message || 'AI provider connection verified.');
      } else {
        setErrorMsg(data?.message || 'AI provider diagnostic failed.');
      }
    } catch (err) {
      setAiHealth({ checked: true, ok: false, label: 'Connection Error' });
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Rebuild AI.');
    } finally {
      setIsTestingConn(false);
    }
  };

  const activePage = pages.find((p) => p.id === activePageId) || pages[0];
  const hasErrors = compileDiagnostics.length > 0 || Boolean(runtimeError);

  const executeAIAction = async (
    rawPrompt: string,
    options?: { generateAlternatives?: boolean; forceAction?: string }
  ) => {
    const cleanPrompt = rawPrompt.trim();
    if (!cleanPrompt || isLoading) {
      if (!cleanPrompt) setErrorMsg('Enter an instruction for Rebuild AI or pick a quick action.');
      return;
    }

    if (scope === 'element' && !selectedInfo && !options?.forceAction) {
      setErrorMsg('Select a component on the visual canvas first, or switch scope to Page / Site.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    setProposal(null);
    setStatusBanner(null);
    setActiveAltIndex(0);

    try {
      const summary = getCanvasSummary();
      const diagSummary = [
        ...compileDiagnostics.map((d) => `${d.file}:${d.line}:${d.column} - ${d.message}`),
        ...(runtimeError ? [`Runtime Error: ${runtimeError}`] : []),
      ].join('\n');
      const schemaSummary = backendState
        ? backendState.tables.map((t) => `${t.name}(${t.columns.map((c) => c.name).join(',')})`).join('; ')
        : '';

      const action =
        options?.forceAction ||
        (scope === 'element'
          ? 'edit_element'
          : scope === 'code'
            ? hasErrors && /fix|debug|error/i.test(cleanPrompt)
              ? 'debug_code'
              : 'edit_app_feature'
            : 'redesign_website');

      const useVisualEditRequest =
        action === 'edit_element' ||
        action === 'redesign_website' ||
        action === 'generate_section' ||
        action === 'generate_page' ||
        (action === 'generate_form' && scope !== 'code');

      const bodyPayload = {
        action,
        instruction: cleanPrompt,
        projectId,
        projectName,
        ...(useVisualEditRequest
          ? {
              editRequest: {
                instruction: cleanPrompt,
                mode: scope === 'element' ? 'element' : 'website',
                selectedHtml: scope === 'element' ? getSelectedHtml() : undefined,
                selectedTag: scope === 'element' ? selectedInfo?.tagName : undefined,
                selectedName: scope === 'element' ? selectedInfo?.name : undefined,
                pageNames: summary.pageNames,
                currentHtmlSnippet: summary.currentHtmlSnippet,
                activeDesignSystem: designSystem,
                generateAlternatives: Boolean(options?.generateAlternatives),
              },
            }
          : {
              assistRequest: {
                instruction: cleanPrompt,
                projectId,
                projectName,
                files: appFiles,
                activeFilePath: activeFilePath || appFiles[0]?.path,
                activeRoutePath: activePage ? `/${activePage.slug.replace(/\.html$/, '')}` : '/',
                routesSummary: appRoutes
                  .map((r) => `${r.path} -> ${r.filePath} (${r.componentName})`)
                  .join('\n'),
                diagnosticsText: diagSummary || undefined,
                existingSchemaSummary: schemaSummary || undefined,
              },
            }),
      };

      const data = await executeUnifiedAI<
        AIEditResponse & {
          success?: boolean;
          action?: string;
          modelUsed?: string;
          updatedFiles?: WebAppFile[];
          updatedRoutes?: WebAppRoute[];
          validationPassed?: boolean;
          remainingDiagnostics?: WebAppCompileDiagnostic[];
          diagnosticAnalysis?: { affectedFile: string; likelyCause: string; suggestedFix: string };
          backendBlueprint?: WebAppBackendBlueprint;
          generatedHtml?: string;
          seoMeta?: { title: string; description: string; keywords: string[]; ogTitle: string };
          message?: string;
          error?: string;
        }
      >(bodyPayload);

      if (action === 'seo_assist' && data.seoMeta) {
        setProposal({
          kind: 'seo',
          summary: data.summary || 'SEO metadata ready.',
          modelUsed: data.modelUsed,
          seoMeta: data.seoMeta,
        });
        return;
      }

      if ((action === 'generate_backend_schema' || action === 'generate_api') && data.backendBlueprint) {
        setProposal({
          kind: 'backend',
          summary: data.summary || 'Backend schema & endpoints ready.',
          modelUsed: data.modelUsed,
          backendBlueprint: data.backendBlueprint,
        });
        return;
      }

      if (data.updatedFiles && data.updatedFiles.length > 0) {
        setProposal({
          kind: 'code',
          summary: data.summary || 'Proposed application edits ready.',
          modelUsed: data.modelUsed,
          updatedFiles: data.updatedFiles,
          updatedRoutes: data.updatedRoutes,
          validationPassed: data.validationPassed,
          remainingDiagnostics: data.remainingDiagnostics,
          diagnosticAnalysis: data.diagnosticAnalysis,
        });
        return;
      }

      const alts = data.alternatives && data.alternatives.length > 0 ? data.alternatives : undefined;
      const primaryAlt: AIEditAlternative = alts
        ? alts[0]
        : {
            id: 'unified-visual-edit',
            label: 'Proposed Visual Edit',
            description: data.summary || 'Visual canvas update ready for preview.',
            updatedHtml: data.updatedHtml || data.generatedHtml,
            insertedSections: data.insertedSections,
            designSystemPatch: data.designSystemPatch,
          };

      if (
        !primaryAlt.updatedHtml &&
        !(primaryAlt.insertedSections && primaryAlt.insertedSections.length > 0) &&
        !primaryAlt.designSystemPatch
      ) {
        throw new Error(
          data.summary || 'AI returned no applicable visual or code modifications.'
        );
      }

      setProposal({
        kind: 'visual',
        summary: data.summary || 'Visual modification ready to review.',
        modelUsed: data.modelUsed,
        visualCandidate: primaryAlt,
        alternatives: alts,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Rebuild AI.');
    } finally {
      setIsLoading(false);
    }
  };

  const activeVisualCandidate: AIEditAlternative | null =
    proposal?.kind === 'visual'
      ? proposal.alternatives?.[activeAltIndex] || proposal.visualCandidate || null
      : null;

  const buildVisualPreviewDoc = (candidate: AIEditAlternative): string => {
    const patchedDs = candidate.designSystemPatch
      ? mergeDesignSystemPatch(designSystem, candidate.designSystemPatch)
      : designSystem;
    let body = candidate.updatedHtml || '';
    if (!body && candidate.insertedSections?.length) {
      body = convertSectionsToHtml(candidate.insertedSections, patchedDs, projectName);
    }
    if (!body) {
      body = `<section style="padding:20px;background:${patchedDs.colors.background};color:${patchedDs.colors.text};font-family:${patchedDs.typography.bodyFont};text-align:center;"><div style="padding:18px;border-radius:${patchedDs.shape.cardRadius};background:${patchedDs.colors.surface};border:1px solid ${patchedDs.colors.border};"><strong>${patchedDs.presetName}</strong><p style="font-size:12px;color:${patchedDs.colors.textMuted};">Design tokens preview</p></div></section>`;
    }
    return buildStandalonePreviewHtml(
      `${projectName} Preview`,
      body,
      'html,body{padding:0;margin:0;} section,header,footer{padding-top:16px !important;padding-bottom:16px !important;}',
      '',
      patchedDs
    );
  };

  const handleApplyProposal = async () => {
    if (!proposal) return;

    if (proposal.kind === 'code' && proposal.updatedFiles) {
      setHistoryStack((prev) => [
        {
          label: 'Code & App Edit',
          kind: 'code',
          previousFiles: appFiles,
          previousRoutes: appRoutes,
        },
        ...prev.slice(0, 8),
      ]);
      onApplyCodeUpdate(proposal.updatedFiles, proposal.updatedRoutes);
      setStatusBanner(
        proposal.validationPassed
          ? 'Applied verified code update & triggered recompile.'
          : 'Applied code update. Check Compiler Diagnostics to confirm.'
      );
      setProposal(null);
      setInstruction('');
      return;
    }

    if (proposal.kind === 'backend' && proposal.backendBlueprint && onApplyBackendBlueprint) {
      await onApplyBackendBlueprint(proposal.backendBlueprint);
      setStatusBanner('Provisioned AI schema & endpoints to Backend Studio.');
      setProposal(null);
      return;
    }

    if (proposal.kind === 'visual' && activeVisualCandidate) {
      let applied = false;
      if (activeVisualCandidate.designSystemPatch) {
        const nextDs = mergeDesignSystemPatch(designSystem, activeVisualCandidate.designSystemPatch);
        setHistoryStack((prev) => [
          { label: activeVisualCandidate.label, kind: 'design_system', previousDesignSystem: designSystem },
          ...prev.slice(0, 8),
        ]);
        onApplyDesignSystem(nextDs, true);
        applied = true;
      }
      if (activeVisualCandidate.updatedHtml && scope === 'element') {
        if (onReplaceSelectedHtml(activeVisualCandidate.updatedHtml)) {
          setHistoryStack((prev) => [{ label: activeVisualCandidate.label, kind: 'element' }, ...prev.slice(0, 8)]);
          applied = true;
        }
      } else if (activeVisualCandidate.updatedHtml) {
        onInsertHtml(activeVisualCandidate.updatedHtml);
        setHistoryStack((prev) => [{ label: activeVisualCandidate.label, kind: 'insert' }, ...prev.slice(0, 8)]);
        applied = true;
      }
      if (activeVisualCandidate.insertedSections?.length) {
        const html = convertSectionsToHtml(activeVisualCandidate.insertedSections, designSystem, projectName);
        onInsertHtml(html);
        setHistoryStack((prev) => [{ label: activeVisualCandidate.label, kind: 'insert' }, ...prev.slice(0, 8)]);
        applied = true;
      }

      if (applied) {
        setStatusBanner(`Applied "${activeVisualCandidate.label}" to visual canvas.`);
        setProposal(null);
        setInstruction('');
      }
    }
  };

  const handleUndo = () => {
    const latest = historyStack[0];
    if (!latest) return;
    if (latest.kind === 'code' && latest.previousFiles) {
      onApplyCodeUpdate(latest.previousFiles, latest.previousRoutes);
    } else if (latest.kind === 'design_system' && latest.previousDesignSystem) {
      onApplyDesignSystem(latest.previousDesignSystem, false);
    } else {
      onUndoLastCanvasEdit();
    }
    setHistoryStack((prev) => prev.slice(1));
    setStatusBanner(`Reverted "${latest.label}".`);
  };

  const quickActions =
    scope === 'element'
      ? [
          { label: 'Make section cleaner & modern', prompt: 'Make this section cleaner and more modern' },
          { label: 'Rewrite copy cleanly', prompt: 'Rewrite the text copy in this component to be clear and engaging' },
          { label: 'Improve mobile alignment & contrast', prompt: 'Improve responsive spacing, padding, and button contrast' },
        ]
      : scope === 'code'
        ? [
            { label: 'Add CSV export & summary metrics', prompt: 'Add CSV export button and summary metrics cards to active page', action: 'edit_app_feature' },
            { label: 'Add search & table filtering', prompt: 'Add live search and status filtering controls to the data table', action: 'edit_app_feature' },
            { label: 'Connect form to database API', prompt: 'Connect the record form submission directly to callAppApi POST endpoint', action: 'edit_app_feature' },
            { label: 'Generate database schema', prompt: `Design database tables and REST endpoints for ${projectName}`, action: 'generate_backend_schema' },
          ]
        : [
            { label: 'Add 3-tier pricing section', prompt: 'Add a 3-tier transparent pricing section matching project tokens', action: 'generate_section' },
            { label: 'Add contact / inquiry form', prompt: 'Add a responsive contact inquiry form section', action: 'generate_form' },
            { label: 'Switch to clean indigo palette', prompt: 'Update palette and typography to refined indigo and crisp neutral contrast', action: 'redesign_website' },
            { label: 'Generate SEO metadata', prompt: `Generate SEO title, description, keywords and OpenGraph title for ${projectName}`, action: 'seo_assist' },
          ];

  return (
    <div className="flex flex-1 flex-col bg-[var(--surface)] overflow-hidden">
      <PanelHeader
        title="Rebuild AI"
        subtitle={aiHealth.label}
        tone="violet"
        action={
          <div className="flex items-center gap-1">
            {historyStack.length > 0 && (
              <StudioButton
                size="xs"
                variant="secondary"
                onClick={handleUndo}
                title="Undo last applied AI edit"
              >
                <RotateCcw size={11} />
                <span>Undo</span>
              </StudioButton>
            )}
            <StudioButton
              size="xs"
              variant="ghost"
              onClick={() => void runLiveConnectionTest()}
              disabled={isTestingConn}
              title="Run live 6-step AI provider connection test"
            >
              {isTestingConn ? <Loader2 size={11} className="animate-spin" /> : <Activity size={11} />}
            </StudioButton>
          </div>
        }
      />

      {statusBanner && (
        <div className="border-b border-[var(--border)] bg-[var(--accent-lime-soft)] px-3 py-1.5 text-[11px] font-semibold text-[var(--accent-lime)] flex items-center gap-1.5">
          <CopyCheck size={12} className="shrink-0" />
          <span className="truncate">{statusBanner}</span>
        </div>
      )}

      {/* Target Scope Selector */}
      <div className="border-b border-[var(--border)] p-2.5 space-y-2 bg-[var(--surface)]">
        <StudioTabs<UnifiedAIScope>
          size="xs"
          value={scope}
          onChange={(s) => {
            setScope(s);
            setErrorMsg(null);
          }}
          items={[
            { id: 'element', label: 'Selected', icon: <MousePointerClick size={11} />, badgeDot: Boolean(selectedInfo) },
            { id: 'site', label: 'Page / Site', icon: <Layers size={11} /> },
            { id: 'code', label: 'App / Code', icon: <Code2 size={11} />, badgeDot: hasErrors },
          ]}
        />

        {scope === 'element' && (
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1.5 text-[11px] flex items-center justify-between gap-2">
            {selectedInfo ? (
              <>
                <span className="font-semibold text-[var(--text-primary)] truncate">
                  &lt;{selectedInfo.tagName}&gt; {selectedInfo.name}
                </span>
                <StatusBadge tone="violet">Selected</StatusBadge>
              </>
            ) : (
              <span className="text-[var(--text-muted)]">Click any canvas element to target it.</span>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 sidebar-scroll">
        <div className="space-y-2">
          <FieldLabel>
            {scope === 'element'
              ? 'Selected Component Prompt'
              : scope === 'code'
                ? 'App Feature, Route, Schema or Debug Prompt'
                : 'Page, Section, Form or Redesign Prompt'}
          </FieldLabel>
          <StudioTextarea
            rows={3}
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder={
              scope === 'element'
                ? 'e.g. Tighten typography and add a crisp primary CTA...'
                : scope === 'code'
                  ? 'e.g. Add search & filter controls or create an analytics page...'
                  : 'e.g. Add a pricing section or apply a clean corporate palette...'
            }
          />
          <div className="flex items-center gap-1.5">
            <StudioButton
              size="sm"
              variant="primary"
              className="flex-1"
              disabled={isLoading}
              onClick={() => void executeAIAction(instruction)}
            >
              {isLoading ? <Loader2 size={13} className="animate-spin" /> : <Wand2 size={13} />}
              <span>{isLoading ? 'Working...' : 'Propose Change'}</span>
            </StudioButton>
            {scope !== 'code' && (
              <StudioButton
                size="sm"
                variant="cyan"
                disabled={isLoading}
                onClick={() => void executeAIAction(instruction, { generateAlternatives: true })}
                title="Generate 3 visual alternatives"
              >
                <Sparkles size={13} />
                <span>3 Options</span>
              </StudioButton>
            )}
          </div>
        </div>

        {/* Compiler Diagnostics / Debug Box */}
        {hasErrors && (
          <div className="rounded-xl border border-[var(--danger)]/35 bg-[var(--accent-coral-soft)] p-3 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-[var(--danger)]">
              <span className="inline-flex items-center gap-1.5">
                <Wrench size={13} />
                <span>App Diagnostics</span>
              </span>
              <span className="font-mono text-[10px]">
                {compileDiagnostics.length || 1} issue{(compileDiagnostics.length || 1) === 1 ? '' : 's'}
              </span>
            </div>
            <div className="max-h-20 overflow-y-auto space-y-1 text-[10.5px] font-mono text-[var(--danger)]">
              {runtimeError && <div>Runtime: {runtimeError}</div>}
              {compileDiagnostics.map((d, i) => (
                <div key={i} className="truncate" title={d.message}>
                  {d.file}:{d.line} — {d.message}
                </div>
              ))}
            </div>
            <StudioButton
              size="xs"
              variant="danger"
              className="w-full"
              disabled={isLoading}
              onClick={() => {
                setScope('code');
                void executeAIAction(
                  'Analyze these diagnostics cleanly, identify affected file & cause, and generate a validated patch.',
                  { forceAction: 'debug_code' }
                );
              }}
            >
              <Sparkles size={12} />
              <span>Fix Bugs with AI Debug Assistant</span>
            </StudioButton>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-[var(--danger)]/40 bg-[var(--accent-coral-soft)] p-2.5 text-[11px] text-[var(--danger)] flex items-start gap-2">
            <AlertCircle size={14} className="shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Review Proposal Card */}
        {proposal && (
          <InspectorSection
            title="Review Proposed Changes"
            tone="cyan"
            highlighted
            badge={
              <StatusBadge tone={proposal.validationPassed === false ? 'amber' : 'cyan'}>
                {proposal.validationPassed === true
                  ? 'Verified OK'
                  : proposal.validationPassed === false
                    ? 'Check Diagnostics'
                    : 'Ready'}
              </StatusBadge>
            }
          >
            {proposal.alternatives && proposal.alternatives.length > 1 && (
              <div className="flex flex-wrap gap-1">
                {proposal.alternatives.map((alt, idx) => (
                  <StudioButton
                    key={alt.id}
                    size="xs"
                    variant={activeAltIndex === idx ? 'primary' : 'secondary'}
                    onClick={() => setActiveAltIndex(idx)}
                  >
                    Option {idx + 1}
                  </StudioButton>
                ))}
              </div>
            )}

            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              {proposal.summary}
            </p>

            {proposal.diagnosticAnalysis && (
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2 space-y-1 text-[10.5px]">
                <div>
                  <strong className="text-[var(--text-primary)]">Affected:</strong>{' '}
                  <span className="font-mono text-[var(--accent)]">
                    {proposal.diagnosticAnalysis.affectedFile}
                  </span>
                </div>
                <div>
                  <strong className="text-[var(--text-primary)]">Cause:</strong>{' '}
                  <span className="text-[var(--text-secondary)]">
                    {proposal.diagnosticAnalysis.likelyCause}
                  </span>
                </div>
                <div>
                  <strong className="text-[var(--text-primary)]">Fix:</strong>{' '}
                  <span className="text-[var(--text-secondary)]">
                    {proposal.diagnosticAnalysis.suggestedFix}
                  </span>
                </div>
              </div>
            )}

            {proposal.updatedFiles && (
              <div className="space-y-1">
                {proposal.updatedFiles.map((f) => (
                  <div
                    key={f.path}
                    className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[10px] font-mono text-[var(--text-primary)] truncate"
                  >
                    {f.path}
                  </div>
                ))}
              </div>
            )}

            {proposal.kind === 'visual' && activeVisualCandidate && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] overflow-hidden">
                <iframe
                  title="AI Visual Proposal Preview"
                  sandbox=""
                  srcDoc={buildVisualPreviewDoc(activeVisualCandidate)}
                  className="w-full h-40 border-0 pointer-events-none"
                />
              </div>
            )}

            {proposal.kind === 'seo' && proposal.seoMeta && (
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-[11px] space-y-1">
                <div><strong>Title:</strong> {proposal.seoMeta.title}</div>
                <div><strong>Description:</strong> {proposal.seoMeta.description}</div>
                <div><strong>Keywords:</strong> {(proposal.seoMeta.keywords || []).join(', ')}</div>
              </div>
            )}

            {proposal.kind !== 'seo' ? (
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <StudioButton size="sm" variant="primary" onClick={() => void handleApplyProposal()}>
                  <Check size={13} />
                  <span>Apply</span>
                </StudioButton>
                <StudioButton size="sm" variant="secondary" onClick={() => setProposal(null)}>
                  <X size={13} />
                  <span>Reject</span>
                </StudioButton>
              </div>
            ) : (
              <StudioButton size="xs" variant="secondary" className="w-full" onClick={() => setProposal(null)}>
                Dismiss
              </StudioButton>
            )}
          </InspectorSection>
        )}

        {/* Quick AI Actions */}
        <InspectorSection title="Quick AI Actions" tone="violet" defaultOpen={!proposal}>
          <div className="space-y-1.5">
            {quickActions.map((qa) => (
              <button
                key={qa.label}
                type="button"
                disabled={isLoading}
                onClick={() => {
                  setInstruction(qa.prompt);
                  void executeAIAction(qa.prompt, {
                    forceAction: 'action' in qa ? qa.action : undefined,
                  });
                }}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-2 text-left text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {qa.label}
              </button>
            ))}
          </div>
        </InspectorSection>
      </div>
    </div>
  );
}
