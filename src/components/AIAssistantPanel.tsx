import { useState } from 'react';
import {
  Wand2,
  Layers,
  MousePointerClick,
  Sparkles,
  Check,
  X,
  RotateCcw,
  Loader2,
  AlertCircle,
  CopyCheck,
} from 'lucide-react';
import type {
  AIEditAlternative,
  AIEditMode,
  AIEditRequest,
  AIEditResponse,
} from '../types/aiWebsite';
import type { ProjectDesignSystem } from '../types/designSystem';
import type { SelectedComponentInfo } from '../editor/useGrapesEditor';
import { BUILT_IN_THEME_PRESETS, presetToProjectDesignSystem } from '../data/themePresets';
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

interface AIAssistantPanelProps {
  projectName: string;
  selectedInfo: SelectedComponentInfo | null;
  designSystem: ProjectDesignSystem;
  getSelectedHtml: () => string;
  getCanvasSummary: () => { pageNames: string[]; currentHtmlSnippet: string; sectionCount: number };
  onReplaceSelectedHtml: (html: string) => boolean;
  onInsertHtml: (html: string) => void;
  onApplyDesignSystem: (next: ProjectDesignSystem, recordPrevious?: boolean) => void;
  onUndoLastCanvasEdit: () => void;
}

interface AIHistorySnapshot {
  label: string;
  kind: 'element' | 'insert' | 'design_system';
  previousDesignSystem?: ProjectDesignSystem;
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
    presetName: patch.presetName || (matchedPreset ? matchedPreset.name : `${startingBase.presetName} (AI)`),
    colors: { ...startingBase.colors, ...(patch.colors || {}) },
    typography: { ...startingBase.typography, ...(patch.typography || {}) },
    spacing: { ...startingBase.spacing, ...(patch.spacing || {}) },
    shape: { ...startingBase.shape, ...(patch.shape || {}) },
  };
}

const ELEMENT_CHIPS = [
  'Make this section cleaner and more modern',
  'Rewrite copy to be punchier and higher converting',
  'Improve spacing, button contrast and alignment',
  'Convert headline & CTA into bold editorial layout',
];

const WEBSITE_CHIPS = [
  'Switch theme to sleek dark luxury with gold & indigo',
  'Add a 3-tier transparent pricing section',
  'Improve mobile spacing & soft rounded aesthetics',
  'Apply high-contrast cyan developer aesthetic',
];

export default function AIAssistantPanel({
  projectName,
  selectedInfo,
  designSystem,
  getSelectedHtml,
  getCanvasSummary,
  onReplaceSelectedHtml,
  onInsertHtml,
  onApplyDesignSystem,
  onUndoLastCanvasEdit,
}: AIAssistantPanelProps) {
  const [mode, setMode] = useState<AIEditMode>(selectedInfo ? 'element' : 'website');
  const [instruction, setInstruction] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [proposal, setProposal] = useState<AIEditResponse | null>(null);
  const [activeAltIndex, setActiveAltIndex] = useState(0);
  const [historyStack, setHistoryStack] = useState<AIHistorySnapshot[]>([]);
  const [appliedBanner, setAppliedBanner] = useState<string | null>(null);
  const [seoSuggestion, setSeoSuggestion] = useState<{
    title: string;
    description: string;
    keywords: string[];
    ogTitle: string;
  } | null>(null);

  const runContentOrSeoAssist = async (capability: 'website_content' | 'website_seo') => {
    const cleanPrompt =
      instruction.trim() ||
      (capability === 'website_seo'
        ? `Generate SEO title, meta description, keywords & OpenGraph tags for ${projectName}`
        : `Write an engaging blog / feature highlight section for ${projectName}`);

    setIsLoading(true);
    setErrorMsg(null);
    setSeoSuggestion(null);
    try {
      const res = await fetch('/api/ai-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          capability,
          instruction: cleanPrompt,
          projectName,
        }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        summary?: string;
        generatedHtml?: string;
        seoMeta?: { title: string; description: string; keywords: string[]; ogTitle: string };
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.success) {
        throw new Error(data.message || data.error || 'AI assist failed.');
      }
      if (capability === 'website_seo' && data.seoMeta) {
        setSeoSuggestion(data.seoMeta);
      } else if (data.generatedHtml) {
        setProposal({
          success: true,
          summary: data.summary || 'AI Content / Blog Section ready for preview.',
          editType: 'element_replace',
          updatedHtml: data.generatedHtml,
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Rebuild AI.');
    } finally {
      setIsLoading(false);
    }
  };

  const currentCandidate: AIEditAlternative | null = proposal
    ? proposal.alternatives && proposal.alternatives.length > 0
      ? proposal.alternatives[activeAltIndex] || proposal.alternatives[0]
      : {
          id: 'primary-edit',
          label: 'Proposed Update',
          description: proposal.summary || 'AI generated update ready for preview.',
          updatedHtml: proposal.updatedHtml,
          insertedSections: proposal.insertedSections,
          designSystemPatch: proposal.designSystemPatch,
        }
    : null;

  const runEditRequest = async (generateAlternatives: boolean, overrideInstruction?: string) => {
    const cleanPrompt = (overrideInstruction ?? instruction).trim();
    if (!cleanPrompt) {
      setErrorMsg('Enter an editing instruction or choose a quick suggestion below.');
      return;
    }

    if (mode === 'element' && !selectedInfo) {
      setErrorMsg('Select any element or section on the canvas first, or switch to Whole Site.');
      return;
    }

    setIsLoading(true);
    setErrorMsg(null);
    setProposal(null);
    setActiveAltIndex(0);

    try {
      const summary = getCanvasSummary();
      const payload: AIEditRequest = {
        instruction: cleanPrompt,
        mode,
        selectedHtml: mode === 'element' ? getSelectedHtml() : undefined,
        selectedTag: mode === 'element' ? selectedInfo?.tagName : undefined,
        selectedName: mode === 'element' ? selectedInfo?.name : undefined,
        pageNames: summary.pageNames,
        currentHtmlSnippet: summary.currentHtmlSnippet,
        activeDesignSystem: designSystem,
        generateAlternatives,
      };

      const res = await fetch('/api/edit-website', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as AIEditResponse;
      if (!res.ok || !data.success) {
        throw new Error(data.error || data.message || 'AI edit request failed');
      }

      setProposal(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate AI edit proposal.');
    } finally {
      setIsLoading(false);
    }
  };

  const buildPreviewDoc = (candidate: AIEditAlternative): string => {
    const patchedDs = candidate.designSystemPatch
      ? mergeDesignSystemPatch(designSystem, candidate.designSystemPatch)
      : designSystem;

    let previewBody = '';
    if (candidate.updatedHtml) {
      previewBody = candidate.updatedHtml;
    } else if (candidate.insertedSections && candidate.insertedSections.length > 0) {
      previewBody = convertSectionsToHtml(candidate.insertedSections, patchedDs, projectName);
    } else {
      previewBody = `
        <section style="padding: 20px 14px; background: ${patchedDs.colors.background}; color: ${patchedDs.colors.text}; text-align: center; min-height: 170px; display:flex; align-items:center; justify-content:center;">
          <div style="width:100%; max-width: 440px; margin: 0 auto; background: ${patchedDs.colors.surface}; border: 1px solid ${patchedDs.colors.border}; border-radius: ${patchedDs.shape.cardRadius}; padding: 18px; box-shadow: ${patchedDs.shape.shadowSm};">
            <span style="display:inline-block;padding:3px 10px;border-radius:${patchedDs.shape.buttonRadius};background:${patchedDs.colors.primary};color:#fff;font-size:11px;font-weight:700;">Token Preview</span>
            <h2 style="font-family:${patchedDs.typography.headingFont};font-size:17px;color:${patchedDs.colors.text};margin:10px 0 6px;">${patchedDs.presetName}</h2>
            <p style="font-family:${patchedDs.typography.bodyFont};font-size:12px;color:${patchedDs.colors.textMuted};margin:0 0 12px;">Global palette, fonts &amp; surface tokens ready across pages.</p>
            <span style="display:inline-block;background:${patchedDs.colors.accent};color:#fff;border-radius:${patchedDs.shape.buttonRadius};padding:6px 14px;font-size:11px;font-weight:700;">Accent CTA</span>
          </div>
        </section>`;
    }

    return buildStandalonePreviewHtml(`${projectName} Preview`, previewBody, '', '', patchedDs);
  };

  const handleApplyProposal = () => {
    if (!currentCandidate) return;
    let appliedAnything = false;

    if (currentCandidate.designSystemPatch) {
      const nextDs = mergeDesignSystemPatch(designSystem, currentCandidate.designSystemPatch);
      setHistoryStack((prev) => [
        {
          label: currentCandidate.label,
          kind: 'design_system',
          previousDesignSystem: designSystem,
        },
        ...prev,
      ]);
      onApplyDesignSystem(nextDs, true);
      appliedAnything = true;
    }

    if (currentCandidate.updatedHtml && mode === 'element') {
      const ok = onReplaceSelectedHtml(currentCandidate.updatedHtml);
      if (ok) {
        setHistoryStack((prev) => [
          { label: currentCandidate.label, kind: 'element' },
          ...prev,
        ]);
        appliedAnything = true;
      }
    }

    if (currentCandidate.insertedSections && currentCandidate.insertedSections.length > 0) {
      const html = convertSectionsToHtml(currentCandidate.insertedSections, designSystem, projectName);
      onInsertHtml(html);
      setHistoryStack((prev) => [
        { label: currentCandidate.label, kind: 'insert' },
        ...prev,
      ]);
      appliedAnything = true;
    }

    if (appliedAnything) {
      setAppliedBanner(`Applied "${currentCandidate.label}". You can undo below anytime.`);
      setProposal(null);
      window.setTimeout(() => setAppliedBanner(null), 3500);
    }
  };

  const handleUndoLast = () => {
    const latest = historyStack[0];
    if (!latest) return;
    if (latest.kind === 'design_system' && latest.previousDesignSystem) {
      onApplyDesignSystem(latest.previousDesignSystem, false);
    } else {
      onUndoLastCanvasEdit();
    }
    setHistoryStack((prev) => prev.slice(1));
    setAppliedBanner(`Reverted "${latest.label}".`);
    window.setTimeout(() => setAppliedBanner(null), 2600);
  };

  const chips = mode === 'element' ? ELEMENT_CHIPS : WEBSITE_CHIPS;

  return (
    <div className="flex flex-1 flex-col bg-[var(--surface)] overflow-hidden">
      <PanelHeader
        title="AI Assistant"
        subtitle="Preview before applying"
        tone="violet"
        action={
          historyStack.length > 0 && (
            <StudioButton
              size="xs"
              variant="secondary"
              onClick={handleUndoLast}
              title="Undo last applied AI change"
            >
              <RotateCcw size={11} />
              Undo
            </StudioButton>
          )
        }
      />

      {appliedBanner && (
        <div className="border-b border-[var(--border)] bg-[var(--accent-lime-soft)] px-3 py-1.5 text-[11px] font-semibold text-[var(--accent-lime)] flex items-center gap-1.5">
          <CopyCheck size={12} />
          <span className="truncate">{appliedBanner}</span>
        </div>
      )}

      <div className="border-b border-[var(--border)] p-2.5 space-y-2 bg-[var(--surface)]">
        <StudioTabs<AIEditMode>
          size="xs"
          value={mode}
          onChange={(m) => {
            setMode(m);
            setErrorMsg(null);
          }}
          items={[
            {
              id: 'element',
              label: 'Selected Element',
              icon: <MousePointerClick size={11} />,
              badgeDot: Boolean(selectedInfo),
            },
            {
              id: 'website',
              label: 'Whole Site',
              icon: <Layers size={11} />,
            },
          ]}
        />

        {mode === 'element' && (
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-1.5 text-[11px] flex items-center justify-between gap-2">
            {selectedInfo ? (
              <>
                <span className="font-semibold text-[var(--text-primary)] truncate">
                  Target: &lt;{selectedInfo.tagName}&gt; {selectedInfo.name}
                </span>
                <StatusBadge tone="violet">Ready</StatusBadge>
              </>
            ) : (
              <span className="text-[var(--text-muted)]">
                Click an element on the canvas to target it.
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
        {/* Instruction Input */}
        <div className="space-y-2">
          <FieldLabel>Edit Instruction</FieldLabel>
          <StudioTextarea
            rows={3}
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder={
              mode === 'element'
                ? 'e.g. Make this hero tighter with stronger visual hierarchy and a crisp CTA...'
                : 'e.g. Switch to dark luxury gold palette and refine typography...'
            }
            aria-label="AI edit instruction"
          />

          <div className="flex items-center gap-1.5">
            <StudioButton
              size="sm"
              variant="primary"
              className="flex-1"
              disabled={isLoading}
              onClick={() => runEditRequest(false)}
            >
              {isLoading ? <Loader2 size={13} className="animate-spin" /> : <Wand2 size={13} />}
              Preview Edit
            </StudioButton>
            <StudioButton
              size="sm"
              variant="cyan"
              disabled={isLoading}
              onClick={() => runEditRequest(true)}
              title="Generate 3 distinct creative directions"
            >
              <Sparkles size={13} />
              3 Options
            </StudioButton>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <StudioButton
              size="xs"
              variant="secondary"
              disabled={isLoading}
              onClick={() => void runContentOrSeoAssist('website_content')}
            >
              AI Writer / Blog
            </StudioButton>
            <StudioButton
              size="xs"
              variant="secondary"
              disabled={isLoading}
              onClick={() => void runContentOrSeoAssist('website_seo')}
            >
              SEO Assistant
            </StudioButton>
          </div>
        </div>

        {seoSuggestion && (
          <div className="rounded-xl border border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan-soft)] p-3 text-[11px] space-y-1.5">
            <div className="font-bold text-[var(--text-primary)]">Recommended SEO Metadata</div>
            <div><strong className="text-[var(--text-primary)]">Title:</strong> {seoSuggestion.title}</div>
            <div><strong className="text-[var(--text-primary)]">Description:</strong> {seoSuggestion.description}</div>
            <div><strong className="text-[var(--text-primary)]">Keywords:</strong> {(seoSuggestion.keywords || []).join(', ')}</div>
          </div>
        )}

        {/* Error Box */}
        {errorMsg && (
          <div className="rounded-xl border border-[var(--danger)]/35 bg-[var(--accent-coral-soft)] p-2.5 text-[11px] text-[var(--danger)] flex items-start gap-2">
            <AlertCircle size={14} className="shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Proposed Change Preview (Mandatory Preview-Before-Apply) */}
        {proposal && currentCandidate && (
          <InspectorSection
            title="Proposed Change Preview"
            tone="cyan"
            highlighted
            badge={<StatusBadge tone="cyan">Review</StatusBadge>}
          >
            {proposal.alternatives && proposal.alternatives.length > 1 && (
              <div className="flex flex-wrap gap-1">
                {proposal.alternatives.map((alt, idx) => (
                  <StudioButton
                    key={alt.id}
                    size="xs"
                    active={activeAltIndex === idx}
                    variant={activeAltIndex === idx ? 'primary' : 'secondary'}
                    onClick={() => setActiveAltIndex(idx)}
                  >
                    Option {idx + 1}
                  </StudioButton>
                ))}
              </div>
            )}

            <div className="space-y-1">
              <div className="text-xs font-bold text-[var(--text-primary)]">
                {currentCandidate.label}
              </div>
              <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                {currentCandidate.description}
              </p>
            </div>

            {currentCandidate.designSystemPatch?.colors && (
              <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2">
                {Object.entries(currentCandidate.designSystemPatch.colors).map(([k, hex]) => (
                  <span
                    key={k}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] px-1.5 py-0.5 text-[10px] font-mono"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-black/20"
                      style={{ backgroundColor: String(hex) }}
                    />
                    {k}
                  </span>
                ))}
              </div>
            )}

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] overflow-hidden">
              <iframe
                title="AI Proposal Visual Preview"
                sandbox=""
                srcDoc={buildPreviewDoc(currentCandidate)}
                className="w-full h-44 border-0 pointer-events-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <StudioButton size="sm" variant="primary" onClick={handleApplyProposal}>
                <Check size={13} />
                Apply Change
              </StudioButton>
              <StudioButton
                size="sm"
                variant="secondary"
                onClick={() => setProposal(null)}
              >
                <X size={13} />
                Reject
              </StudioButton>
            </div>
          </InspectorSection>
        )}

        {/* Quick Prompts */}
        <InspectorSection title="Quick AI Actions" tone="violet" defaultOpen={!proposal}>
          <div className="space-y-1.5">
            {chips.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={isLoading}
                onClick={() => {
                  setInstruction(chip);
                  void runEditRequest(false, chip);
                }}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-2.5 py-2 text-left text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>
        </InspectorSection>
      </div>
    </div>
  );
}
