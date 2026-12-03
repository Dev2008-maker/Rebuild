import { useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  X,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  ChevronDown,
  Globe,
  ImagePlus,
  Layers,
  Layout,
} from 'lucide-react';
import type {
  AIGenerationRequest,
  DesignStyle,
  ResponsivePreference,
  WebsiteCategory,
  WebsitePlan,
  WebsiteSpec,
  WebsiteType,
} from '../types/aiWebsite';
import type { ProjectAssetItem, ProjectDesignSystem } from '../types/designSystem';
import { convertSpecToWebsite } from '../utils/specToGrapes';
import { buildStandalonePreviewHtml } from '../utils/exportWebsite';
import { optimizeUploadedImage } from '../utils/designSystemStorage';
import { generateWebsiteWithAI } from '../utils/aiClient';
import {
  FieldLabel,
  StatusBadge,
  StudioButton,
  StudioInput,
  StudioSelect,
  StudioTextarea,
} from './ui';

export interface AIGeneratedApplyPayload {
  title: string;
  html: string;
  css: string;
  pages: Array<{ id: string; name: string; slug: string; html: string }>;
  generatedAssets: ProjectAssetItem[];
  designSystem: ProjectDesignSystem;
  aiPlan?: WebsitePlan;
}

interface AIGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeDesignSystem?: ProjectDesignSystem;
  hasActiveProjectInStudio?: boolean;
  onApplyDesign: (payload: AIGeneratedApplyPayload) => void;
}

const CATEGORIES: Array<{ value: WebsiteCategory; label: string }> = [
  { value: 'saas', label: 'SaaS / Product' },
  { value: 'business', label: 'Business / Services' },
  { value: 'portfolio', label: 'Creative Portfolio' },
  { value: 'agency', label: 'Digital Agency' },
  { value: 'ecommerce', label: 'E-Commerce / Store' },
  { value: 'college', label: 'College / University' },
  { value: 'education', label: 'Education / Course' },
  { value: 'restaurant', label: 'Restaurant / Cafe' },
  { value: 'blog', label: 'Blog / Editorial' },
  { value: 'personal-brand', label: 'Personal Brand' },
  { value: 'event', label: 'Event / Conference' },
  { value: 'landing', label: 'Launch Landing Page' },
];

const DESIGN_STYLES: Array<{ value: DesignStyle; label: string }> = [
  { value: 'modern', label: 'Modern Product' },
  { value: 'minimal', label: 'Soft Minimal' },
  { value: 'editorial', label: 'Clean Editorial' },
  { value: 'luxury', label: 'Luxury Dark' },
  { value: 'brutalist', label: 'Neo Brutalist' },
  { value: 'creative', label: 'Fresh Creative' },
  { value: 'corporate', label: 'Modern Corporate' },
  { value: 'playful', label: 'Playful Expressive' },
  { value: 'technology', label: 'Tech Forward' },
  { value: 'glass-inspired', label: 'Glass Surface' },
];

const PAGE_CHOICES = ['Home', 'About', 'Services', 'Features', 'Portfolio', 'Pricing', 'Contact', 'FAQ'];

const EXAMPLE_PROMPTS: Array<{
  label: string;
  category: WebsiteCategory;
  style: DesignStyle;
  type: WebsiteType;
  pages: string[];
  prompt: string;
}> = [
  {
    label: 'B2B AI Workflow SaaS',
    category: 'saas',
    style: 'modern',
    type: 'business',
    pages: ['Home', 'Features', 'Pricing', 'Contact'],
    prompt:
      'Build a multi-page B2B AI workflow automation platform called PulseOps with crisp enterprise positioning, integration capabilities, 3-tier transparent pricing, FAQ, and demo inquiry form.',
  },
  {
    label: 'University / Engineering College',
    category: 'college',
    style: 'corporate',
    type: 'business',
    pages: ['Home', 'About', 'Services', 'Contact'],
    prompt:
      'Create an authoritative university engineering institute website with admissions overview, academic departments, campus research labs, faculty stories, and prospective student admissions inquiry.',
  },
  {
    label: 'Creative Design Studio',
    category: 'agency',
    style: 'editorial',
    type: 'portfolio',
    pages: ['Home', 'About', 'Portfolio', 'Contact'],
    prompt:
      'Design a boutique product design and branding studio website with editorial typography, selected client case studies, interactive service overview, and project inquiry brief.',
  },
  {
    label: 'Artisan Coffee Roastery Store',
    category: 'ecommerce',
    style: 'creative',
    type: 'business',
    pages: ['Home', 'Services', 'About', 'Contact'],
    prompt:
      'Build a warm craft coffee roastery showcase with signature blends, sourcing story, tasting room locations, subscription tiers, and wholesale contact.',
  },
];

function categoryToLegacyType(cat: WebsiteCategory): WebsiteType {
  if (cat === 'portfolio' || cat === 'personal-brand' || cat === 'agency') return 'portfolio';
  if (cat === 'blog') return 'blog';
  if (cat === 'landing' || cat === 'event') return 'landing';
  return 'business';
}

export default function AIGeneratorModal({
  isOpen,
  onClose,
  activeDesignSystem,
  hasActiveProjectInStudio = false,
  onApplyDesign,
}: AIGeneratorModalProps) {
  const [prompt, setPrompt] = useState('');
  const [category, setCategory] = useState<WebsiteCategory>('saas');
  const [designStyle, setDesignStyle] = useState<DesignStyle>('modern');
  const [responsivePref, setResponsivePref] = useState<ResponsivePreference>('mobile-first');
  const [colorPreference, setColorPreference] = useState('');
  const [typographyPreference, setTypographyPreference] = useState('');
  const [selectedPages, setSelectedPages] = useState<string[]>(['Home', 'About', 'Services', 'Contact']);
  const [referenceUrl, setReferenceUrl] = useState('');
  const [referenceImageName, setReferenceImageName] = useState('');
  const [referenceImageBase64, setReferenceImageBase64] = useState('');
  const [referenceImageMimeType, setReferenceImageMimeType] = useState('');
  const [matchActiveDesignSystem, setMatchActiveDesignSystem] = useState(false);

  const [showOptions, setShowOptions] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedSpec, setGeneratedSpec] = useState<WebsiteSpec | null>(null);
  const [previewPageIndex, setPreviewPageIndex] = useState(0);

  const refImgInputRef = useRef<HTMLInputElement>(null);

  const convertedPreview = useMemo(() => {
    if (!generatedSpec) return null;
    return convertSpecToWebsite(
      generatedSpec,
      matchActiveDesignSystem && activeDesignSystem ? activeDesignSystem : undefined
    );
  }, [generatedSpec, matchActiveDesignSystem, activeDesignSystem]);

  if (!isOpen) return null;

  const togglePageChoice = (pageName: string) => {
    setSelectedPages((prev) => {
      if (pageName === 'Home') return prev; // Keep Home always included
      return prev.includes(pageName) ? prev.filter((p) => p !== pageName) : [...prev, pageName];
    });
  };

  const handleUploadReferenceImage = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const opt = await optimizeUploadedImage(file, 1024, 0.8);
      const commaIdx = opt.dataUrl.indexOf(',');
      const rawB64 = commaIdx >= 0 ? opt.dataUrl.slice(commaIdx + 1) : opt.dataUrl;
      setReferenceImageBase64(rawB64);
      setReferenceImageMimeType(opt.mimeType || file.type || 'image/png');
      setReferenceImageName(file.name);
    } catch {
      setError('Unable to read reference image file.');
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);
    setGeneratedSpec(null);
    setPreviewPageIndex(0);

    try {
      const requestBody: AIGenerationRequest = {
        prompt: prompt.trim(),
        category,
        designStyle,
        type: categoryToLegacyType(category),
        theme:
          designStyle === 'luxury' || designStyle === 'technology'
            ? 'dark'
            : designStyle === 'minimal' || designStyle === 'editorial'
            ? 'minimal'
            : 'light',
        colorPreference: colorPreference.trim() || undefined,
        typographyPreference: typographyPreference.trim() || undefined,
        requestedPages: selectedPages,
        responsivePreference: responsivePref,
        referenceUrl: referenceUrl.trim() || undefined,
        referenceImageBase64: referenceImageBase64 || undefined,
        referenceImageMimeType: referenceImageMimeType || undefined,
        activeDesignSystem:
          matchActiveDesignSystem && activeDesignSystem ? activeDesignSystem : undefined,
      };

      const data = await generateWebsiteWithAI<{
        success?: boolean;
        spec?: WebsiteSpec;
        message?: string;
        error?: string;
      }>(requestBody);

      if (!data.spec) {
        throw new Error(data.message || data.error || 'AI returned an incomplete website spec.');
      }

      setGeneratedSpec(data.spec);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error or service unavailable.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApply = () => {
    if (!generatedSpec || !convertedPreview) return;
    onApplyDesign({
      title: generatedSpec.title,
      html: convertedPreview.html,
      css: convertedPreview.css,
      pages: convertedPreview.pages,
      generatedAssets: convertedPreview.generatedAssets,
      designSystem: convertedPreview.designSystem,
      aiPlan: generatedSpec.websitePlan,
    });
    onClose();
  };

  const activePreviewPage =
    convertedPreview?.pages[previewPageIndex] || convertedPreview?.pages[0] || null;
  const activePreviewDoc =
    activePreviewPage && convertedPreview && generatedSpec
      ? buildStandalonePreviewHtml(
          `${generatedSpec.title} - ${activePreviewPage.name}`,
          activePreviewPage.html,
          convertedPreview.css,
          '',
          convertedPreview.designSystem
        )
      : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-website-generator-title"
        className="vf-themed-modal flex w-full max-w-4xl max-h-[90vh] flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--border)]">
              <Sparkles size={16} />
            </div>
            <div className="min-w-0">
              <h2
                id="ai-website-generator-title"
                className="text-sm font-bold text-[var(--text-primary)] truncate"
              >
                AI Website Architect
              </h2>
              <p className="text-[11px] text-[var(--text-muted)] truncate">
                Generate multi-page editable Rebuild websites with custom tokens & visual plans
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI generator"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
          >
            <X size={17} />
          </button>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
          {!generatedSpec || !convertedPreview ? (
            <>
              {/* Quick Starters */}
              <div>
                <FieldLabel>Starter Briefs</FieldLabel>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {EXAMPLE_PROMPTS.map((ex, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setPrompt(ex.prompt);
                        setCategory(ex.category);
                        setDesignStyle(ex.style);
                        setSelectedPages(ex.pages);
                        setError(null);
                      }}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-2.5 text-left hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] transition-all cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          {ex.label}
                        </span>
                        <StatusBadge tone="violet">{ex.pages.length} pages</StatusBadge>
                      </div>
                      <p className="mt-1 text-[11px] text-[var(--text-secondary)] line-clamp-2">
                        {ex.prompt}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Prompt Textarea */}
              <div>
                <FieldLabel hint="Describe goals, sections & brand vibe">
                  Website Prompt
                </FieldLabel>
                <StudioTextarea
                  rows={4}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe the website you want to build (brand name, audience, pages, aesthetic, key offerings)..."
                  aria-label="Website prompt"
                />
              </div>

              {/* Core Category & Style Pair */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <FieldLabel>Category (Optional)</FieldLabel>
                  <StudioSelect
                    value={category}
                    onChange={(e) => setCategory(e.target.value as WebsiteCategory)}
                    aria-label="Website category"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </StudioSelect>
                </div>

                <div>
                  <FieldLabel>Design Style</FieldLabel>
                  <StudioSelect
                    value={designStyle}
                    onChange={(e) => setDesignStyle(e.target.value as DesignStyle)}
                    aria-label="Design style"
                  >
                    {DESIGN_STYLES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </StudioSelect>
                </div>

                <div>
                  <FieldLabel>Responsive Layout</FieldLabel>
                  <StudioSelect
                    value={responsivePref}
                    onChange={(e) => setResponsivePref(e.target.value as ResponsivePreference)}
                    aria-label="Responsive strategy"
                  >
                    <option value="mobile-first">Mobile-First Fluid</option>
                    <option value="fluid-grid">SaaS Grid Focus</option>
                    <option value="desktop-editorial">Wide Editorial</option>
                  </StudioSelect>
                </div>
              </div>

              {/* Collapsible Creative Direction & Reference Options */}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowOptions((v) => !v)}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 text-left cursor-pointer hover:bg-[var(--surface-hover)] transition-colors"
                >
                  <span className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <Layers size={13} className="text-[var(--accent)]" />
                    Pages, Colors, Fonts &amp; Inspiration Reference (Optional)
                  </span>
                  <ChevronDown
                    size={15}
                    className={`text-[var(--text-muted)] transition-transform ${
                      showOptions ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {showOptions && (
                  <div className="border-t border-[var(--border)] p-4 space-y-4 bg-[var(--surface)]">
                    {/* Multi-page checkboxes */}
                    <div>
                      <FieldLabel hint="Select pages to generate">Target Pages</FieldLabel>
                      <div className="flex flex-wrap gap-1.5">
                        {PAGE_CHOICES.map((pageName) => {
                          const selected = selectedPages.includes(pageName);
                          return (
                            <button
                              key={pageName}
                              type="button"
                              onClick={() => togglePageChoice(pageName)}
                              className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                                selected
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                                  : 'border-[var(--border)] bg-[var(--surface-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              {pageName}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <FieldLabel>Color Preference</FieldLabel>
                        <StudioInput
                          value={colorPreference}
                          onChange={(e) => setColorPreference(e.target.value)}
                          placeholder="e.g. Deep obsidian + warm gold or pastel sage"
                        />
                      </div>
                      <div>
                        <FieldLabel>Typography Preference</FieldLabel>
                        <StudioInput
                          value={typographyPreference}
                          onChange={(e) => setTypographyPreference(e.target.value)}
                          placeholder="e.g. Serif display headings + clean Inter body"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <FieldLabel>
                          <Globe size={11} /> Reference Website URL
                        </FieldLabel>
                        <StudioInput
                          type="url"
                          value={referenceUrl}
                          onChange={(e) => setReferenceUrl(e.target.value)}
                          placeholder="https://inspiration-site.com"
                        />
                      </div>
                      <div>
                        <FieldLabel>
                          <ImagePlus size={11} /> Reference Image Upload
                        </FieldLabel>
                        <div className="flex items-center gap-2">
                          <input
                            ref={refImgInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleUploadReferenceImage(e.target.files)}
                          />
                          <StudioButton
                            size="sm"
                            variant="secondary"
                            className="w-full justify-between"
                            onClick={() => refImgInputRef.current?.click()}
                          >
                            <span className="truncate">
                              {referenceImageName || 'Upload moodboard / screenshot'}
                            </span>
                            <ImagePlus size={13} />
                          </StudioButton>
                          {referenceImageBase64 && (
                            <StudioButton
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                setReferenceImageBase64('');
                                setReferenceImageMimeType('');
                                setReferenceImageName('');
                              }}
                              title="Remove reference image"
                            >
                              <X size={13} />
                            </StudioButton>
                          )}
                        </div>
                      </div>
                    </div>

                    {hasActiveProjectInStudio && activeDesignSystem && (
                      <label className="flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={matchActiveDesignSystem}
                          onChange={(e) => setMatchActiveDesignSystem(e.target.checked)}
                          className="accent-[var(--accent)] h-4 w-4"
                        />
                        <span className="text-xs font-medium text-[var(--text-primary)]">
                          Match current Studio Design System ({activeDesignSystem.presetName})
                        </span>
                      </label>
                    )}
                  </div>
                )}
              </div>

              {/* Error Feedback */}
              {error && (
                <div className="rounded-xl border border-[var(--danger)]/40 bg-[var(--accent-coral-soft)] p-3.5 text-xs text-[var(--danger)] flex items-start gap-2.5">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-bold">Website Generation Notice</div>
                    <p>{error}</p>
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Generated Multi-Page Website Plan & Interactive Preview */
            <div className="space-y-4">
              <div className="rounded-xl border border-[var(--accent-lime)]/35 bg-[var(--accent-lime-soft)] p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                  <CheckCircle2 size={16} className="text-[var(--accent-lime)] shrink-0" />
                  <span>
                    {generatedSpec.title} &middot; {convertedPreview.pages.length} Page
                    {convertedPreview.pages.length === 1 ? '' : 's'} Generated
                  </span>
                </div>
                <StudioButton
                  size="xs"
                  variant="secondary"
                  onClick={() => setGeneratedSpec(null)}
                >
                  <RotateCcw size={12} />
                  Refine Prompt
                </StudioButton>
              </div>

              {generatedSpec.websitePlan && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3.5 text-xs">
                  <div>
                    <span className="font-bold text-[var(--text-primary)] block">
                      Purpose &amp; Audience
                    </span>
                    <p className="mt-0.5 text-[var(--text-secondary)] leading-relaxed">
                      {generatedSpec.websitePlan.purpose} &mdash;{' '}
                      {generatedSpec.websitePlan.targetAudience}
                    </p>
                  </div>
                  <div>
                    <span className="font-bold text-[var(--text-primary)] block">
                      Visual Direction &amp; Structure
                    </span>
                    <p className="mt-0.5 text-[var(--text-secondary)] leading-relaxed">
                      {generatedSpec.websitePlan.visualDirection}
                    </p>
                  </div>
                </div>
              )}

              {/* Page Selector + Live Iframe Preview */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Layout size={13} className="text-[var(--accent)]" />
                    {convertedPreview.pages.map((pg, idx) => (
                      <StudioButton
                        key={pg.id}
                        size="xs"
                        variant={previewPageIndex === idx ? 'primary' : 'secondary'}
                        onClick={() => setPreviewPageIndex(idx)}
                      >
                        {pg.name}
                      </StudioButton>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                    {[
                      convertedPreview.designSystem.colors.background,
                      convertedPreview.designSystem.colors.primary,
                      convertedPreview.designSystem.colors.accent,
                    ].map((hex, i) => (
                      <span
                        key={i}
                        className="h-3.5 w-3.5 rounded-full border border-[var(--border)]"
                        style={{ backgroundColor: hex }}
                        title={hex}
                      />
                    ))}
                    <span>{convertedPreview.designSystem.presetName}</span>
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--border)] bg-white overflow-hidden shadow-md">
                  <iframe
                    title="Generated Website Preview"
                    sandbox=""
                    srcDoc={activePreviewDoc}
                    className="w-full h-[360px] border-0"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="flex shrink-0 items-center justify-between border-t border-[var(--border)] bg-[var(--surface-raised)] px-5 py-3">
          <StudioButton size="sm" variant="secondary" onClick={onClose}>
            Cancel
          </StudioButton>

          <div className="flex items-center gap-2">
            {error && !generatedSpec && (
              <StudioButton size="sm" variant="secondary" onClick={handleGenerate} disabled={isLoading}>
                <RotateCcw size={13} />
                Retry
              </StudioButton>
            )}

            {generatedSpec && convertedPreview ? (
              <StudioButton size="md" variant="primary" onClick={handleApply}>
                <span>Open in Rebuild Studio</span>
                <ArrowRight size={14} />
              </StudioButton>
            ) : (
              <StudioButton
                size="md"
                variant="primary"
                onClick={handleGenerate}
                disabled={isLoading || !prompt.trim()}
              >
                {isLoading ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Architecting Multi-Page Website...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={14} />
                    <span>Generate Website</span>
                  </>
                )}
              </StudioButton>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
