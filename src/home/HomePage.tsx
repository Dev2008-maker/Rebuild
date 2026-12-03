import { useCallback, useMemo, useState } from 'react';
import { FolderClock, ArrowRight, Globe } from 'lucide-react';
import './homeMotion.css';
import HomeNavbar from './HomeNavbar';
import CinematicHero from './CinematicHero';
import HomeAICreatorSection, { type MobileGeneratedPayload } from './HomeAICreatorSection';
import StudioIntroduction from './StudioIntroduction';
import WebsiteShowcase from './WebsiteShowcase';
import MobileShowcase from './MobileShowcase';
import ThreeDShowcase from './ThreeDShowcase';
import ProjectGallery from './ProjectGallery';
import FinalCTA from './FinalCTA';
import HomeFooter from './HomeFooter';
import { getAllProjectMetadata } from '../utils/projectStorage';
import type { StudioMode } from '../types/componentModel';
import type { WebsiteTemplate, MobileTemplate } from '../templates/starterTemplates';
import type { AIGeneratedApplyPayload } from '../components/AIGeneratorModal';
import type { WebAppSpec } from '../types/webApp';

interface HomePageProps {
  onOpenStudio: (mode: StudioMode) => void;
  onSelectWebsiteTemplate: (template: WebsiteTemplate) => void;
  onSelectMobileTemplate: (template: MobileTemplate) => void;
  onNewBlankProject: (mode: StudioMode) => void;
  onOpenAIGenerator: () => void;
  onCreateWebsiteFromAI: (payload: AIGeneratedApplyPayload) => void;
  onCreateWebAppFromAI: (spec: WebAppSpec, rawPrompt: string) => Promise<void> | void;
  onCreateMobileFromAI?: (payload: MobileGeneratedPayload) => void;
  onOpenUrlImport?: (initialUrl?: string) => void;
  onOpenTemplatesPage?: () => void;
  onOpenProjectsPage?: () => void;
  onOpenProjectById?: (id: string, type: StudioMode) => void;
}

export default function HomePage({
  onOpenStudio,
  onSelectWebsiteTemplate,
  onSelectMobileTemplate,
  onNewBlankProject,
  onOpenAIGenerator,
  onCreateWebsiteFromAI,
  onCreateWebAppFromAI,
  onCreateMobileFromAI,
  onOpenUrlImport,
  onOpenTemplatesPage,
  onOpenProjectsPage,
  onOpenProjectById,
}: HomePageProps) {
  const [heroImportUrl, setHeroImportUrl] = useState('');
  const handleNavigateSection = useCallback((sectionId: string) => {
    if (sectionId === 'hero') {
      const rootEl = document.getElementById('root');
      if (rootEl && rootEl.scrollTop > 0) {
        rootEl.scrollTo({ top: 0, behavior: 'smooth' });
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const savedProjects = useMemo(() => getAllProjectMetadata(), []);
  const latestProject = savedProjects[0] || null;

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] selection:bg-[var(--accent-soft)] selection:text-[var(--text-primary)]">
      {/* Sticky Minimal Navigation */}
      <HomeNavbar
        onOpenStudio={onOpenStudio}
        onNavigateSection={handleNavigateSection}
        onNewBlankProject={onNewBlankProject}
        onOpenAIGenerator={onOpenAIGenerator}
        onOpenUrlImport={onOpenUrlImport ? () => onOpenUrlImport() : undefined}
        onOpenTemplates={onOpenTemplatesPage}
        onOpenProjects={onOpenProjectsPage}
      />

      {/* Storytelling Experience */}
      <main>
        {/* SECTION 01 — Cinematic Hero with 3D Device Composition */}
        <CinematicHero
          onOpenStudio={onOpenStudio}
          onExploreStudio={() => handleNavigateSection('dimensions')}
        />

        {/* Protected Homepage AI Project Creation Prompt */}
        <HomeAICreatorSection
          onCreateWebsiteFromAI={onCreateWebsiteFromAI}
          onCreateWebAppFromAI={onCreateWebAppFromAI}
          onCreateMobileFromAI={onCreateMobileFromAI}
        />

        {/* SECTION 02 — Product Introduction */}
        <StudioIntroduction
          onOpenStudio={onOpenStudio}
          onOpenAIGenerator={onOpenAIGenerator}
          onNavigateSection={handleNavigateSection}
        />

        {/* SECTION 03 — Website Creation */}
        <WebsiteShowcase onOpenStudio={onOpenStudio} />

        {/* SECTION 04 — Mobile App Creation */}
        <MobileShowcase onOpenStudio={onOpenStudio} />

        {/* SECTION 05 — Optional 3D Blocks inside Website Studio */}
        <ThreeDShowcase onOpenStudio={onOpenStudio} />

        {/* SECTION 06 — Creation Showcase */}
        <ProjectGallery
          onSelectWebsiteTemplate={onSelectWebsiteTemplate}
          onSelectMobileTemplate={onSelectMobileTemplate}
          onViewAllTemplates={onOpenTemplatesPage}
        />

        {/* Quiet Workspace Resume Strip (only rendered when saved projects exist) */}
        {latestProject && (
          <section className="bg-[var(--background)] border-b border-[var(--border)] py-6">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
                <FolderClock size={15} className="text-[var(--accent)] shrink-0" />
                <span>
                  Resume workspace ({savedProjects.length} saved):{' '}
                  <strong className="font-medium text-[var(--text-primary)]">{latestProject.name}</strong>
                </span>
              </div>
              <div className="flex items-center gap-4">
                {onOpenProjectById && (
                  <button
                    type="button"
                    onClick={() => onOpenProjectById(latestProject.id, latestProject.type)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors cursor-pointer"
                  >
                    <span>Reopen latest</span>
                    <ArrowRight size={13} />
                  </button>
                )}
                {onOpenProjectsPage && (
                  <button
                    type="button"
                    onClick={onOpenProjectsPage}
                    className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    All projects
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {/* URL-to-Website Import Entry Section */}
        {onOpenUrlImport && (
          <section
            id="url-import"
            className="bg-[var(--background)] py-16 sm:py-20 border-b border-[var(--border)]"
          >
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--accent-cyan)]"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  >
                    <Globe size={13} />
                    <span>URL-to-Website Import</span>
                  </span>
                  <span className="rounded-md bg-[var(--accent-cyan-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-cyan)]">
                    Screenshot Fallback Supported
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                  Inspired by a website?
                </h2>
                <p className="mt-2 text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
                  Paste its URL and Rebuild will analyze accessible layout, typography, navigation, and color tokens into an editable Website Studio project.
                </p>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onOpenUrlImport(heroImportUrl.trim());
                  }}
                  className="mt-6 flex flex-col sm:flex-row gap-2.5"
                >
                  <input
                    type="text"
                    value={heroImportUrl}
                    onChange={(e) => setHeroImportUrl(e.target.value)}
                    placeholder="Paste any website URL (e.g. https://mmit.edu.in)"
                    aria-label="Website URL to analyze"
                    className="h-11 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-raised)] px-3.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent-cyan)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 h-11 text-sm font-medium text-white hover:bg-[var(--accent-hover)] transition-colors cursor-pointer shrink-0"
                  >
                    <span>Explore website import</span>
                    <ArrowRight size={15} />
                  </button>
                </form>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 07 — Final CTA */}
        <FinalCTA
          onOpenStudio={onOpenStudio}
          onOpenTemplates={onOpenTemplatesPage}
        />
      </main>

      {/* SECTION 08 — Minimal Footer */}
      <HomeFooter
        onOpenStudio={onOpenStudio}
        onNavigateSection={handleNavigateSection}
        onOpenTemplates={onOpenTemplatesPage}
        onOpenProjects={onOpenProjectsPage}
        onOpenAIGenerator={onOpenAIGenerator}
      />
    </div>
  );
}
