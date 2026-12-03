import { useState } from 'react';
import {
  Sparkles,
  Globe,
  AppWindow,
  Smartphone,
  SlidersHorizontal,
  ChevronDown,
  Loader2,
  AlertCircle,
  Database,
  ShieldCheck,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import type {
  AIGenerationRequest,
  DesignStyle,
  WebsiteCategory,
  WebsiteSpec,
} from '../types/aiWebsite';
import type { WebAppSpec } from '../types/webApp';
import type { VFScreen } from '../types/componentModel';
import type { AIGeneratedApplyPayload } from '../components/AIGeneratorModal';
import { convertSpecToWebsite } from '../utils/specToGrapes';
import {
  generateMobileAppWithAI,
  generateWebAppWithAI,
  generateWebsiteWithAI,
} from '../utils/aiClient';

export interface MobileGeneratedPayload {
  title: string;
  description: string;
  navigationPattern: 'stack' | 'bottom-tabs';
  screens: VFScreen[];
}

interface HomeAICreatorSectionProps {
  onCreateWebsiteFromAI: (payload: AIGeneratedApplyPayload) => void;
  onCreateWebAppFromAI: (spec: WebAppSpec, rawPrompt: string) => Promise<void> | void;
  onCreateMobileFromAI?: (payload: MobileGeneratedPayload) => void;
}

const SAMPLE_IDEAS: Array<{
  mode: 'website' | 'webapp';
  label: string;
  prompt: string;
}> = [
  {
    mode: 'website',
    label: 'SaaS Marketing Site',
    prompt:
      'Create a crisp B2B cloud security website called VaultGrid with product overview, enterprise features, transparent pricing tiers, FAQ, and demo request page.',
  },
  {
    mode: 'webapp',
    label: 'Student Portal & CRM',
    prompt:
      'Build a student management web application with student directory, course enrollments, attendance tracking, search/filter controls, and admin login.',
  },
  {
    mode: 'webapp',
    label: 'E-Commerce Store + Admin',
    prompt:
      'Create a modern e-commerce web app with product catalog, shopping cart, order checkout, customer authentication, and inventory admin dashboard.',
  },
];

const OPTIONAL_STYLES: Array<{ value: DesignStyle; label: string }> = [
  { value: 'modern', label: 'Modern Product' },
  { value: 'minimal', label: 'Soft Minimal' },
  { value: 'editorial', label: 'Clean Editorial' },
  { value: 'corporate', label: 'Modern Corporate' },
  { value: 'creative', label: 'Fresh Creative' },
  { value: 'technology', label: 'Tech Forward' },
];

export default function HomeAICreatorSection({
  onCreateWebsiteFromAI,
  onCreateWebAppFromAI,
  onCreateMobileFromAI,
}: HomeAICreatorSectionProps) {
  const [targetType, setTargetType] = useState<'website' | 'webapp' | 'mobile'>('webapp');
  const [prompt, setPrompt] = useState('');
  const [showOptional, setShowOptional] = useState(false);

  // Optional fields — never required to submit
  const [projectName, setProjectName] = useState('');
  const [designStyle, setDesignStyle] = useState<DesignStyle>('modern');
  const [pagesInput, setPagesInput] = useState('');
  const [featuresInput, setFeaturesInput] = useState('');
  const [needsDatabase, setNeedsDatabase] = useState(true);
  const [authRequirement, setAuthRequirement] = useState<'none' | 'basic' | 'roles'>('basic');

  const [isGenerating, setIsGenerating] = useState(false);
  const [progressStage, setProgressStage] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleBuildWithAI = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt || isGenerating) {
      if (!trimmedPrompt) {
        setErrorMsg('Enter a short description of the website or web application you want to build.');
      }
      return;
    }

    setErrorMsg(null);
    setIsGenerating(true);

    const parsedPages = pagesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedFeatures = featuresInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (targetType === 'website') {
        setProgressStage('Designing multi-page site architecture with Rebuild AI...');
        const reqBody: AIGenerationRequest = {
          prompt: projectName.trim()
            ? `Project "${projectName.trim()}": ${trimmedPrompt}`
            : trimmedPrompt,
          category: 'business' as WebsiteCategory,
          designStyle,
          type: 'business',
          theme: 'light',
          requestedPages: parsedPages.length > 0 ? parsedPages : undefined,
        };

        const data = await generateWebsiteWithAI<{
          success?: boolean;
          spec?: WebsiteSpec;
          message?: string;
          error?: string;
        }>(reqBody);
        if (!data.spec) {
          throw new Error(data.message || data.error || 'AI website generation returned no spec.');
        }

        setProgressStage('Building editable pages, tokens & opening Unified Editor...');
        const converted = convertSpecToWebsite(data.spec);
        onCreateWebsiteFromAI({
          title: projectName.trim() || data.spec.title,
          html: converted.html,
          css: converted.css,
          pages: converted.pages,
          generatedAssets: converted.generatedAssets,
          designSystem: converted.designSystem,
          aiPlan: data.spec.websitePlan,
        });
      } else if (targetType === 'mobile') {
        setProgressStage('Designing native mobile screens & navigation...');
        const data = await generateMobileAppWithAI<{
          success?: boolean;
          spec?: MobileGeneratedPayload;
          message?: string;
          error?: string;
        }>({
          prompt: trimmedPrompt,
          appName: projectName.trim() || undefined,
          navigationPattern: 'bottom-tabs',
        });
        if (!data.spec || !data.spec.screens?.length) {
          throw new Error(data.message || data.error || 'AI mobile generation returned no screens.');
        }
        setProgressStage('Opening Mobile Expo Studio...');
        onCreateMobileFromAI?.({
          ...data.spec,
          title: projectName.trim() || data.spec.title,
        });
      } else {
        setProgressStage('Architecting routes, React components & database schema...');
        const data = await generateWebAppWithAI<{
          success?: boolean;
          spec?: WebAppSpec;
          message?: string;
          error?: string;
        }>({
          prompt: trimmedPrompt,
          projectName: projectName.trim() || undefined,
          designStyle,
          requestedPages: parsedPages.length > 0 ? parsedPages : undefined,
          requestedFeatures: parsedFeatures.length > 0 ? parsedFeatures : undefined,
          databaseNeeded: needsDatabase,
          authNeeded: authRequirement !== 'none',
        });
        if (!data.spec) {
          throw new Error(data.message || data.error || 'AI web app generation returned no spec.');
        }

        setProgressStage('Provisioning Backend tables & launching Unified Visual + App Editor...');
        await onCreateWebAppFromAI(
          {
            ...data.spec,
            title: projectName.trim() || data.spec.title,
          },
          trimmedPrompt
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to reach Rebuild AI backend. Check server configuration.'
      );
    } finally {
      setIsGenerating(false);
      setProgressStage('');
    }
  };

  return (
    <section
      id="ai-create"
      className="bg-[var(--background)] py-14 sm:py-18 border-b border-[var(--border)]"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--accent)]"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                <Sparkles size={13} />
                <span>Rebuild AI Workspace Entry</span>
              </span>
              <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
                What do you want to build?
              </h2>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                Describe your website or web application. Rebuild AI will help you create it.
              </p>
            </div>

            {/* Website vs Web App Mode Selector */}
            <div
              role="group"
              aria-label="Creation target type"
              className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-1"
            >
              <button
                type="button"
                onClick={() => setTargetType('website')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  targetType === 'website'
                    ? 'bg-[var(--surface)] text-[var(--accent)] shadow-2xs border border-[var(--border)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                <Globe size={14} />
                <span>Website</span>
              </button>
              <button
                type="button"
                onClick={() => setTargetType('webapp')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  targetType === 'webapp'
                    ? 'bg-[var(--surface)] text-[var(--accent)] shadow-2xs border border-[var(--border)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                <AppWindow size={14} />
                <span>Web App</span>
              </button>
              {onCreateMobileFromAI && (
                <button
                  type="button"
                  onClick={() => setTargetType('mobile')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    targetType === 'mobile'
                      ? 'bg-[var(--surface)] text-[var(--accent)] shadow-2xs border border-[var(--border)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                  }`}
                >
                  <Smartphone size={14} />
                  <span>Mobile App</span>
                </button>
              )}
            </div>
          </div>

          <form onSubmit={handleBuildWithAI} className="mt-5 space-y-4">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3 focus-within:border-[var(--accent)] transition-colors">
              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe your idea... e.g. Create a modern e-commerce website with products, shopping cart, customer login, admin dashboard and payment integration."
                aria-label="Describe what you want to build"
                disabled={isGenerating}
                className="w-full resize-y bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none leading-relaxed"
              />

              {/* Sample prompts + Submit row */}
              <div className="mt-3 pt-3 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-[var(--text-muted)] mr-1">
                    Try:
                  </span>
                  {SAMPLE_IDEAS.map((sample) => (
                    <button
                      key={sample.label}
                      type="button"
                      disabled={isGenerating}
                      onClick={() => {
                        setTargetType(sample.mode);
                        setPrompt(sample.prompt);
                        setErrorMsg(null);
                      }}
                      className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowOptional((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    <SlidersHorizontal size={13} />
                    <span>Optional details</span>
                    <ChevronDown
                      size={13}
                      className={`transition-transform ${showOptional ? 'rotate-180' : ''}`}
                    />
                  </button>

                  <button
                    type="submit"
                    disabled={isGenerating}
                    className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 size={15} className="animate-spin" />
                        <span>Building...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles size={15} />
                        <span>Build with AI</span>
                        <ArrowRight size={15} />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Optional Configuration Drawer */}
            {showOptional && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Project name (optional)
                  </label>
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="e.g. Acme Portal"
                    className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Preferred design style
                  </label>
                  <select
                    value={designStyle}
                    onChange={(e) => setDesignStyle(e.target.value as DesignStyle)}
                    className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    {OPTIONAL_STYLES.map((st) => (
                      <option key={st.value} value={st.value}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Authentication
                  </label>
                  <div className="relative">
                    <ShieldCheck
                      size={13}
                      className="absolute left-2.5 top-2.5 text-[var(--text-muted)] pointer-events-none"
                    />
                    <select
                      value={authRequirement}
                      onChange={(e) =>
                        setAuthRequirement(e.target.value as 'none' | 'basic' | 'roles')
                      }
                      className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-8 pr-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                    >
                      <option value="none">No login required</option>
                      <option value="basic">Email &amp; password sign-in</option>
                      <option value="roles">Role-based access &amp; protected routes</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Required pages / screens
                  </label>
                  <input
                    type="text"
                    value={pagesInput}
                    onChange={(e) => setPagesInput(e.target.value)}
                    placeholder="Dashboard, Catalog, Orders, Settings"
                    className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                    Required features
                  </label>
                  <input
                    type="text"
                    value={featuresInput}
                    onChange={(e) => setFeaturesInput(e.target.value)}
                    placeholder="Search, Cart, CSV Export, Booking"
                    className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 cursor-pointer text-xs text-[var(--text-primary)] font-medium">
                    <input
                      type="checkbox"
                      checked={needsDatabase}
                      onChange={(e) => setNeedsDatabase(e.target.checked)}
                      className="accent-[var(--accent)] h-4 w-4 rounded"
                    />
                    <Database size={13} className="text-[var(--accent-cyan)]" />
                    <span>Provision Backend Database Tables</span>
                  </label>
                </div>
              </div>
            )}

            {/* Real Generation Status or Error */}
            {isGenerating && progressStage && (
              <div className="rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-4 py-3 text-xs font-medium text-[var(--text-primary)] flex items-center gap-2.5">
                <Loader2 size={14} className="animate-spin text-[var(--accent)] shrink-0" />
                <span>{progressStage}</span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-[var(--danger)]/40 bg-[var(--accent-coral-soft)] px-4 py-3 text-xs text-[var(--danger)] flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleBuildWithAI({ preventDefault: () => {} } as React.FormEvent)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--danger)]/30 bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--danger)] hover:bg-[var(--surface-hover)] shrink-0 cursor-pointer"
                >
                  <RotateCcw size={11} />
                  <span>Retry</span>
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
